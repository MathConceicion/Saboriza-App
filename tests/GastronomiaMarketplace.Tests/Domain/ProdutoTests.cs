namespace GastronomiaMarketplace.Tests.Domain;

using System;
using GastronomiaMarketplace.Domain.Entities;
using GastronomiaMarketplace.Domain.Exceptions;
using Xunit;

public sealed class ProdutoTests
{
    private static Produto CriarProduto(int estoque) =>
        new(Guid.NewGuid(), "Pizza", "Descrição", 59.90m, estoque);

    [Fact]
    public void DebitarEstoque_DeveReduzirQuantidade()
    {
        var produto = CriarProduto(5);

        produto.DebitarEstoque(2);

        Assert.Equal(3, produto.QuantidadeEmEstoque);
    }

    [Fact]
    public void DebitarEstoque_SemDisponibilidade_DeveLancar()
    {
        var produto = CriarProduto(1);

        Assert.Throws<RegraDeNegocioException>(() => produto.DebitarEstoque(2));
        Assert.Equal(1, produto.QuantidadeEmEstoque);
    }

    [Fact]
    public void DebitarEstoque_ComQuantidadeInvalida_DeveLancar()
    {
        var produto = CriarProduto(1);

        Assert.Throws<RegraDeNegocioException>(() => produto.DebitarEstoque(0));
    }

    [Fact]
    public void EstornarEstoque_DeveDevolverQuantidade()
    {
        var produto = CriarProduto(2);
        produto.DebitarEstoque(2);

        produto.EstornarEstoque(2);

        Assert.Equal(2, produto.QuantidadeEmEstoque);
    }
}
