namespace GastronomiaMarketplace.Application.Notificacoes.Commands.EnviarComunicadoGeral;

using MediatR;
using Microsoft.EntityFrameworkCore;
using GastronomiaMarketplace.Application.Common.Interfaces;
using GastronomiaMarketplace.Application.Common.Models;
using GastronomiaMarketplace.Domain.Entities;
using GastronomiaMarketplace.Domain.Enums;

public sealed class EnviarComunicadoGeralCommandHandler : IRequestHandler<EnviarComunicadoGeralCommand, Result<int>>
{
    private readonly IAppDbContext _db;

    public EnviarComunicadoGeralCommandHandler(IAppDbContext db) => _db = db;

    public async Task<Result<int>> Handle(EnviarComunicadoGeralCommand request, CancellationToken ct)
    {
        var usuarios = await _db.Usuarios
            .AsNoTracking()
            .Where(u => !u.IsDeleted && !u.IsBloqueado)
            .Select(u => u.Id)
            .ToListAsync(ct);

        var comunicadoId = Guid.NewGuid().ToString();
        var url = string.IsNullOrWhiteSpace(request.Url) ? "/" : request.Url;
        var titulo = request.Titulo.Trim();
        var mensagem = request.Mensagem.Trim();

        foreach (var usuarioId in usuarios)
        {
            _db.Notificacoes.Add(new Notificacao(
                titulo,
                mensagem,
                TipoNotificacao.Sistema,
                usuarioId,
                url,
                "Comunicado",
                comunicadoId
            ));
        }

        await _db.SaveChangesAsync(ct);
        return Result<int>.Success(usuarios.Count);
    }
}
