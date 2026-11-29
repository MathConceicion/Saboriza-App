namespace GastronomiaMarketplace.Application.Dashboard.Queries.TaxaAprovacaoLojas;

using MediatR;
using Microsoft.EntityFrameworkCore;
using GastronomiaMarketplace.Application.Common.Interfaces;
using GastronomiaMarketplace.Domain.Enums;

public sealed class TaxaAprovacaoLojasQueryHandler : IRequestHandler<TaxaAprovacaoLojasQuery, TaxaAprovacaoLojasDto>
{
    private readonly IAppDbContext _db;

    public TaxaAprovacaoLojasQueryHandler(IAppDbContext db) => _db = db;

    public async Task<TaxaAprovacaoLojasDto> Handle(TaxaAprovacaoLojasQuery request, CancellationToken ct)
    {
        var aprovadas = await _db.Vendedores.CountAsync(v => v.Status == StatusVendedor.Aprovado, ct);
        var pendentes = await _db.Vendedores.CountAsync(
            v => v.Status == StatusVendedor.PendenteAprovacao || v.Status == StatusVendedor.EmAnalise, ct);
        var recusadas = await _db.Vendedores.CountAsync(v => v.Status == StatusVendedor.Rejeitado, ct);
        var total = aprovadas + pendentes + recusadas;
        var taxa = total == 0
            ? 0m
            : decimal.Round(aprovadas * 100m / total, 2, MidpointRounding.AwayFromZero);

        return new TaxaAprovacaoLojasDto(aprovadas, pendentes, recusadas, total, taxa);
    }
}
