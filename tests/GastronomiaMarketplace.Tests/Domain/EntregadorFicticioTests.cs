namespace GastronomiaMarketplace.Tests.Domain;

using GastronomiaMarketplace.Domain.Services;
using Xunit;

public sealed class EntregadorFicticioTests
{
    [Fact]
    public void MesmoPedido_GeraMesmoEntregadorECodigo()
    {
        var pedidoId = Guid.NewGuid();

        var primeiro = EntregadorFicticioService.Gerar(pedidoId);
        var segundo = EntregadorFicticioService.Gerar(pedidoId);

        Assert.Equal(primeiro, segundo);
    }

    [Fact]
    public void PedidosDiferentes_GeramEntregadoresDiferentes()
    {
        var primeiro = EntregadorFicticioService.Gerar(Guid.NewGuid());
        var segundo = EntregadorFicticioService.Gerar(Guid.NewGuid());

        Assert.NotEqual(primeiro.CodigoEntrega, segundo.CodigoEntrega);
    }

    [Fact]
    public void Codigo_TemQuatroDigitos()
    {
        var entregador = EntregadorFicticioService.Gerar(Guid.NewGuid());

        Assert.Equal(4, entregador.CodigoEntrega.Length);
        Assert.All(entregador.CodigoEntrega, c => Assert.True(char.IsDigit(c)));
        Assert.Equal(4.9m, entregador.Nota);
    }
}
