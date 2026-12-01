namespace GastronomiaMarketplace.Application.Solicitacoes.Commands.AprovarSolicitacao;

using MediatR;
using Microsoft.EntityFrameworkCore;
using GastronomiaMarketplace.Application.Common.Interfaces;
using GastronomiaMarketplace.Application.Common.Models;
using GastronomiaMarketplace.Domain.Entities;
using GastronomiaMarketplace.Domain.Enums;

public sealed record AprovarSolicitacaoCommand(Guid SolicitacaoId, Guid AtorUsuarioId) : IRequest<Result>;

public sealed class AprovarSolicitacaoCommandHandler : IRequestHandler<AprovarSolicitacaoCommand, Result>
{
    private readonly IAppDbContext _db;

    public AprovarSolicitacaoCommandHandler(IAppDbContext db) => _db = db;

    public async Task<Result> Handle(AprovarSolicitacaoCommand request, CancellationToken ct)
    {
        var solicitacao = await _db.Solicitacoes
            .Include(s => s.Usuario)
            .FirstOrDefaultAsync(s => s.Id == request.SolicitacaoId, ct);
        if (solicitacao is null) return Result.Failure("Solicitação não encontrada.");
        if (solicitacao.Status != StatusSolicitacao.Pendente)
            return Result.Failure("Solicitação já foi decidida.");

        var agora = DateTime.UtcNow;

        if (solicitacao.Tipo == TipoSolicitacao.ExclusaoConta)
        {
            var usuario = solicitacao.Usuario;
            if (usuario is null) return Result.Failure("Usuário da solicitação não encontrado.");
            if (usuario.IsAnonimizado) return Result.Failure("A conta já foi anonimizada.");

            var temPedidoAtivo = await _db.Pedidos.AnyAsync(p =>
                p.ClienteId == usuario.Id &&
                (p.Status == StatusPedido.Pendente || p.Status == StatusPedido.EmPreparo || p.Status == StatusPedido.ProntoParaRetirada), ct);
            if (temPedidoAtivo)
                return Result.Failure("Não é possível excluir a conta enquanto houver pedidos em andamento.");

            var hash = Convert.ToHexString(System.Security.Cryptography.SHA256.HashData(System.Text.Encoding.UTF8.GetBytes(usuario.Id.ToString())))[..8].ToLower();
            usuario.Anonimizar(hash);

            var pedidos = await _db.Pedidos.Where(p => p.ClienteId == usuario.Id).ToListAsync(ct);
            foreach (var pedido in pedidos) pedido.AnonimizarSnapshotCliente(hash);

            var consentimentos = await _db.ConsentimentosLgpd.Where(c => c.UsuarioId == usuario.Id).ToListAsync(ct);
            foreach (var consentimento in consentimentos) consentimento.Revogar("Conta excluída por solicitação aprovada");

            _db.AuditLogs.Add(new AuditLog(
                usuarioId: request.AtorUsuarioId,
                acao: "EXCLUSAO_CONTA_APROVADA",
                entidade: "Usuario",
                entidadeId: usuario.Id.ToString(),
                detalhes: $"Conta anonimizada por aprovação da solicitação {solicitacao.Id} (hash={hash})"
            ));
        }

        solicitacao.Aprovar(request.AtorUsuarioId, agora);

        _db.Notificacoes.Add(new Notificacao(
            "Solicitação aprovada",
            $"Sua solicitação \"{solicitacao.Titulo}\" foi aprovada.",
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
