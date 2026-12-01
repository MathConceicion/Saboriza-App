namespace GastronomiaMarketplace.Application.Vendedores.Commands.DefinirHorarioSemanal;

using MediatR;
using Microsoft.EntityFrameworkCore;
using GastronomiaMarketplace.Application.Common.Interfaces;
using GastronomiaMarketplace.Application.Common.Models;
using GastronomiaMarketplace.Domain.Exceptions;

public sealed class DefinirHorarioSemanalCommandHandler : IRequestHandler<DefinirHorarioSemanalCommand, Result<Guid>>
{
    private readonly IAppDbContext _db;

    public DefinirHorarioSemanalCommandHandler(IAppDbContext db) => _db = db;

    public async Task<Result<Guid>> Handle(DefinirHorarioSemanalCommand request, CancellationToken ct)
    {
        var loja = await _db.Lojas.FirstOrDefaultAsync(l => l.Id == request.LojaId, ct);
        if (loja is null) return Result<Guid>.Failure("Loja não encontrada.");
        if (!request.IsAdmin && (request.AtorVendorId is null || loja.VendedorId != request.AtorVendorId.Value))
            return Result<Guid>.Failure("Vendedor não autorizado a alterar os horários desta loja.");
        try
        {
            loja.DefinirHorarioSemanal(request.HorariosJson);
        }
        catch (RegraDeNegocioException ex)
        {
            return Result<Guid>.Failure(ex.Message);
        }
        await _db.SaveChangesAsync(ct);
        return Result<Guid>.Success(loja.Id);
    }
}
