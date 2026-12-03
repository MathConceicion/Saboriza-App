namespace GastronomiaMarketplace.Domain.Services;

public static class TaxaEntregaCalculator
{
    public static decimal CalcularTaxa(double distanciaKm)
    {
        var km = Math.Max(0, distanciaKm);
        var bruta = decimal.Round((decimal)km * 2.50m, 2, MidpointRounding.AwayFromZero);
        return Math.Min(25.00m, Math.Max(5.90m, bruta));
    }

    public static int CalcularEtaMinutos(double distanciaKm)
    {
        var km = Math.Max(0, distanciaKm);
        var estimativa = decimal.Round(20m + (decimal)km * 4m, 0, MidpointRounding.AwayFromZero);
        return (int)Math.Clamp(estimativa, 25m, 60m);
    }
}
