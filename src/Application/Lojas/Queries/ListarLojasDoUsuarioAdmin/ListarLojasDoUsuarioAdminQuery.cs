namespace GastronomiaMarketplace.Application.Lojas.Queries.ListarLojasDoUsuarioAdmin;

using MediatR;
using Microsoft.EntityFrameworkCore;
using GastronomiaMarketplace.Application.Common.Interfaces;
using GastronomiaMarketplace.Application.Common.Models;

public sealed record ListarLojasDoUsuarioAdminQuery(Guid UsuarioId) : IRequest<Result<IReadOnlyList<LojaDoUsuarioAdminDto>>>;

public sealed record LojaDoUsuarioAdminDto(
    Guid Id,
    string Nome,
    string Categoria,
    string EnderecoComercial,
    string Cep,
    bool Ativo,
    bool Aprovado,
    int TotalProdutos,
    DateTime CriadoEmUtc
);

public sealed class ListarLojasDoUsuarioAdminQueryHandler : IRequestHandler<ListarLojasDoUsuarioAdminQuery, Result<IReadOnlyList<LojaDoUsuarioAdminDto>>>
{
    private readonly IAppDbContext _db;

    public ListarLojasDoUsuarioAdminQueryHandler(IAppDbContext db) => _db = db;

    public async Task<Result<IReadOnlyList<LojaDoUsuarioAdminDto>>> Handle(ListarLojasDoUsuarioAdminQuery request, CancellationToken ct)
    {
        var usuarioExiste = await _db.Usuarios
            .AsNoTracking()
            .AnyAsync(u => u.Id == request.UsuarioId, ct);
        if (!usuarioExiste) return Result<IReadOnlyList<LojaDoUsuarioAdminDto>>.Failure("Usuário não encontrado.");

        var lojas = await _db.Lojas
            .AsNoTracking()
            .Include(l => l.CategoriaLoja)
            .Where(l => l.Vendedor.UsuarioId == request.UsuarioId)
            .OrderByDescending(l => l.CriadoEmUtc)
            .ToListAsync(ct);

        var lojaIds = lojas.Select(l => l.Id).ToList();
        var produtosPorLoja = await _db.Produtos
            .AsNoTracking()
            .Where(p => lojaIds.Contains(p.LojaId))
            .GroupBy(p => p.LojaId)
            .Select(g => new { LojaId = g.Key, Total = g.Count() })
            .ToDictionaryAsync(g => g.LojaId, g => g.Total, ct);

        var items = lojas
            .Select(l => new LojaDoUsuarioAdminDto(
                l.Id,
                l.Nome,
                l.CategoriaLoja.Nome,
                l.EnderecoComercial,
                l.Cep,
                l.Ativo,
                l.Aprovado,
                produtosPorLoja.TryGetValue(l.Id, out var totalProdutos) ? totalProdutos : 0,
                l.CriadoEmUtc
            ))
            .ToList();

        return Result<IReadOnlyList<LojaDoUsuarioAdminDto>>.Success(items);
    }
}
