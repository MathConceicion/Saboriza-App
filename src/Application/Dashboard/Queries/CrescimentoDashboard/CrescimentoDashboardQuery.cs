namespace GastronomiaMarketplace.Application.Dashboard.Queries.CrescimentoDashboard;

using System.Globalization;
using MediatR;
using Microsoft.EntityFrameworkCore;
using GastronomiaMarketplace.Application.Common.Interfaces;
using GastronomiaMarketplace.Domain.Enums;

public sealed record CrescimentoDashboardQuery(int Meses = 6) : IRequest<IReadOnlyList<PontoCrescimentoDto>>;

public sealed record PontoCrescimentoDto(
    string Mes,
    int Usuarios,
    int Lojas,
    decimal Vendas
);

public sealed class CrescimentoDashboardQueryHandler : IRequestHandler<CrescimentoDashboardQuery, IReadOnlyList<PontoCrescimentoDto>>
{
    private readonly IAppDbContext _db;

    public CrescimentoDashboardQueryHandler(IAppDbContext db) => _db = db;

    public async Task<IReadOnlyList<PontoCrescimentoDto>> Handle(CrescimentoDashboardQuery request, CancellationToken ct)
    {
        var agora = DateTime.UtcNow;
        var mesAtual = new DateTime(agora.Year, agora.Month, 1, 0, 0, 0, DateTimeKind.Utc);
        var inicio = mesAtual.AddMonths(-(request.Meses - 1));
        var fim = mesAtual.AddMonths(1);

        var usuariosPorMes = await _db.Usuarios
            .AsNoTracking()
            .Where(u => !u.IsDeleted && !u.IsAnonimizado && u.CriadoEmUtc >= inicio && u.CriadoEmUtc < fim)
            .GroupBy(u => new { u.CriadoEmUtc.Year, u.CriadoEmUtc.Month })
            .Select(g => new { g.Key.Year, g.Key.Month, Total = g.Count() })
            .ToListAsync(ct);

        var lojasPorMes = await _db.Vendedores
            .AsNoTracking()
            .Where(v => v.CriadoEmUtc >= inicio && v.CriadoEmUtc < fim)
            .GroupBy(v => new { v.CriadoEmUtc.Year, v.CriadoEmUtc.Month })
            .Select(g => new { g.Key.Year, g.Key.Month, Total = g.Count() })
            .ToListAsync(ct);

        var pedidos = await _db.Pedidos
            .AsNoTracking()
            .Where(p => (p.Status == StatusPedido.Finalizado || p.Status == StatusPedido.Entregue) && p.CriadoEmUtc >= inicio && p.CriadoEmUtc < fim)
            .Select(p => new { p.CriadoEmUtc.Year, p.CriadoEmUtc.Month, Valor = p.ValorBruto.Valor })
            .ToListAsync(ct);
        var vendasPorMes = pedidos
            .GroupBy(p => new { p.Year, p.Month })
            .Select(g => new { g.Key.Year, g.Key.Month, Total = g.Sum(p => p.Valor) })
            .ToList();

        var resultado = new List<PontoCrescimentoDto>();
        for (int i = request.Meses - 1; i >= 0; i--)
        {
            var inicioMes = mesAtual.AddMonths(-i);
            var usuarios = usuariosPorMes.FirstOrDefault(x => x.Year == inicioMes.Year && x.Month == inicioMes.Month)?.Total ?? 0;
            var lojas = lojasPorMes.FirstOrDefault(x => x.Year == inicioMes.Year && x.Month == inicioMes.Month)?.Total ?? 0;
            var vendas = vendasPorMes.FirstOrDefault(x => x.Year == inicioMes.Year && x.Month == inicioMes.Month)?.Total ?? 0m;

            resultado.Add(new PontoCrescimentoDto(
                inicioMes.ToString("MMM/yyyy", CultureInfo.InvariantCulture),
                usuarios,
                lojas,
                vendas
            ));
        }

        return resultado;
    }
}
