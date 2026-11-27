namespace GastronomiaMarketplace.Application.Financeiro.Commands.RegistrarReembolso;

using MediatR;
using Microsoft.EntityFrameworkCore;
using GastronomiaMarketplace.Application.Common.Interfaces;
using GastronomiaMarketplace.Application.Common.Models;
using GastronomiaMarketplace.Domain.Entities;

public sealed record RegistrarReembolsoCommand(Guid PagamentoId, Guid AtorUsuarioId, string Motivo) : IRequest<Result>;

public sealed class RegistrarReembolsoCommandHandler : IRequestHandler<RegistrarReembolsoCommand, Result>
{
    private readonly IAppDbContext _db;

    public RegistrarReembolsoCommandHandler(IAppDbContext db) => _db = db;

    public async Task<Result> Handle(RegistrarReembolsoCommand request, CancellationToken ct)
    {
        var pagamento = await _db.Pagamentos.FirstOrDefaultAsync(p => p.Id == request.PagamentoId, ct);
        if (pagamento is null) return Result.Failure("Pagamento não encontrado.");

        Reembolso reembolso;
        try
        {
            reembolso = new Reembolso(pagamento.Id, pagamento.Valor, request.Motivo);
            pagamento.MarcarReembolsado(reembolso.ProcessadoEmUtc);
        }
        catch (Domain.Exceptions.RegraDeNegocioException ex)
        {
            return Result.Failure(ex.Message);
        }

        _db.Reembolsos.Add(reembolso);
        await _db.SaveChangesAsync(ct);
        return Result.Success();
    }
}
