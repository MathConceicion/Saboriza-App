namespace GastronomiaMarketplace.Tests.Domain;

using GastronomiaMarketplace.Domain.Services;
using Xunit;

public sealed class TaxaEntregaCalculatorTests
{
    [Fact]
    public void TaxaMinima_QuandoDistanciaPequena()
    {
        Assert.Equal(5.90m, TaxaEntregaCalculator.CalcularTaxa(0.5));
    }

    [Fact]
    public void TaxaProporcional_QuandoDistanciaMedia()
    {
        Assert.Equal(12.50m, TaxaEntregaCalculator.CalcularTaxa(5.0));
    }

    [Fact]
    public void TaxaTeto_QuandoDistanciaLonga()
    {
        Assert.Equal(25.00m, TaxaEntregaCalculator.CalcularTaxa(50));
    }

    [Fact]
    public void EtaDentroDosLimites()
    {
        Assert.Equal(25, TaxaEntregaCalculator.CalcularEtaMinutos(0));
        Assert.Equal(60, TaxaEntregaCalculator.CalcularEtaMinutos(50));
    }
}
