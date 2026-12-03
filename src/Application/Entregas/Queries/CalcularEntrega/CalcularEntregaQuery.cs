namespace GastronomiaMarketplace.Application.Entregas.Queries.CalcularEntrega;

using MediatR;
using Microsoft.EntityFrameworkCore;
using NetTopologySuite.Geometries;
using GastronomiaMarketplace.Application.Common.Interfaces;
using GastronomiaMarketplace.Application.Common.Models;
using GastronomiaMarketplace.Domain.Services;

public sealed record CalcularEntregaQuery(Guid LojaId, string? Cep, double? Latitude, double? Longitude)
    : IRequest<Result<EntregaEstimadaDto>>;

public sealed record EntregaEstimadaDto(double DistanciaKm, decimal TaxaEntrega, int EtaMinutos, bool Estimado);

public sealed class CalcularEntregaQueryHandler : IRequestHandler<CalcularEntregaQuery, Result<EntregaEstimadaDto>>
{
    private readonly IAppDbContext _db;
    private readonly IGeocodingService _geocoding;

    public CalcularEntregaQueryHandler(IAppDbContext db, IGeocodingService geocoding)
    {
        _db = db;
        _geocoding = geocoding;
    }

    public async Task<Result<EntregaEstimadaDto>> Handle(CalcularEntregaQuery request, CancellationToken ct)
    {
        var loja = await _db.Lojas
            .AsNoTracking()
            .Where(l => l.Id == request.LojaId && l.Ativo && l.Aprovado)
            .Select(l => new { l.Id, l.Localizacao })
            .FirstOrDefaultAsync(ct);
        if (loja is null)
            return Result<EntregaEstimadaDto>.Failure("Loja não encontrada.");
        if (loja.Localizacao is null)
            return Result<EntregaEstimadaDto>.Failure("Loja sem localização cadastrada.");

        CoordenadaResultado? coordenada = null;
        if (request.Latitude.HasValue && request.Longitude.HasValue)
            coordenada = new CoordenadaResultado(request.Latitude.Value, request.Longitude.Value);
        else if (!string.IsNullOrWhiteSpace(request.Cep))
            coordenada = await _geocoding.GeocodificarCepAsync(request.Cep, ct);

        bool estimado = coordenada is null;
        double distanciaKm = estimado ? 3.0 : await CalcularDistanciaKmAsync(loja.Id, coordenada!, ct);

        return Result<EntregaEstimadaDto>.Success(new EntregaEstimadaDto(
            Math.Round(distanciaKm, 2),
            TaxaEntregaCalculator.CalcularTaxa(distanciaKm),
            TaxaEntregaCalculator.CalcularEtaMinutos(distanciaKm),
            estimado));
    }

    private async Task<double> CalcularDistanciaKmAsync(Guid lojaId, CoordenadaResultado destino, CancellationToken ct)
    {
        var geometryFactory = NetTopologySuite.NtsGeometryServices.Instance.CreateGeometryFactory(srid: 4326);
        var pontoCliente = geometryFactory.CreatePoint(new Coordinate(destino.Longitude, destino.Latitude));
        var distanciaMetros = await _db.Lojas
            .AsNoTracking()
            .Where(l => l.Id == lojaId)
            .Select(l => l.Localizacao!.Distance(pontoCliente))
            .FirstAsync(ct);
        return distanciaMetros / 1000.0;
    }
}
