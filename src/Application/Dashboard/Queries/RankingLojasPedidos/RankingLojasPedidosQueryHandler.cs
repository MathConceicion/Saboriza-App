namespace GastronomiaMarketplace.Application.Dashboard.Queries.RankingLojasPedidos;

using MediatR;
using Microsoft.EntityFrameworkCore;
using GastronomiaMarketplace.Application.Common.Interfaces;

public sealed class RankingLojasPedidosQueryHandler : IRequestHandler<RankingLojasPedidosQuery, IReadOnlyList<LojaRankingPedidosDto>>
{
    private readonly IAppDbContext _db;

    public RankingLojasPedidosQueryHandler(IAppDbContext db) => _db = db;

    public async Task<IReadOnlyList<LojaRankingPedidosDto>> Handle(RankingLojasPedidosQuery request, CancellationToken ct)
    {
        var query = _db.Pedidos
            .AsNoTracking()
            .Where(p => !request.De.HasValue || p.CriadoEmUtc >= request.De.Value)
            .Where(p => !request.Ate.HasValue || p.CriadoEmUtc <= request.Ate.Value);

        var agrupados = await query
            .GroupBy(p => new { p.LojaId, NomeLoja = p.Loja.Nome })
            .Select(g => new { g.Key.LojaId, g.Key.NomeLoja, QuantidadePedidos = g.Count() })
            .OrderByDescending(x => x.QuantidadePedidos)
            .ThenBy(x => x.NomeLoja)
            .Take(request.Quantidade)
            .ToListAsync(ct);

        return agrupados
            .Select(x => new LojaRankingPedidosDto(x.LojaId, x.NomeLoja, x.QuantidadePedidos))
            .OrderByDescending(x => x.QuantidadePedidos)
            .ThenBy(x => x.NomeLoja)
            .Take(request.Quantidade)
            .ToList();
    }
}
