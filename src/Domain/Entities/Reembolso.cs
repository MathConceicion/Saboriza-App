namespace GastronomiaMarketplace.Domain.Entities;

using GastronomiaMarketplace.Domain.Common;
using GastronomiaMarketplace.Domain.Exceptions;

public sealed class Reembolso : BaseEntity
{
    public Guid PagamentoId { get; private set; }
    public Pagamento Pagamento { get; private set; } = null!;
    public decimal Valor { get; private set; }
    public string Motivo { get; private set; } = null!;
    public DateTime ProcessadoEmUtc { get; private set; }

    private Reembolso() { }

    public Reembolso(Guid pagamentoId, decimal valor, string motivo)
    {
        if (pagamentoId == Guid.Empty) throw new RegraDeNegocioException("Pagamento obrigatório para reembolso.");
        if (valor <= 0) throw new RegraDeNegocioException("Valor do reembolso deve ser positivo.");
        if (string.IsNullOrWhiteSpace(motivo)) throw new RegraDeNegocioException("Informe o motivo do reembolso.");
        PagamentoId = pagamentoId;
        Valor = decimal.Round(valor, 2, MidpointRounding.AwayFromZero);
        Motivo = motivo.Trim();
        ProcessadoEmUtc = DateTime.UtcNow;
        CriadoEmUtc = ProcessadoEmUtc;
    }
}
