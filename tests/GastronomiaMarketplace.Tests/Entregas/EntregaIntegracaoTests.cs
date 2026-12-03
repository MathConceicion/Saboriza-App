namespace GastronomiaMarketplace.Tests.Entregas;

using System;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using GastronomiaMarketplace.Application.Agenda.Commands.AvancarStatusAgenda;
using GastronomiaMarketplace.Application.Common.Interfaces;
using GastronomiaMarketplace.Application.Common.Models;
using GastronomiaMarketplace.Application.Entregas.Queries.CalcularEntrega;
using GastronomiaMarketplace.Application.Pedidos.Commands.AprovarPedido;
using GastronomiaMarketplace.Application.Pedidos.Commands.CriarPedido;
using GastronomiaMarketplace.Application.Pedidos.Commands.GerenciarEntrega;
using GastronomiaMarketplace.Application.Pedidos.Queries.AcompanharPedido;
using GastronomiaMarketplace.Domain.Entities;
using GastronomiaMarketplace.Domain.Enums;
using GastronomiaMarketplace.Domain.Services;
using GastronomiaMarketplace.Domain.ValueObjects;
using GastronomiaMarketplace.Infrastructure.Persistence;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging.Abstractions;
using NetTopologySuite;
using NetTopologySuite.Geometries;
using Xunit;

public sealed class EntregaIntegracaoTests : IClassFixture<Pedidos.PostgresFixture>
{
    private readonly Pedidos.PostgresFixture _fixture;

    public EntregaIntegracaoTests(Pedidos.PostgresFixture fixture) => _fixture = fixture;

    [Fact]
    public async Task Estimativa_DeveUsarDistanciaGeodesicaDaLoja()
    {
        using var db = CriarContexto();
        await db.Database.MigrateAsync();
        var dados = await SemearLojaAsync(db);
        var handler = new CalcularEntregaQueryHandler(db, new GeocodificadorQueFalha());

        var proximo = await handler.Handle(
            new CalcularEntregaQuery(dados.LojaId, null, -23.5616, -46.6560), CancellationToken.None);
        var distante = await handler.Handle(
            new CalcularEntregaQuery(dados.LojaId, null, -23.7000, -46.9000), CancellationToken.None);

        Assert.True(proximo.IsSuccess);
        Assert.True(distante.IsSuccess);
        Assert.True(proximo.Value!.DistanciaKm > 0 && proximo.Value.DistanciaKm < 1);
        Assert.True(distante.Value!.DistanciaKm > 20);
        Assert.Equal(5.90m, proximo.Value.TaxaEntrega);
        Assert.Equal(25.00m, distante.Value.TaxaEntrega);
    }

    [Fact]
    public async Task CriarPedido_DeveRecalcularTaxaNoServidorEPreservarInvariante()
    {
        using var db = CriarContexto();
        await db.Database.MigrateAsync();
        var dados = await SemearLojaAsync(db);
        var mediator = new MediatorEstimativaFixa();
        var handler = new CriarPedidoCommandHandler(db, new Pedidos.TestClock(), mediator);

        var resultado = await handler.Handle(
            new CriarPedidoCommand(
                dados.UsuarioId,
                dados.LojaId,
                [new CriarPedidoItemDto(dados.ProdutoId, 2)],
                ModalidadeEntrega.Entrega,
                0.01m,
                1,
                100,
                "01310-100",
                -23.561414,
                -46.656013),
            CancellationToken.None);

        Assert.True(resultado.IsSuccess);
        var pedido = await db.Pedidos.Include(p => p.Itens).FirstAsync(p => p.Id == resultado.Value);
        Assert.Equal(15.00m, pedido.TaxaEntrega.Valor);
        Assert.Equal(36, pedido.EtaMinutos);
        Assert.Equal(4d, pedido.DistanciaKm);
        Assert.Equal(119.80m + 15.00m, pedido.ValorTotal.Valor);
        var pagamento = await db.Pagamentos.FirstAsync(p => p.PedidoId == pedido.Id);
        Assert.Equal(pedido.ValorTotal.Valor, pagamento.Valor);

        pedido.RegistrarPagamentoPix(10m, "pix-simulado");
        Assert.Equal(pedido.ValorBruto.Valor, pedido.TaxaComissaoValor!.Valor + pedido.ValorLiquidoVendedor!.Valor);
    }

    [Fact]
    public async Task AgendaDeEntrega_NaoDeveFinalizarSemConfirmacao()
    {
        using var db = CriarContexto();
        await db.Database.MigrateAsync();
        var dados = await SemearLojaAsync(db);
        var pedido = Pedido.Criar(
            dados.UsuarioId, dados.LojaId, [new ItemPedido(dados.ProdutoId, "Pizza", 59.90m, 1, true)],
            "Cliente", ModalidadeEntrega.Entrega, new Dinheiro(5.90m, "BRL"), 25, 1);
        db.Pedidos.Add(pedido);
        await db.SaveChangesAsync();

        var aprovador = new AprovarPedidoCommandHandler(db, NullLogger<AprovarPedidoCommandHandler>.Instance, new Pedidos.TestClock());
        Assert.True((await aprovador.Handle(
            new AprovarPedidoCommand(pedido.Id, dados.VendedorUserId, dados.VendedorId, false),
            CancellationToken.None)).IsSuccess);

        var agenda = await db.ItensAgenda.FirstAsync(a => a.PedidoId == pedido.Id);
        var avancar = new AvancarStatusAgendaCommandHandler(db, new Pedidos.TestClock());
        Assert.True((await avancar.Handle(
            new AvancarStatusAgendaCommand(agenda.Id, dados.VendedorId, false, StatusPedido.ProntoParaRetirada),
            CancellationToken.None)).IsSuccess);

        var bloqueado = await avancar.Handle(
            new AvancarStatusAgendaCommand(agenda.Id, dados.VendedorId, false, StatusPedido.Finalizado),
            CancellationToken.None);
        Assert.False(bloqueado.IsSuccess);
        Assert.Contains("confirmação de entrega", bloqueado.Error);

        var despachado = await avancar.Handle(
            new AvancarStatusAgendaCommand(agenda.Id, dados.VendedorId, false, StatusPedido.EmEntrega),
            CancellationToken.None);
        Assert.True(despachado.IsSuccess);
        Assert.Equal(StatusPedido.EmEntrega, (await db.Pedidos.FirstAsync(p => p.Id == pedido.Id)).Status);
    }

    [Fact]
    public async Task TransicoesDeStatus_DevemGerarNotificacaoParaOCliente()
    {
        using var db = CriarContexto();
        await db.Database.MigrateAsync();
        var dados = await SemearLojaAsync(db);

        var pedidoAprovado = Pedido.Criar(
            dados.UsuarioId, dados.LojaId, [new ItemPedido(dados.ProdutoId, "Pizza", 59.90m, 1, true)],
            "Cliente", ModalidadeEntrega.Entrega, new Dinheiro(5.90m, "BRL"), 25, 1);
        db.Pedidos.Add(pedidoAprovado);
        await db.SaveChangesAsync();

        var aprovador = new AprovarPedidoCommandHandler(db, NullLogger<AprovarPedidoCommandHandler>.Instance, new Pedidos.TestClock());
        var aprovado = await aprovador.Handle(
            new AprovarPedidoCommand(pedidoAprovado.Id, dados.VendedorUserId, dados.VendedorId, false),
            CancellationToken.None);
        Assert.True(aprovado.IsSuccess);
        Assert.True(await db.Notificacoes.AnyAsync(n => n.UsuarioId == dados.UsuarioId && n.Titulo == "Pedido em preparo"));

        var agenda = await db.ItensAgenda.FirstAsync(a => a.PedidoId == pedidoAprovado.Id);
        var avancar = new AvancarStatusAgendaCommandHandler(db, new Pedidos.TestClock());
        var pronto = await avancar.Handle(
            new AvancarStatusAgendaCommand(agenda.Id, dados.VendedorId, false, StatusPedido.ProntoParaRetirada),
            CancellationToken.None);
        Assert.True(pronto.IsSuccess);
        Assert.True(await db.Notificacoes.AnyAsync(n => n.UsuarioId == dados.UsuarioId && n.Titulo == "Pedido pronto"));

        var saiu = new SaiuParaEntregaCommandHandler(db, new Pedidos.TestClock());
        var emEntrega = await saiu.Handle(
            new SaiuParaEntregaCommand(pedidoAprovado.Id, dados.VendedorUserId, dados.VendedorId, false),
            CancellationToken.None);
        Assert.True(emEntrega.IsSuccess);
        Assert.True(await db.Notificacoes.AnyAsync(n => n.UsuarioId == dados.UsuarioId && n.Titulo == "Pedido saiu para entrega"));

        var codigo = EntregadorFicticioService.Gerar(pedidoAprovado.Id).CodigoEntrega;
        var confirmar = new ConfirmarEntregaCommandHandler(db, new Pedidos.TestClock());
        var entregue = await confirmar.Handle(
            new ConfirmarEntregaCommand(pedidoAprovado.Id, codigo, dados.VendedorUserId, dados.VendedorId, false),
            CancellationToken.None);
        Assert.True(entregue.IsSuccess);
        Assert.True(await db.Notificacoes.AnyAsync(n => n.UsuarioId == dados.UsuarioId && n.Titulo == "Pedido entregue"));
        Assert.NotNull(await db.Pedidos.Where(p => p.Id == pedidoAprovado.Id).Select(p => p.EntregueEmUtc).FirstAsync());
    }

    [Fact]
    public async Task CodigoEntrega_DeveSerExpostoSomenteAoClienteDono()
    {
        using var db = CriarContexto();
        await db.Database.MigrateAsync();
        var dados = await SemearLojaAsync(db);
        var pedido = Pedido.Criar(
            dados.UsuarioId, dados.LojaId, [new ItemPedido(dados.ProdutoId, "Pizza", 59.90m, 1, true)],
            "Cliente", ModalidadeEntrega.Entrega, new Dinheiro(5.90m, "BRL"), 25, 1);
        db.Pedidos.Add(pedido);
        await db.SaveChangesAsync();
        var handler = new AcompanharPedidoQueryHandler(db, new Pedidos.TestClock());

        var cliente = await handler.Handle(new AcompanharPedidoQuery(pedido.Id, dados.UsuarioId, null, false), CancellationToken.None);
        var vendedor = await handler.Handle(new AcompanharPedidoQuery(pedido.Id, dados.VendedorUserId, dados.VendedorId, false), CancellationToken.None);
        var admin = await handler.Handle(new AcompanharPedidoQuery(pedido.Id, Guid.NewGuid(), null, true), CancellationToken.None);

        Assert.True(cliente.IsSuccess);
        Assert.Equal(EntregadorFicticioService.Gerar(pedido.Id).CodigoEntrega, cliente.Value!.Entregador!.CodigoEntrega);
        Assert.True(vendedor.IsSuccess);
        Assert.Null(vendedor.Value!.Entregador!.CodigoEntrega);
        Assert.True(admin.IsSuccess);
        Assert.Null(admin.Value!.Entregador!.CodigoEntrega);
    }

    private AppDbContext CriarContexto()
    {
        var opcoes = new DbContextOptionsBuilder<AppDbContext>()
            .UseNpgsql(_fixture.ConnectionString, npgsql => npgsql.UseNetTopologySuite())
            .Options;
        return new AppDbContext(opcoes);
    }

    private static async Task<(Guid UsuarioId, Guid LojaId, Guid ProdutoId, Guid VendedorId, Guid VendedorUserId)> SemearLojaAsync(AppDbContext db)
    {
        var sufixo = Guid.NewGuid().ToString("N")[..8];
        var categoria = new CategoriaLoja("Pizzarias", $"pizzarias-{sufixo}", 1);
        var cliente = new Usuario("Cliente Teste", $"cliente-{sufixo}@teste.local", "hash");
        var vendedorUsuario = new Usuario("Vendedor Teste", $"vendedor-{sufixo}@teste.local", "hash");
        var vendedor = new Vendedor(
            vendedorUsuario.Id, "Pizzaria Teste", categoria.Id, "Rua Teste, 1", "01310-100",
            "11999999999", null, -23.561414, -46.656013);
        var localizacao = NtsGeometryServices.Instance.CreateGeometryFactory(srid: 4326)
            .CreatePoint(new Coordinate(-46.656013, -23.561414));
        var loja = new Loja(vendedor.Id, "Pizzaria Teste", categoria.Id, "Rua Teste, 1", "01310-100", localizacao);
        loja.Aprovar();
        var produto = new Produto(loja.Id, "Pizza", "Descrição", 59.90m, 10);
        produto.Aprovar();

        db.CategoriasLoja.Add(categoria);
        db.Usuarios.Add(cliente);
        db.Usuarios.Add(vendedorUsuario);
        db.Vendedores.Add(vendedor);
        db.Lojas.Add(loja);
        db.Produtos.Add(produto);
        await db.SaveChangesAsync();
        return (cliente.Id, loja.Id, produto.Id, vendedor.Id, vendedorUsuario.Id);
    }

    private sealed class GeocodificadorQueFalha : IGeocodingService
    {
        public Task<CoordenadaResultado?> GeocodificarAsync(string endereco, string cep, CancellationToken ct)
            => throw new InvalidOperationException("Geocodificação não deveria ser chamada.");

        public Task<CoordenadaResultado?> GeocodificarCepAsync(string cep, CancellationToken ct)
            => throw new InvalidOperationException("Geocodificação não deveria ser chamada.");
    }

    private sealed class MediatorEstimativaFixa : IMediator
    {
        public Task<TResponse> Send<TResponse>(IRequest<TResponse> request, CancellationToken cancellationToken = default)
        {
            if (request is CalcularEntregaQuery)
                return Task.FromResult((TResponse)(object)Result<EntregaEstimadaDto>.Success(
                    new EntregaEstimadaDto(4, 15.00m, 36, false)));
            throw new InvalidOperationException("Requisição não esperada.");
        }

        public Task Send<TRequest>(TRequest request, CancellationToken cancellationToken = default)
            where TRequest : IRequest => throw new InvalidOperationException("Requisição não esperada.");

        public Task<object?> Send(object request, CancellationToken cancellationToken = default)
            => throw new InvalidOperationException("Requisição não esperada.");

        public Task Publish(object notification, CancellationToken cancellationToken = default) => Task.CompletedTask;

        public Task Publish<TNotification>(TNotification notification, CancellationToken cancellationToken = default)
            where TNotification : INotification => Task.CompletedTask;

        public IAsyncEnumerable<TResponse> CreateStream<TResponse>(IStreamRequest<TResponse> request, CancellationToken cancellationToken = default)
            => AsyncEnumerable.Empty<TResponse>();

        public IAsyncEnumerable<object?> CreateStream(object request, CancellationToken cancellationToken = default)
            => AsyncEnumerable.Empty<object?>();
    }
}
