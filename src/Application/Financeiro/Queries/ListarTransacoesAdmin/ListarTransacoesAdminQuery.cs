namespace GastronomiaMarketplace.Application.Financeiro.Queries.ListarTransacoesAdmin;

using MediatR;
using Microsoft.EntityFrameworkCore;
using GastronomiaMarketplace.Application.Common.Interfaces;
using GastronomiaMarketplace.Application.Common.Models;
using GastronomiaMarketplace.Domain.Enums;

public sealed record ListarTransacoesAdminQuery(
    StatusPagamento? Status,
    string? Busca,
    int Pagina = 1,
    int Tamanho = 20
) : IRequest<PaginatedList<TransacaoAdminDto>>;

public sealed record TransacaoAdminDto(
    Guid Id,
    string Tipo,
    Guid PagamentoId,
    Guid PedidoId,
    string ClienteNome,
    decimal Valor,
    string Status,
    string? CodigoTransacao,
    string? Motivo,
    DateTime CriadoEmUtc,
    DateTime? ProcessadoEmUtc
);

public sealed class ListarTransacoesAdminQueryHandler : IRequestHandler<ListarTransacoesAdminQuery, PaginatedList<TransacaoAdminDto>>
{
    private readonly IAppDbContext _db;

    public ListarTransacoesAdminQueryHandler(IAppDbContext db) => _db = db;

    public async Task<PaginatedList<TransacaoAdminDto>> Handle(ListarTransacoesAdminQuery request, CancellationToken ct)
    {
        var busca = request.Busca?.ToLower();

        var pagamentosQuery = _db.Pagamentos
            .AsNoTracking()
            .Include(p => p.Pedido).ThenInclude(pedido => pedido.Cliente)
            .AsQueryable();

        if (request.Status.HasValue) pagamentosQuery = pagamentosQuery.Where(p => p.Status == request.Status.Value);
        if (!string.IsNullOrWhiteSpace(busca))
            pagamentosQuery = pagamentosQuery.Where(p =>
                p.Pedido.Cliente.NomeCompleto.ToLower().Contains(busca) ||
                (p.CodigoTransacao != null && p.CodigoTransacao.ToLower().Contains(busca)));

        var pagamentos = await pagamentosQuery.Select(p => new TransacaoAdminDto(
            p.Id,
            "Pagamento",
            p.Id,
            p.PedidoId,
            p.Pedido.Cliente.NomeCompleto,
            p.Valor,
            p.Status.ToString(),
            p.CodigoTransacao,
            p.MotivoRecusa,
            p.CriadoEmUtc,
            p.ProcessadoEmUtc
        )).ToListAsync(ct);

        var transacoes = new List<TransacaoAdminDto>(pagamentos);

        if (!request.Status.HasValue || request.Status.Value == StatusPagamento.Reembolsado)
        {
            var reembolsosQuery = _db.Reembolsos
                .AsNoTracking()
                .Include(r => r.Pagamento).ThenInclude(p => p.Pedido).ThenInclude(pedido => pedido.Cliente)
                .AsQueryable();

            if (!string.IsNullOrWhiteSpace(busca))
                reembolsosQuery = reembolsosQuery.Where(r => r.Pagamento.Pedido.Cliente.NomeCompleto.ToLower().Contains(busca));

            var reembolsos = await reembolsosQuery.Select(r => new TransacaoAdminDto(
                r.Id,
                "Reembolso",
                r.PagamentoId,
                r.Pagamento.PedidoId,
                r.Pagamento.Pedido.Cliente.NomeCompleto,
                r.Valor,
                "Concluido",
                r.Pagamento.CodigoTransacao,
                r.Motivo,
                r.CriadoEmUtc,
                r.ProcessadoEmUtc
            )).ToListAsync(ct);

            transacoes.AddRange(reembolsos);
        }

        transacoes = transacoes.OrderByDescending(t => t.CriadoEmUtc).ToList();
        var total = transacoes.Count;
        var itens = transacoes
            .Skip((request.Pagina - 1) * request.Tamanho)
            .Take(request.Tamanho)
            .ToList();

        return PaginatedList<TransacaoAdminDto>.Create(itens, total, request.Pagina, request.Tamanho);
    }
}
