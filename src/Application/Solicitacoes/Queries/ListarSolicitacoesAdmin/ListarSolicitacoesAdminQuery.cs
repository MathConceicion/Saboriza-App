namespace GastronomiaMarketplace.Application.Solicitacoes.Queries.ListarSolicitacoesAdmin;

using MediatR;
using Microsoft.EntityFrameworkCore;
using GastronomiaMarketplace.Application.Common.Interfaces;
using GastronomiaMarketplace.Application.Common.Models;
using GastronomiaMarketplace.Domain.Enums;

public sealed record ListarSolicitacoesAdminQuery(
    StatusSolicitacao? Status,
    TipoSolicitacao? Tipo,
    string? Busca,
    int Pagina = 1,
    int Tamanho = 20
) : IRequest<PaginatedList<SolicitacaoAdminDto>>;

public sealed record SolicitacaoAdminDto(
    Guid Id,
    Guid UsuarioId,
    string UsuarioNome,
    string UsuarioEmail,
    string Tipo,
    string Status,
    string Titulo,
    string Descricao,
    string? DadosAlteradosJson,
    Guid? AtorDecisaoId,
    string? MotivoRecusa,
    DateTime CriadoEmUtc,
    DateTime? DecididaEmUtc
);

public sealed class ListarSolicitacoesAdminQueryHandler : IRequestHandler<ListarSolicitacoesAdminQuery, PaginatedList<SolicitacaoAdminDto>>
{
    private readonly IAppDbContext _db;

    public ListarSolicitacoesAdminQueryHandler(IAppDbContext db) => _db = db;

    public async Task<PaginatedList<SolicitacaoAdminDto>> Handle(ListarSolicitacoesAdminQuery request, CancellationToken ct)
    {
        var query = _db.Solicitacoes
            .AsNoTracking()
            .Include(s => s.Usuario)
            .AsQueryable();

        if (request.Status.HasValue) query = query.Where(s => s.Status == request.Status.Value);
        if (request.Tipo.HasValue) query = query.Where(s => s.Tipo == request.Tipo.Value);
        if (!string.IsNullOrWhiteSpace(request.Busca))
        {
            var busca = request.Busca.ToLower();
            query = query.Where(s =>
                s.Titulo.ToLower().Contains(busca) ||
                s.Usuario.NomeCompleto.ToLower().Contains(busca) ||
                s.Usuario.Email.ToLower().Contains(busca));
        }

        var total = await query.CountAsync(ct);
        var itens = await query
            .OrderBy(s => s.Status == StatusSolicitacao.Pendente ? 0 : 1)
            .ThenByDescending(s => s.CriadoEmUtc)
            .Skip((request.Pagina - 1) * request.Tamanho)
            .Take(request.Tamanho)
            .Select(s => new SolicitacaoAdminDto(
                s.Id,
                s.UsuarioId,
                s.Usuario.NomeCompleto,
                s.Usuario.Email,
                s.Tipo.ToString(),
                s.Status.ToString(),
                s.Titulo,
                s.Descricao,
                s.DadosAlteradosJson,
                s.AtorDecisaoId,
                s.MotivoRecusa,
                s.CriadoEmUtc,
                s.DecididaEmUtc
            ))
            .ToListAsync(ct);

        return PaginatedList<SolicitacaoAdminDto>.Create(itens, total, request.Pagina, request.Tamanho);
    }
}
