namespace GastronomiaMarketplace.Application.Vendedores.Queries.ObterHorarioSemanal;

using MediatR;
using Microsoft.EntityFrameworkCore;
using GastronomiaMarketplace.Application.Common.Interfaces;
using GastronomiaMarketplace.Application.Common.Models;
using GastronomiaMarketplace.Domain.ValueObjects;

public sealed record ObterHorarioSemanalQuery(
    Guid LojaId,
    Guid AtorUsuarioId,
    Guid? AtorVendorId,
    bool IsAdmin) : IRequest<Result<HorarioSemanalDto>>;

public sealed record HorarioSemanalDto(string? Json, IReadOnlyList<HorarioDiaSemanal> Dias);

public sealed class ObterHorarioSemanalQueryHandler : IRequestHandler<ObterHorarioSemanalQuery, Result<HorarioSemanalDto>>
{
    private readonly IAppDbContext _db;

    public ObterHorarioSemanalQueryHandler(IAppDbContext db) => _db = db;

    public async Task<Result<HorarioSemanalDto>> Handle(ObterHorarioSemanalQuery request, CancellationToken ct)
    {
        var loja = await _db.Lojas
            .AsNoTracking()
            .Where(l => l.Id == request.LojaId)
            .Select(l => new { l.VendedorId, l.HorarioFuncionamentoJson })
            .FirstOrDefaultAsync(ct);
        if (loja is null) return Result<HorarioSemanalDto>.Failure("Loja não encontrada.");
        if (!request.IsAdmin && (request.AtorVendorId is null || loja.VendedorId != request.AtorVendorId.Value))
            return Result<HorarioSemanalDto>.Failure("Vendedor não autorizado a consultar os horários desta loja.");
        var semana = HorarioSemanal.FromJson(loja.HorarioFuncionamentoJson);
        return Result<HorarioSemanalDto>.Success(new HorarioSemanalDto(
            semana?.ToJson(),
            semana?.Dias ?? []));
    }
}
