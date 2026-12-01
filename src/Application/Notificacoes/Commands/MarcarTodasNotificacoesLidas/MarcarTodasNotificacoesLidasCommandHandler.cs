namespace GastronomiaMarketplace.Application.Notificacoes.Commands.MarcarTodasNotificacoesLidas;

using MediatR;
using Microsoft.EntityFrameworkCore;
using GastronomiaMarketplace.Application.Common.Interfaces;
using GastronomiaMarketplace.Application.Common.Models;

public sealed class MarcarTodasNotificacoesLidasCommandHandler : IRequestHandler<MarcarTodasNotificacoesLidasCommand, Result<int>>
{
    private readonly IAppDbContext _db;

    public MarcarTodasNotificacoesLidasCommandHandler(IAppDbContext db) => _db = db;

    public async Task<Result<int>> Handle(MarcarTodasNotificacoesLidasCommand request, CancellationToken ct)
    {
        var notificacoes = await _db.Notificacoes
            .Where(n => n.UsuarioId == request.UsuarioId && !n.Lida)
            .ToListAsync(ct);

        foreach (var notificacao in notificacoes)
            notificacao.MarcarComoLida();

        await _db.SaveChangesAsync(ct);
        return Result<int>.Success(notificacoes.Count);
    }
}
