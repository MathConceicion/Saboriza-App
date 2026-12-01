namespace GastronomiaMarketplace.Application.Solicitacoes.Commands.CriarSolicitacao;

using MediatR;
using Microsoft.EntityFrameworkCore;
using GastronomiaMarketplace.Application.Common.Interfaces;
using GastronomiaMarketplace.Application.Common.Models;
using GastronomiaMarketplace.Domain.Entities;
using GastronomiaMarketplace.Domain.Enums;
using GastronomiaMarketplace.Domain.Exceptions;

public sealed record CriarSolicitacaoCommand(
    Guid UsuarioId,
    TipoSolicitacao Tipo,
    string Titulo,
    string Descricao,
    string? DadosAlteradosJson
) : IRequest<Result<Guid>>;

public sealed class CriarSolicitacaoCommandHandler : IRequestHandler<CriarSolicitacaoCommand, Result<Guid>>
{
    private readonly IAppDbContext _db;

    public CriarSolicitacaoCommandHandler(IAppDbContext db) => _db = db;

    public async Task<Result<Guid>> Handle(CriarSolicitacaoCommand request, CancellationToken ct)
    {
        var usuario = await _db.Usuarios
            .AsNoTracking()
            .FirstOrDefaultAsync(u => u.Id == request.UsuarioId, ct);
        if (usuario is null) return Result<Guid>.Failure("Usuário não encontrado.");

        Solicitacao solicitacao;
        try
        {
            solicitacao = new Solicitacao(request.UsuarioId, request.Tipo, request.Titulo, request.Descricao, request.DadosAlteradosJson);
        }
        catch (RegraDeNegocioException ex)
        {
            return Result<Guid>.Failure(ex.Message);
        }

        _db.Solicitacoes.Add(solicitacao);

        var administradores = await _db.Usuarios
            .AsNoTracking()
            .Where(u => u.Papel == PapelUsuario.Admin && !u.IsDeleted && !u.IsBloqueado)
            .Select(u => u.Id)
            .ToListAsync(ct);
        foreach (var adminId in administradores)
        {
            _db.Notificacoes.Add(new Notificacao(
                "Nova solicitação recebida",
                $"{usuario.NomeCompleto} enviou a solicitação: {solicitacao.Titulo}.",
                TipoNotificacao.Solicitacao,
                adminId,
                "/admin/solicitacoes",
                "Solicitacao",
                solicitacao.Id.ToString()
            ));
        }

        await _db.SaveChangesAsync(ct);
        return Result<Guid>.Success(solicitacao.Id);
    }
}
