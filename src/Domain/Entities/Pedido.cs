namespace GastronomiaMarketplace.Domain.Entities;

using GastronomiaMarketplace.Domain.Common;
using GastronomiaMarketplace.Domain.Enums;
using GastronomiaMarketplace.Domain.Events;
using GastronomiaMarketplace.Domain.Exceptions;
using GastronomiaMarketplace.Domain.Services;
using GastronomiaMarketplace.Domain.ValueObjects;

public sealed class Pedido : AggregateRoot
{
    public Guid ClienteId { get; private set; }
    public Usuario Cliente { get; private set; } = null!;
    public Guid LojaId { get; private set; }
    public Loja Loja { get; private set; } = null!;
    public StatusPedido Status { get; private set; }
    public ModalidadeEntrega Modalidade { get; private set; } = ModalidadeEntrega.Retirada;
    public Dinheiro TaxaEntrega { get; private set; } = Dinheiro.Zero("BRL");
    public int EtaMinutos { get; private set; }
    public double DistanciaKm { get; private set; }
    public Dinheiro ValorBruto { get; private set; } = Dinheiro.Zero("BRL");
    public Dinheiro ValorTotal => new(ValorBruto.Valor + TaxaEntrega.Valor, "BRL");
    public decimal? TaxaComissaoPercentual { get; private set; }
    public Dinheiro? TaxaComissaoValor { get; private set; }
    public Dinheiro? ValorLiquidoVendedor { get; private set; }
    public string? PixPayload { get; private set; }
    public DateTime? PixSimuladoEmUtc { get; private set; }
    public DateTime? AprovadoEmUtc { get; private set; }
    public DateTime? SaiuParaEntregaEmUtc { get; private set; }
    public DateTime? EntregueEmUtc { get; private set; }
    public string? MotivoCancelamento { get; private set; }
    public string? ClienteNomeSnapshot { get; private set; }

    private readonly List<ItemPedido> _itens = [];
    public IReadOnlyCollection<ItemPedido> Itens => _itens.AsReadOnly();

    private Pedido() { }

    private Pedido(
        Guid clienteId,
        Guid lojaId,
        List<ItemPedido> itens,
        string? clienteNomeSnapshot,
        ModalidadeEntrega modalidade,
        Dinheiro taxaEntrega,
        int etaMinutos,
        double distanciaKm)
    {
        ClienteId = clienteId;
        LojaId = lojaId;
        Status = StatusPedido.Pendente;
        _itens = itens;
        ClienteNomeSnapshot = clienteNomeSnapshot;
        Modalidade = modalidade;
        TaxaEntrega = taxaEntrega;
        EtaMinutos = etaMinutos;
        DistanciaKm = distanciaKm;
        RecalcularTotais();
        AddDomainEvent(new PedidoCriadoEvent(Id, LojaId, ClienteId));
    }

    public static Pedido Criar(
        Guid clienteId,
        Guid lojaId,
        List<ItemPedido> itens,
        string? clienteNomeSnapshot = null,
        ModalidadeEntrega modalidade = ModalidadeEntrega.Retirada,
        Dinheiro? taxaEntrega = null,
        int etaMinutos = 0,
        double distanciaKm = 0)
    {
        if (itens.Count == 0) throw new RegraDeNegocioException("Pedido deve conter ao menos um item.");
        if (itens.Any(i => !i.ProdutoAtivo)) throw new RegraDeNegocioException("Produto inativo não pode ser pedido.");
        if (modalidade == ModalidadeEntrega.Entrega && taxaEntrega is null)
            throw new RegraDeNegocioException("Taxa de entrega é obrigatória para pedidos com entrega.");
        return new Pedido(
            clienteId,
            lojaId,
            itens,
            clienteNomeSnapshot,
            modalidade,
            taxaEntrega ?? Dinheiro.Zero("BRL"),
            Math.Max(0, etaMinutos),
            Math.Max(0, distanciaKm));
    }

    public void Aprovar(Guid atorVendorId, DateTime aprovadoEmUtc)
    {
        if (Status != StatusPedido.Pendente)
            throw new RegraDeNegocioException($"Transição inválida: {Status} -> EmPreparo.");
        Status = StatusPedido.EmPreparo;
        AprovadoEmUtc = aprovadoEmUtc;
        AtualizadoEmUtc = aprovadoEmUtc;
        AddDomainEvent(new PedidoAprovadoEvent(Id, LojaId, aprovadoEmUtc));
    }

    public void Recusar(string? motivo, DateTime recusadoEmUtc)
    {
        if (Status != StatusPedido.Pendente)
            throw new RegraDeNegocioException($"Pedido só pode ser recusado enquanto Pendente. Status atual: {Status}.");
        Status = StatusPedido.Cancelado;
        MotivoCancelamento = motivo;
        AtualizadoEmUtc = recusadoEmUtc;
    }

    public void MarcarProntoParaRetirada()
    {
        if (Status != StatusPedido.EmPreparo)
            throw new RegraDeNegocioException($"Transição inválida: {Status} -> ProntoParaRetirada.");
        Status = StatusPedido.ProntoParaRetirada;
        AtualizadoEmUtc = DateTime.UtcNow;
    }

    public void Finalizar()
    {
        if (Status != StatusPedido.ProntoParaRetirada)
            throw new RegraDeNegocioException($"Transição inválida: {Status} -> Finalizado.");
        Status = StatusPedido.Finalizado;
        AtualizadoEmUtc = DateTime.UtcNow;
    }

    public void SaiuParaEntrega(DateTime saiuEmUtc)
    {
        if (Modalidade != ModalidadeEntrega.Entrega)
            throw new RegraDeNegocioException("Pedido não é de entrega.");
        if (Status != StatusPedido.ProntoParaRetirada)
            throw new RegraDeNegocioException($"Transição inválida: {Status} -> EmEntrega.");
        Status = StatusPedido.EmEntrega;
        SaiuParaEntregaEmUtc = saiuEmUtc;
        AtualizadoEmUtc = saiuEmUtc;
    }

    public void ConfirmarEntrega(string? codigo, DateTime entregueEmUtc)
    {
        if (Modalidade != ModalidadeEntrega.Entrega)
            throw new RegraDeNegocioException("Pedido não é de entrega.");
        if (Status != StatusPedido.EmEntrega)
            throw new RegraDeNegocioException($"Transição inválida: {Status} -> Entregue.");
        var esperado = EntregadorFicticioService.Gerar(Id).CodigoEntrega;
        if (!string.Equals(codigo?.Trim(), esperado, StringComparison.Ordinal))
            throw new RegraDeNegocioException("Código de entrega inválido.");
        Status = StatusPedido.Entregue;
        EntregueEmUtc = entregueEmUtc;
        AtualizadoEmUtc = entregueEmUtc;
    }

    public void Cancelar(string? motivo = null)
    {
        if (Status == StatusPedido.Finalizado || Status == StatusPedido.Cancelado)
            throw new RegraDeNegocioException($"Pedido não pode ser cancelado a partir de {Status}.");
        Status = StatusPedido.Cancelado;
        MotivoCancelamento = motivo;
        AtualizadoEmUtc = DateTime.UtcNow;
    }

    public void RegistrarPagamentoPix(decimal taxaPercentual, string pixPayload)
    {
        if (Status != StatusPedido.EmPreparo && Status != StatusPedido.Pendente)
            throw new RegraDeNegocioException("PIX só pode ser simulado para pedido Pendente ou Em Preparo.");
        if (TaxaComissaoValor is not null)
            throw new RegraDeNegocioException("Comissão já calculada.");
        var bruto = ValorBruto.Valor;
        var comissaoValor = decimal.Round(bruto * (taxaPercentual / 100m), 2, MidpointRounding.AwayFromZero);
        var liquido = bruto - comissaoValor;
        TaxaComissaoPercentual = taxaPercentual;
        TaxaComissaoValor = new Dinheiro(comissaoValor, "BRL");
        ValorLiquidoVendedor = new Dinheiro(liquido, "BRL");
        PixPayload = pixPayload;
        PixSimuladoEmUtc = DateTime.UtcNow;
        if (TaxaComissaoValor.Valor + ValorLiquidoVendedor.Valor != ValorBruto.Valor)
            throw new InvalidOperationException("Invariante financeiro violado: bruto != comissao + liquido");
    }

    public void AnonimizarSnapshotCliente(string hash)
    {
        ClienteNomeSnapshot = $"Anonimo {hash}";
    }

    private void RecalcularTotais()
    {
        ValorBruto = new Dinheiro(_itens.Sum(i => i.Subtotal.Valor), "BRL");
    }
}
