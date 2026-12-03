namespace GastronomiaMarketplace.Tests.Pedidos;

using System;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using GastronomiaMarketplace.Application.Common.Interfaces;
using GastronomiaMarketplace.Application.Pedidos.Commands.CriarPedido;
using GastronomiaMarketplace.Domain.Entities;
using GastronomiaMarketplace.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using NetTopologySuite;
using NetTopologySuite.Geometries;
using Xunit;

public sealed class CriarPedidoLojaFechadaTests : IClassFixture<PostgresFixture>
{
    private readonly PostgresFixture _fixture;
    private static readonly DateTime SegundaAsDezDaManhaEmBrasilia = new(2026, 11, 30, 13, 0, 0, DateTimeKind.Utc);

    public CriarPedidoLojaFechadaTests(PostgresFixture fixture) => _fixture = fixture;

    [Fact]
    public async Task Vendedor_NaoDeveComprarNaPropriaLoja()
    {
        var dados = await SemearAsync(null);

        using var db = CriarContexto();
        var handler = new CriarPedidoCommandHandler(db, new RelogioFixo(SegundaAsDezDaManhaEmBrasilia));
        var resultado = await handler.Handle(
            new CriarPedidoCommand(dados.VendedorUsuarioId, dados.LojaId, [new CriarPedidoItemDto(dados.ProdutoId, 1)]),
            CancellationToken.None);

        Assert.False(resultado.IsSuccess);
        Assert.Contains("própria loja", resultado.Error);
    }

    [Fact]
    public async Task LojaFechada_NaoDeveCriarPedido()
    {
        var dados = await SemearAsync("""[{"dia":1,"abertura":"09:00","fechamento":"18:00","ativo":false}]""");

        using var db = CriarContexto();
        var handler = new CriarPedidoCommandHandler(db, new RelogioFixo(SegundaAsDezDaManhaEmBrasilia));
        var resultado = await handler.Handle(
            new CriarPedidoCommand(dados.UsuarioId, dados.LojaId, [new CriarPedidoItemDto(dados.ProdutoId, 1)]),
            CancellationToken.None);

        Assert.False(resultado.IsSuccess);
        Assert.Contains("Loja fechada", resultado.Error);
        using var verificacao = CriarContexto();
        Assert.Equal(0, await verificacao.Pedidos.CountAsync(p => p.LojaId == dados.LojaId));
    }

    [Fact]
    public async Task LojaAberta_DeveCriarPedido()
    {
        var dados = await SemearAsync("""[{"dia":1,"abertura":"09:00","fechamento":"18:00","ativo":true}]""");

        using var db = CriarContexto();
        var handler = new CriarPedidoCommandHandler(db, new RelogioFixo(SegundaAsDezDaManhaEmBrasilia));
        var resultado = await handler.Handle(
            new CriarPedidoCommand(dados.UsuarioId, dados.LojaId, [new CriarPedidoItemDto(dados.ProdutoId, 1)]),
            CancellationToken.None);

        Assert.True(resultado.IsSuccess);
    }

    [Fact]
    public async Task LojaSemHorarioCadastrado_DevePermitirPedido()
    {
        var dados = await SemearAsync(null);

        using var db = CriarContexto();
        var handler = new CriarPedidoCommandHandler(db, new RelogioFixo(SegundaAsDezDaManhaEmBrasilia));
        var resultado = await handler.Handle(
            new CriarPedidoCommand(dados.UsuarioId, dados.LojaId, [new CriarPedidoItemDto(dados.ProdutoId, 1)]),
            CancellationToken.None);

        Assert.True(resultado.IsSuccess);
    }

    private AppDbContext CriarContexto()
    {
        var opcoes = new DbContextOptionsBuilder<AppDbContext>()
            .UseNpgsql(_fixture.ConnectionString, npgsql => npgsql.UseNetTopologySuite())
            .Options;
        return new AppDbContext(opcoes);
    }

    private async Task<(Guid UsuarioId, Guid VendedorUsuarioId, Guid LojaId, Guid ProdutoId)> SemearAsync(string? horarioJson)
    {
        using var db = CriarContexto();
        await db.Database.MigrateAsync();

        var categoria = new CategoriaLoja("Pizzarias", $"pizzarias-{Guid.NewGuid():N}", 1);
        var usuario = new Usuario("Cliente Teste", $"cliente-{Guid.NewGuid()}@teste.local", "hash");
        var vendedorUsuario = new Usuario("Vendedor Teste", $"vendedor-{Guid.NewGuid()}@teste.local", "hash");
        var vendedor = new Vendedor(
            vendedorUsuario.Id, "Pizzaria Teste", categoria.Id, "Rua Teste, 1", "01310-100",
            "11999999999", null, -23.561414, -46.656013);
        var localizacao = NtsGeometryServices.Instance.CreateGeometryFactory(srid: 4326)
            .CreatePoint(new Coordinate(-46.656013, -23.561414));
        var loja = new Loja(vendedor.Id, "Pizzaria Teste", categoria.Id, "Rua Teste, 1", "01310-100", localizacao);
        loja.Aprovar();
        if (horarioJson is not null) loja.DefinirHorarioSemanal(horarioJson);
        var produto = new Produto(loja.Id, "Pizza", "Descrição", 59.90m, 5);
        produto.Aprovar();

        db.CategoriasLoja.Add(categoria);
        db.Usuarios.Add(usuario);
        db.Usuarios.Add(vendedorUsuario);
        db.Vendedores.Add(vendedor);
        db.Lojas.Add(loja);
        db.Produtos.Add(produto);
        await db.SaveChangesAsync();

        return (usuario.Id, vendedorUsuario.Id, loja.Id, produto.Id);
    }

    private sealed class RelogioFixo : IClock
    {
        public RelogioFixo(DateTime utcNow) => UtcNow = utcNow;

        public DateTime UtcNow { get; }
    }
}
