namespace GastronomiaMarketplace.Tests.Domain;

using GastronomiaMarketplace.Domain.Entities;
using GastronomiaMarketplace.Domain.Enums;
using GastronomiaMarketplace.Domain.Exceptions;
using GastronomiaMarketplace.Domain.Services;
using GastronomiaMarketplace.Domain.ValueObjects;
using Xunit;

public sealed class EntregaTransicoesTests
{
    private static Pedido CriarPedidoEntrega()
    {
        var item = new ItemPedido(Guid.NewGuid(), "Pizza", 59.90m, 1);
        return Pedido.Criar(
            Guid.NewGuid(),
            Guid.NewGuid(),
            [item],
            "Cliente Teste",
            ModalidadeEntrega.Entrega,
            new Dinheiro(5.90m, "BRL"),
            30,
            3);
    }

    [Fact]
    public void PedidoDeEntrega_AvançaAteEntregue_ComCodigoCorreto()
    {
        var pedido = CriarPedidoEntrega();
        var agora = DateTime.UtcNow;
        pedido.Aprovar(Guid.NewGuid(), agora);
        pedido.MarcarProntoParaRetirada();
        pedido.SaiuParaEntrega(agora.AddMinutes(1));

        Assert.Equal(StatusPedido.EmEntrega, pedido.Status);
        var codigo = EntregadorFicticioService.Gerar(pedido.Id).CodigoEntrega;
        pedido.ConfirmarEntrega(codigo, agora.AddMinutes(30));

        Assert.Equal(StatusPedido.Entregue, pedido.Status);
        Assert.NotNull(pedido.EntregueEmUtc);
    }

    [Fact]
    public void CodigoInvalido_NaoFinalizaEntrega()
    {
        var pedido = CriarPedidoEntrega();
        pedido.Aprovar(Guid.NewGuid(), DateTime.UtcNow);
        pedido.MarcarProntoParaRetirada();
        pedido.SaiuParaEntrega(DateTime.UtcNow);

        Assert.Throws<RegraDeNegocioException>(() => pedido.ConfirmarEntrega("0000", DateTime.UtcNow));
        Assert.Equal(StatusPedido.EmEntrega, pedido.Status);
    }

    [Fact]
    public void PedidoDeRetirada_NaoPodeSairParaEntrega()
    {
        var item = new ItemPedido(Guid.NewGuid(), "Pizza", 59.90m, 1);
        var pedido = Pedido.Criar(Guid.NewGuid(), Guid.NewGuid(), [item]);

        Assert.Throws<RegraDeNegocioException>(() => pedido.SaiuParaEntrega(DateTime.UtcNow));
    }
}
