namespace GastronomiaMarketplace.Tests.Domain;

using System;
using System.Collections.Generic;
using GastronomiaMarketplace.Domain.Entities;
using GastronomiaMarketplace.Domain.Exceptions;
using Xunit;

public sealed class PedidoTests
{
    private static Pedido CriarPedido()
    {
        var item = new ItemPedido(Guid.NewGuid(), "Pizza", 59.90m, 1);
        return Pedido.Criar(Guid.NewGuid(), Guid.NewGuid(), [item], "Cliente Teste");
    }

    [Fact]
    public void Criar_SemItens_DeveLancar()
    {
        Assert.Throws<RegraDeNegocioException>(() =>
            Pedido.Criar(Guid.NewGuid(), Guid.NewGuid(), new List<ItemPedido>(), null));
    }

    [Fact]
    public void RegistrarPagamentoPix_DeveManterInvariante()
    {
        var pedido = CriarPedido();

        pedido.RegistrarPagamentoPix(8.5m, "pix-ficticio");

        Assert.Equal(59.90m, pedido.ValorBruto.Valor);
        Assert.Equal(5.09m, pedido.TaxaComissaoValor!.Valor);
        Assert.Equal(54.81m, pedido.ValorLiquidoVendedor!.Valor);
        Assert.Equal(pedido.ValorBruto.Valor, pedido.TaxaComissaoValor.Valor + pedido.ValorLiquidoVendedor.Valor);
    }

    [Fact]
    public void RegistrarPagamentoPix_Duplicado_DeveLancar()
    {
        var pedido = CriarPedido();
        pedido.RegistrarPagamentoPix(8.5m, "pix-ficticio");

        Assert.Throws<RegraDeNegocioException>(() => pedido.RegistrarPagamentoPix(8.5m, "pix-ficticio"));
    }

    [Fact]
    public void Aprovar_TransicaoInvalida_DeveLancar()
    {
        var pedido = CriarPedido();
        pedido.Aprovar(Guid.NewGuid(), DateTime.UtcNow);

        Assert.Throws<RegraDeNegocioException>(() => pedido.Aprovar(Guid.NewGuid(), DateTime.UtcNow));
    }
}
