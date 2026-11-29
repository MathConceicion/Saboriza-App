namespace GastronomiaMarketplace.Application.Dashboard.Queries.TaxaCancelamento;

using MediatR;
using Microsoft.EntityFrameworkCore;
using GastronomiaMarketplace.Application.Common.Interfaces;
using GastronomiaMarketplace.Domain.Enums;

public sealed class TaxaCancelamentoQueryHandler : IRequestHandler<TaxaCancelamentoQuery, TaxaCancelamentoDto>
{
    private readonly IAppDbContext _db;

    public TaxaCancelamentoQueryHandler(IAppDbContext db) => _db = db;

    public async Task<TaxaCancelamentoDto> Handle(TaxaCancelamentoQuery request, CancellationToken ct)
    {
        var query = _db.Pedidos
            .AsNoTracking()
            .Where(p => !request.De.HasValue || p.CriadoEmUtc >= request.De.Value)
            .Where(p => !request.Ate.HasValue || p.CriadoEmUtc <= request.Ate.Value);

        var total = await query.CountAsync(ct);
        var cancelados = await query.Where(p => p.Status == StatusPedido.Cancelado).CountAsync(ct);
        var taxa = total == 0
            ? 0m
            : decimal.Round(cancelados * 100m / total, 2, MidpointRounding.AwayFromZero);

        return new TaxaCancelamentoDto(total, cancelados, taxa, request.De, request.Ate);
    }
}
