namespace GastronomiaMarketplace.Application.Financeiro.Queries.MetricasRecorrentes;

using MediatR;
using Microsoft.EntityFrameworkCore;
using GastronomiaMarketplace.Application.Common.Interfaces;
using GastronomiaMarketplace.Domain.Enums;

public sealed record MetricasRecorrentesDto(
    decimal Mrr,
    decimal Arr,
    decimal TotalRecebido,
    decimal TotalPendente,
    decimal TotalRecusado,
    decimal TotalReembolsado,
    int QtdRecebidos,
    int QtdPendentes,
    int QtdRecusados,
    int QtdReembolsados,
    DateTime Inicio,
    DateTime Fim
);

public sealed record MetricasRecorrentesQuery : IRequest<MetricasRecorrentesDto>;

public sealed class MetricasRecorrentesQueryHandler : IRequestHandler<MetricasRecorrentesQuery, MetricasRecorrentesDto>
{
    private readonly IAppDbContext _db;

    public MetricasRecorrentesQueryHandler(IAppDbContext db) => _db = db;

    public async Task<MetricasRecorrentesDto> Handle(MetricasRecorrentesQuery request, CancellationToken ct)
    {
        var fim = DateTime.UtcNow;
        var inicio = fim.AddDays(-30);

        var comissoes = await _db.Pedidos
            .AsNoTracking()
            .Where(p => p.Status == StatusPedido.Finalizado || p.Status == StatusPedido.Entregue)
            .Where(p => p.CriadoEmUtc >= inicio && p.CriadoEmUtc <= fim)
            .Where(p => p.TaxaComissaoValor != null)
            .Select(p => p.TaxaComissaoValor!.Valor)
            .ToListAsync(ct);

        var mrr = decimal.Round(comissoes.Sum(), 2, MidpointRounding.AwayFromZero);
        var arr = decimal.Round(mrr * 12m, 2, MidpointRounding.AwayFromZero);

        var porStatus = await _db.Pagamentos
            .AsNoTracking()
            .GroupBy(p => p.Status)
            .Select(g => new { Status = g.Key, Total = g.Sum(p => p.Valor), Quantidade = g.Count() })
            .ToListAsync(ct);

        decimal Total(StatusPagamento status) => porStatus.FirstOrDefault(x => x.Status == status)?.Total ?? 0m;
        int Quantidade(StatusPagamento status) => porStatus.FirstOrDefault(x => x.Status == status)?.Quantidade ?? 0;

        return new MetricasRecorrentesDto(
            mrr,
            arr,
            Total(StatusPagamento.Recebido),
            Total(StatusPagamento.Pendente),
            Total(StatusPagamento.Recusado),
            Total(StatusPagamento.Reembolsado),
            Quantidade(StatusPagamento.Recebido),
            Quantidade(StatusPagamento.Pendente),
            Quantidade(StatusPagamento.Recusado),
            Quantidade(StatusPagamento.Reembolsado),
            inicio,
            fim
        );
    }
}
