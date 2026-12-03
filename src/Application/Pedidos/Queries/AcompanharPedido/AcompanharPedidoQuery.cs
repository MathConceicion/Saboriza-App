namespace GastronomiaMarketplace.Application.Pedidos.Queries.AcompanharPedido;

using MediatR;
using Microsoft.EntityFrameworkCore;
using GastronomiaMarketplace.Application.Common.Interfaces;
using GastronomiaMarketplace.Application.Common.Models;
using GastronomiaMarketplace.Domain.Enums;
using GastronomiaMarketplace.Domain.Services;

public sealed record AcompanharPedidoQuery(
    Guid PedidoId,
    Guid SolicitanteId,
    Guid? AtorVendorId,
    bool IsAdmin) : IRequest<Result<AcompanhamentoDto>>;

public sealed record AcompanhamentoPassoDto(string Titulo, DateTime? DataUtc, bool Concluido);

public sealed record EntregadorSimuladoDto(string Nome, string Veiculo, string Placa, decimal Nota, string? CodigoEntrega);

public sealed record AcompanhamentoDto(
    Guid PedidoId,
    Guid ClienteId,
    string Status,
    string Modalidade,
    string LojaNome,
    string? LojaEndereco,
    decimal ValorBruto,
    decimal TaxaEntrega,
    decimal ValorTotal,
    int EtaMinutos,
    double DistanciaKm,
    double Progresso,
    IReadOnlyList<AcompanhamentoPassoDto> Passos,
    EntregadorSimuladoDto? Entregador);

public sealed class AcompanharPedidoQueryHandler : IRequestHandler<AcompanharPedidoQuery, Result<AcompanhamentoDto>>
{
    private readonly IAppDbContext _db;
    private readonly IClock _clock;

    public AcompanharPedidoQueryHandler(IAppDbContext db, IClock clock)
    {
        _db = db;
        _clock = clock;
    }

    public async Task<Result<AcompanhamentoDto>> Handle(AcompanharPedidoQuery request, CancellationToken ct)
    {
        var pedido = await _db.Pedidos
            .AsNoTracking()
            .Include(p => p.Loja)
            .FirstOrDefaultAsync(p => p.Id == request.PedidoId, ct);
        if (pedido is null) return Result<AcompanhamentoDto>.Failure("Pedido não encontrado.");

        var autorizado = pedido.ClienteId == request.SolicitanteId
            || request.IsAdmin
            || (request.AtorVendorId.HasValue && pedido.Loja.VendedorId == request.AtorVendorId.Value);
        if (!autorizado) return Result<AcompanhamentoDto>.Failure("Você não tem acesso a este pedido.");

        var agenda = await _db.ItensAgenda
            .AsNoTracking()
            .FirstOrDefaultAsync(a => a.PedidoId == pedido.Id, ct);

        var entregador = pedido.Modalidade == ModalidadeEntrega.Entrega
            ? EntregadorFicticioService.Gerar(pedido.Id)
            : null;
        var ehCliente = pedido.ClienteId == request.SolicitanteId;
        var passos = MontarPassos(pedido, agenda?.ProntoEmUtc);
        var progresso = CalcularProgresso(pedido);

        return Result<AcompanhamentoDto>.Success(new AcompanhamentoDto(
            pedido.Id,
            pedido.ClienteId,
            pedido.Status.ToString(),
            pedido.Modalidade.ToString(),
            pedido.Loja.Nome,
            pedido.Loja.EnderecoComercial,
            pedido.ValorBruto.Valor,
            pedido.TaxaEntrega.Valor,
            pedido.ValorTotal.Valor,
            pedido.EtaMinutos,
            pedido.DistanciaKm,
            progresso,
            passos,
            entregador is null
                ? null
                : new EntregadorSimuladoDto(entregador.Nome, entregador.Veiculo, entregador.Placa, entregador.Nota, ehCliente ? entregador.CodigoEntrega : null)));
    }

    private static IReadOnlyList<AcompanhamentoPassoDto> MontarPassos(Domain.Entities.Pedido pedido, DateTime? prontoEmUtc)
    {
        var concluido = pedido.Status is StatusPedido.Cancelado;
        var passos = new List<AcompanhamentoPassoDto>
        {
            new("Pedido confirmado", pedido.CriadoEmUtc, true),
            new("Em preparo", pedido.AprovadoEmUtc, pedido.AprovadoEmUtc is not null || concluido),
            new("Pronto para retirada", prontoEmUtc, prontoEmUtc is not null || concluido),
        };
        if (pedido.Modalidade == ModalidadeEntrega.Entrega)
        {
            passos.Add(new("Saiu para entrega", pedido.SaiuParaEntregaEmUtc, pedido.SaiuParaEntregaEmUtc is not null));
            passos.Add(new("Entregue", pedido.EntregueEmUtc, pedido.Status == StatusPedido.Entregue));
        }
        else
        {
            passos.Add(new("Finalizado", pedido.Status == StatusPedido.Finalizado ? pedido.AtualizadoEmUtc : null, pedido.Status == StatusPedido.Finalizado));
        }
        return passos;
    }

    private double CalcularProgresso(Domain.Entities.Pedido pedido)
    {
        if (pedido.Status == StatusPedido.Entregue) return 1;
        if (pedido.Status != StatusPedido.EmEntrega || pedido.SaiuParaEntregaEmUtc is null) return 0;
        var minutos = Math.Max(0, (_clock.UtcNow - pedido.SaiuParaEntregaEmUtc.Value).TotalMinutes);
        var prazo = Math.Max(1, pedido.EtaMinutos);
        return Math.Min(0.95, minutos / prazo);
    }
}
