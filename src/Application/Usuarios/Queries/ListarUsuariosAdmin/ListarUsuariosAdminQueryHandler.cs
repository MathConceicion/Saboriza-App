namespace GastronomiaMarketplace.Application.Usuarios.Queries.ListarUsuariosAdmin;

using MediatR;
using Microsoft.EntityFrameworkCore;
using GastronomiaMarketplace.Application.Common.Interfaces;
using GastronomiaMarketplace.Application.Common.Models;
using GastronomiaMarketplace.Domain.Enums;

public sealed class ListarUsuariosAdminQueryHandler : IRequestHandler<ListarUsuariosAdminQuery, PaginatedList<UsuarioAdminDto>>
{
    private readonly IAppDbContext _db;

    public ListarUsuariosAdminQueryHandler(IAppDbContext db) => _db = db;

    public async Task<PaginatedList<UsuarioAdminDto>> Handle(ListarUsuariosAdminQuery request, CancellationToken ct)
    {
        var query = _db.Usuarios
            .AsNoTracking()
            .Include(u => u.Vendedor)
            .Where(u => !u.IsAnonimizado && !u.IsDeleted);

        if (!string.IsNullOrWhiteSpace(request.Busca))
        {
            var busca = request.Busca.ToLower();
            query = query.Where(u => u.NomeCompleto.ToLower().Contains(busca) || u.Email.ToLower().Contains(busca));
        }

        if (!string.IsNullOrWhiteSpace(request.Papel))
        {
            var papelParse = int.TryParse(request.Papel, out var papelVal);
            if (papelParse) query = query.Where(u => u.Papel == (PapelUsuario)papelVal);
        }

        if (request.Bloqueado.HasValue)
        {
            query = request.Bloqueado.Value
                ? query.Where(u => u.IsBloqueado)
                : query.Where(u => !u.IsBloqueado);
        }

        query = query.OrderByDescending(u => u.CriadoEmUtc);

        var total = await query.CountAsync(ct);
        var usuarios = await query
            .Skip((request.Pagina - 1) * request.Tamanho)
            .Take(request.Tamanho)
            .ToListAsync(ct);

        var vendedorIds = usuarios
            .Where(u => u.Vendedor is not null)
            .Select(u => u.Vendedor!.Id)
            .ToList();

        var lojasPorVendedor = await _db.Lojas
            .AsNoTracking()
            .Where(l => vendedorIds.Contains(l.VendedorId))
            .GroupBy(l => l.VendedorId)
            .Select(g => new { VendedorId = g.Key, Total = g.Count() })
            .ToDictionaryAsync(g => g.VendedorId, g => g.Total, ct);

        var items = usuarios
            .Select(u => new UsuarioAdminDto(
                u.Id,
                u.NomeCompleto,
                u.Email,
                u.Cpf,
                u.Papel.ToString(),
                u.IsBloqueado,
                u.BloqueadoEmUtc,
                u.MotivoBloqueio,
                u.CriadoEmUtc,
                u.Vendedor is not null && lojasPorVendedor.TryGetValue(u.Vendedor.Id, out var totalLojas) ? totalLojas : 0
            ))
            .ToList();

        return PaginatedList<UsuarioAdminDto>.Create(items, total, request.Pagina, request.Tamanho);
    }
}
