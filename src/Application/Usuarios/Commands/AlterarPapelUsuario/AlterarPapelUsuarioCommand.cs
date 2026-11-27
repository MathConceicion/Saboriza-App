namespace GastronomiaMarketplace.Application.Usuarios.Commands.AlterarPapelUsuario;

using MediatR;
using Microsoft.EntityFrameworkCore;
using GastronomiaMarketplace.Application.Common.Interfaces;
using GastronomiaMarketplace.Application.Common.Models;
using GastronomiaMarketplace.Domain.Entities;
using GastronomiaMarketplace.Domain.Enums;

public sealed record AlterarPapelUsuarioCommand(
    Guid UsuarioId,
    PapelUsuario NovoPapel,
    Guid AtorUsuarioId
) : IRequest<Result>;

public sealed class AlterarPapelUsuarioCommandHandler : IRequestHandler<AlterarPapelUsuarioCommand, Result>
{
    private readonly IAppDbContext _db;

    public AlterarPapelUsuarioCommandHandler(IAppDbContext db) => _db = db;

    public async Task<Result> Handle(AlterarPapelUsuarioCommand request, CancellationToken ct)
    {
        if (request.UsuarioId == request.AtorUsuarioId)
            return Result.Failure("Não é possível alterar seu próprio papel.");

        var usuario = await _db.Usuarios.FirstOrDefaultAsync(u => u.Id == request.UsuarioId, ct);
        if (usuario is null) return Result.Failure("Usuário não encontrado.");

        try
        {
            usuario.AlterarPapel(request.NovoPapel);
        }
        catch (Domain.Exceptions.RegraDeNegocioException ex)
        {
            return Result.Failure(ex.Message);
        }

        _db.Notificacoes.Add(new Notificacao(
            "Permissão alterada",
            $"Seu papel na plataforma foi alterado para {request.NovoPapel}.",
            TipoNotificacao.Sistema,
            usuario.Id,
            "/conta"
        ));

        await _db.SaveChangesAsync(ct);
        return Result.Success();
    }
}
