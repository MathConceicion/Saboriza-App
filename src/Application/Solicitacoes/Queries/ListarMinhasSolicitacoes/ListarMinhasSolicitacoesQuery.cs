namespace GastronomiaMarketplace.Application.Solicitacoes.Queries.ListarMinhasSolicitacoes;

using MediatR;
using Microsoft.EntityFrameworkCore;
using GastronomiaMarketplace.Application.Common.Interfaces;
using GastronomiaMarketplace.Application.Common.Models;
using GastronomiaMarketplace.Domain.Enums;

public sealed record ListarMinhasSolicitacoesQuery(
    Guid UsuarioId,
    StatusSolicitacao? Status = null,
    int Pagina = 1,
    int Tamanho = 20
) : IRequest<PaginatedList<MinhaSolicitacaoDto>>;

public sealed record MinhaSolicitacaoDto(
    Guid Id,
    string Tipo,
    string Status,
    string Titulo,
    string Descricao,
    string? MotivoRecusa,
    DateTime CriadoEmUtc,
    DateTime? DecididaEmUtc
);

public sealed class ListarMinhasSolicitacoesQueryHandler : IRequestHandler<ListarMinhasSolicitacoesQuery, PaginatedList<MinhaSolicitacaoDto>>
{
    private readonly IAppDbContext _db;

    public ListarMinhasSolicitacoesQueryHandler(IAppDbContext db) => _db = db;

    public async Task<PaginatedList<MinhaSolicitacaoDto>> Handle(ListarMinhasSolicitacoesQuery request, CancellationToken ct)
    {
        var query = _db.Solicitacoes
            .AsNoTracking()
            .Where(s => s.UsuarioId == request.UsuarioId);

        if (request.Status.HasValue) query = query.Where(s => s.Status == request.Status.Value);

        var total = await query.CountAsync(ct);
        var itens = await query
            .OrderByDescending(s => s.CriadoEmUtc)
            .Skip((request.Pagina - 1) * request.Tamanho)
            .Take(request.Tamanho)
            .Select(s => new MinhaSolicitacaoDto(
                s.Id,
                s.Tipo.ToString(),
                s.Status.ToString(),
                s.Titulo,
                s.Descricao,
                s.MotivoRecusa,
                s.CriadoEmUtc,
                s.DecididaEmUtc
            ))
            .ToListAsync(ct);

        return PaginatedList<MinhaSolicitacaoDto>.Create(itens, total, request.Pagina, request.Tamanho);
    }
}
