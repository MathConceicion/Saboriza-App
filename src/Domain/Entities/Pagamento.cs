namespace GastronomiaMarketplace.Domain.Entities;

using GastronomiaMarketplace.Domain.Common;
using GastronomiaMarketplace.Domain.Enums;
using GastronomiaMarketplace.Domain.Exceptions;

public sealed class Pagamento : BaseEntity
{
    public Guid PedidoId { get; private set; }
    public Pedido Pedido { get; private set; } = null!;
    public decimal Valor { get; private set; }
    public string Meio { get; private set; } = null!;
    public string? CodigoTransacao { get; private set; }
    public StatusPagamento Status { get; private set; }
    public DateTime? ProcessadoEmUtc { get; private set; }
    public string? MotivoRecusa { get; private set; }

    private Pagamento() { }

    public Pagamento(Guid pedidoId, decimal valor, string meio = "PIX_FICTICIO")
    {
        if (pedidoId == Guid.Empty) throw new RegraDeNegocioException("Pedido obrigatório para pagamento.");
        if (valor < 0) throw new RegraDeNegocioException("Valor do pagamento não pode ser negativo.");
        PedidoId = pedidoId;
        Valor = decimal.Round(valor, 2, MidpointRounding.AwayFromZero);
        Meio = meio;
        Status = StatusPagamento.Pendente;
    }

    public void Confirmar(string codigoTransacao, DateTime processadoEmUtc)
    {
        if (Status != StatusPagamento.Pendente)
            throw new RegraDeNegocioException($"Pagamento não está pendente. Status atual: {Status}.");
        Status = StatusPagamento.Recebido;
        CodigoTransacao = codigoTransacao;
        ProcessadoEmUtc = processadoEmUtc;
        AtualizadoEmUtc = processadoEmUtc;
    }

    public void Recusar(string motivo, DateTime processadoEmUtc)
    {
        if (Status != StatusPagamento.Pendente)
            throw new RegraDeNegocioException($"Pagamento não está pendente. Status atual: {Status}.");
        if (string.IsNullOrWhiteSpace(motivo)) throw new RegraDeNegocioException("Informe o motivo da recusa.");
        Status = StatusPagamento.Recusado;
        MotivoRecusa = motivo.Trim();
        ProcessadoEmUtc = processadoEmUtc;
        AtualizadoEmUtc = processadoEmUtc;
    }

    public void MarcarReembolsado(DateTime processadoEmUtc)
    {
        if (Status != StatusPagamento.Recebido)
            throw new RegraDeNegocioException($"Apenas pagamentos recebidos podem ser reembolsados. Status atual: {Status}.");
        Status = StatusPagamento.Reembolsado;
        AtualizadoEmUtc = processadoEmUtc;
    }
}
