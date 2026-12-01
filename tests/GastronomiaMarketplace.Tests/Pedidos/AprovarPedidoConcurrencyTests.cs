namespace GastronomiaMarketplace.Tests.Pedidos;

using System;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using GastronomiaMarketplace.Application.Common.Exceptions;
using GastronomiaMarketplace.Application.Common.Models;
using GastronomiaMarketplace.Application.Pedidos.Commands.AprovarPedido;
using GastronomiaMarketplace.Domain.Entities;
using GastronomiaMarketplace.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging.Abstractions;
using NetTopologySuite;
using NetTopologySuite.Geometries;
using Xunit;

public sealed class AprovarPedidoConcurrencyTests : IClassFixture<PostgresFixture>
{
    private readonly PostgresFixture _fixture;

    public AprovarPedidoConcurrencyTests(PostgresFixture fixture) => _fixture = fixture;

    [Fact]
    public async Task DoisAprovarConcorrentes_DisputandoUltimaUnidade_UmDeveFalhar()
    {
        var dados = await SemearAsync();

        using var contextoA = CriarContexto();
        using var contextoB = CriarContexto();

        var logger = NullLogger<AprovarPedidoCommandHandler>.Instance;
        var handlerA = new AprovarPedidoCommandHandler(contextoA, logger, new TestClock());
        var handlerB = new AprovarPedidoCommandHandler(contextoB, logger, new TestClock());

        var cmdA = new AprovarPedidoCommand(dados.PedidoAId, dados.UsuarioId, dados.VendedorId, false);
        var cmdB = new AprovarPedidoCommand(dados.PedidoBId, dados.UsuarioId, dados.VendedorId, false);

        var resultados = await Task.WhenAll(
            CapturarAsync(handlerA.Handle(cmdA, CancellationToken.None)),
            CapturarAsync(handlerB.Handle(cmdB, CancellationToken.None)));

        Assert.Equal(1, resultados.Count(r => r is not null && r.IsSuccess));
        Assert.Equal(1, resultados.Count(r => r is null || !r.IsSuccess));

        using var verificacao = CriarContexto();
        var estoque = await verificacao.Produtos
            .AsNoTracking()
            .Where(p => p.Id == dados.ProdutoId)
            .Select(p => p.QuantidadeEmEstoque)
            .SingleAsync();
        var agenda = await verificacao.ItensAgenda
            .CountAsync(a => a.PedidoId == dados.PedidoAId || a.PedidoId == dados.PedidoBId);

        Assert.Equal(0, estoque);
        Assert.Equal(1, agenda);
    }

    private AppDbContext CriarContexto()
    {
        var opcoes = new DbContextOptionsBuilder<AppDbContext>()
            .UseNpgsql(_fixture.ConnectionString, npgsql => npgsql.UseNetTopologySuite())
            .Options;
        return new AppDbContext(opcoes);
    }

    private async Task<(Guid UsuarioId, Guid VendedorId, Guid ProdutoId, Guid PedidoAId, Guid PedidoBId)> SemearAsync()
    {
        using var db = CriarContexto();
        await db.Database.MigrateAsync();

        var categoria = new CategoriaLoja("Pizzarias", "pizzarias", 1);
        var usuario = new Usuario("Cliente Teste", $"cliente-{Guid.NewGuid()}@teste.local", "hash", "00000000001");
        var vendedor = new Vendedor(
            usuario.Id, "Pizzaria Teste", categoria.Id, "Rua Teste, 1", "01310-100",
            "11999999999", null, -23.561414, -46.656013);
        var localizacao = NtsGeometryServices.Instance.CreateGeometryFactory(srid: 4326)
            .CreatePoint(new Coordinate(-46.656013, -23.561414));
        var loja = new Loja(vendedor.Id, "Pizzaria Teste", categoria.Id, "Rua Teste, 1", "01310-100", localizacao);
        loja.Aprovar();

        var produto = new Produto(loja.Id, "Pizza", "Descrição", 59.90m, 1);
        produto.Aprovar();

        var itemA = new ItemPedido(produto.Id, "Pizza", 59.90m, 1);
        var itemB = new ItemPedido(produto.Id, "Pizza", 59.90m, 1);
        var pedidoA = Pedido.Criar(usuario.Id, loja.Id, [itemA], "Cliente Teste");
        var pedidoB = Pedido.Criar(usuario.Id, loja.Id, [itemB], "Cliente Teste");

        db.CategoriasLoja.Add(categoria);
        db.Usuarios.Add(usuario);
        db.Vendedores.Add(vendedor);
        db.Lojas.Add(loja);
        db.Produtos.Add(produto);
        db.Pedidos.AddRange(pedidoA, pedidoB);
        await db.SaveChangesAsync();

        return (usuario.Id, vendedor.Id, produto.Id, pedidoA.Id, pedidoB.Id);
    }

    private static async Task<Result<Guid>?> CapturarAsync(Task<Result<Guid>> tarefa)
    {
        try
        {
            return await tarefa;
        }
        catch (ConflitoException)
        {
            return null;
        }
    }
}
