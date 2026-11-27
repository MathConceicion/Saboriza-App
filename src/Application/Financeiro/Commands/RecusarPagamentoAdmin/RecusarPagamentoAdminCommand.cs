namespace GastronomiaMarketplace.Application.Financeiro.Commands.RecusarPagamentoAdmin;

using MediatR;
using Microsoft.EntityFrameworkCore;
using GastronomiaMarketplace.Application.Common.Interfaces;
using GastronomiaMarketplace.Application.Common.Models;

public sealed record RecusarPagamentoAdminCommand(Guid PagamentoId, Guid AtorUsuarioId, string Motivo) : IRequest<Result>;

public sealed class RecusarPagamentoAdminCommandHandler : IRequestHandler<RecusarPagamentoAdminCommand, Result>
{
    private readonly IAppDbContext _db;

    public RecusarPagamentoAdminCommandHandler(IAppDbContext db) => _db = db;

    public async Task<Result> Handle(RecusarPagamentoAdminCommand request, CancellationToken ct)
    {
        var pagamento = await _db.Pagamentos.FirstOrDefaultAsync(p => p.Id == request.PagamentoId, ct);
        if (pagamento is null) return Result.Failure("Pagamento não encontrado.");

        try
        {
            pagamento.Recusar(request.Motivo, DateTime.UtcNow);
        }
        catch (Domain.Exceptions.RegraDeNegocioException ex)
        {
            return Result.Failure(ex.Message);
        }

        await _db.SaveChangesAsync(ct);
        return Result.Success();
    }
}
