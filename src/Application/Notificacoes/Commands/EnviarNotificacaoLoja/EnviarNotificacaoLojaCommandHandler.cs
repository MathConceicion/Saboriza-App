namespace GastronomiaMarketplace.Application.Notificacoes.Commands.EnviarNotificacaoLoja;

using MediatR;
using Microsoft.EntityFrameworkCore;
using GastronomiaMarketplace.Application.Common.Interfaces;
using GastronomiaMarketplace.Application.Common.Models;
using GastronomiaMarketplace.Domain.Entities;
using GastronomiaMarketplace.Domain.Enums;

public sealed class EnviarNotificacaoLojaCommandHandler : IRequestHandler<EnviarNotificacaoLojaCommand, Result<Guid>>
{
    private readonly IAppDbContext _db;

    public EnviarNotificacaoLojaCommandHandler(IAppDbContext db) => _db = db;

    public async Task<Result<Guid>> Handle(EnviarNotificacaoLojaCommand request, CancellationToken ct)
    {
        var loja = await _db.Lojas
            .Include(l => l.Vendedor)
            .FirstOrDefaultAsync(l => l.Id == request.LojaId, ct);
        if (loja is null) return Result<Guid>.Failure("Loja não encontrada.");

        var usuarioId = loja.Vendedor.UsuarioId;
        var url = string.IsNullOrWhiteSpace(request.Url) ? $"/loja/{loja.Id}" : request.Url;

        _db.Notificacoes.Add(new Notificacao(
            request.Titulo.Trim(),
            request.Mensagem.Trim(),
            TipoNotificacao.Sistema,
            usuarioId,
            url,
            "Loja",
            loja.Id.ToString()
        ));

        await _db.SaveChangesAsync(ct);
        return Result<Guid>.Success(usuarioId);
    }
}
