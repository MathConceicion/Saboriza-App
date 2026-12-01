namespace GastronomiaMarketplace.Domain.Entities;

using GastronomiaMarketplace.Domain.Common;
using GastronomiaMarketplace.Domain.Enums;
using GastronomiaMarketplace.Domain.Exceptions;

public sealed class Solicitacao : BaseEntity
{
    public Guid UsuarioId { get; private set; }
    public Usuario Usuario { get; private set; } = null!;
    public TipoSolicitacao Tipo { get; private set; }
    public StatusSolicitacao Status { get; private set; }
    public string Titulo { get; private set; } = null!;
    public string Descricao { get; private set; } = null!;
    public string? DadosAlteradosJson { get; private set; }
    public Guid? AtorDecisaoId { get; private set; }
    public string? MotivoRecusa { get; private set; }
    public DateTime? DecididaEmUtc { get; private set; }

    private Solicitacao() { }

    public Solicitacao(Guid usuarioId, TipoSolicitacao tipo, string titulo, string descricao, string? dadosAlteradosJson = null)
    {
        if (usuarioId == Guid.Empty) throw new RegraDeNegocioException("Usuário obrigatório.");
        if (!Enum.IsDefined(tipo)) throw new RegraDeNegocioException("Tipo de solicitação inválido.");
        var tituloLimpo = titulo?.Trim() ?? string.Empty;
        var descricaoLimpa = descricao?.Trim() ?? string.Empty;
        if (tituloLimpo.Length is < 3 or > 200) throw new RegraDeNegocioException("Título deve ter entre 3 e 200 caracteres.");
        if (descricaoLimpa.Length is < 5 or > 4000) throw new RegraDeNegocioException("Descrição deve ter entre 5 e 4000 caracteres.");
        UsuarioId = usuarioId;
        Tipo = tipo;
        Titulo = tituloLimpo;
        Descricao = descricaoLimpa;
        DadosAlteradosJson = string.IsNullOrWhiteSpace(dadosAlteradosJson) ? null : dadosAlteradosJson;
        Status = StatusSolicitacao.Pendente;
    }

    public void Aprovar(Guid atorDecisaoId, DateTime decididaEmUtc)
    {
        if (Status != StatusSolicitacao.Pendente)
            throw new RegraDeNegocioException($"Solicitação não está pendente. Status atual: {Status}.");
        Status = StatusSolicitacao.Aprovada;
        AtorDecisaoId = atorDecisaoId;
        DecididaEmUtc = decididaEmUtc;
        AtualizadoEmUtc = decididaEmUtc;
    }

    public void Recusar(Guid atorDecisaoId, string motivo, DateTime decididaEmUtc)
    {
        if (Status != StatusSolicitacao.Pendente)
            throw new RegraDeNegocioException($"Solicitação não está pendente. Status atual: {Status}.");
        if (string.IsNullOrWhiteSpace(motivo)) throw new RegraDeNegocioException("Informe o motivo da recusa.");
        Status = StatusSolicitacao.Recusada;
        AtorDecisaoId = atorDecisaoId;
        MotivoRecusa = motivo.Trim();
        DecididaEmUtc = decididaEmUtc;
        AtualizadoEmUtc = decididaEmUtc;
    }
}
