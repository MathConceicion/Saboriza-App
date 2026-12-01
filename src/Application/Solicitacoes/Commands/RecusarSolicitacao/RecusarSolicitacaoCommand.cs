namespace GastronomiaMarketplace.Application.Solicitacoes.Commands.RecusarSolicitacao;

using MediatR;
using Microsoft.EntityFrameworkCore;
using GastronomiaMarketplace.Application.Common.Interfaces;
using GastronomiaMarketplace.Application.Common.Models;
using GastronomiaMarketplace.Domain.Entities;

public sealed record RecusarSolicitacaoCommand(Guid SolicitacaoId, Guid AtorUsuarioId, string Motivo) : IRequest<Result>;

public sealed class RecusarSolicitacaoCommandHandler : IRequestHandler<RecusarSolicitacaoCommand, Result>
{
    private readonly IAppDbContext _db;

    public RecusarSolicitacaoCommandHandler(IAppDbContext db) => _db = db;

    public async Task<Result> Handle(RecusarSolicitacaoCommand request, CancellationToken ct)
    {
        var solicitacao = await _db.Solicitacoes
            .FirstOrDefaultAsync(s => s.Id == request.SolicitacaoId, ct);
        if (solicitacao is null) return Result.Failure("Solicitação não encontrada.");

        try
        {
            solicitacao.Recusar(request.AtorUsuarioId, request.Motivo, DateTime.UtcNow);
        }
        catch (Domain.Exceptions.RegraDeNegocioException ex)
        {
            return Result.Failure(ex.Message);
        }

        _db.Notificacoes.Add(new Notificacao(
            "Solicitação recusada",
            $"Sua solicitação \"{solicitacao.Titulo}\" foi recusada. Motivo: {solicitacao.MotivoRecusa}",
            TipoNotificacao.Solicitacao,
            solicitacao.UsuarioId,
            "/solicitacoes",
            "Solicitacao",
            solicitacao.Id.ToString()
        ));

        await _db.SaveChangesAsync(ct);
        return Result.Success();
    }
}
