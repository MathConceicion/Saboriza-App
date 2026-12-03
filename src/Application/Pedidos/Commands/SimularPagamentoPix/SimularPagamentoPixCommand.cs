namespace GastronomiaMarketplace.Application.Pedidos.Commands.SimularPagamentoPix;

using MediatR;
using Microsoft.EntityFrameworkCore;
using GastronomiaMarketplace.Application.Common.Interfaces;
using GastronomiaMarketplace.Application.Common.Models;
using GastronomiaMarketplace.Domain.Entities;

public sealed record SimularPagamentoPixCommand(Guid PedidoId, Guid ClienteId) : IRequest<Result<PixSimuladoDto>>;

public sealed record PixSimuladoDto(
    string PixCopiaECola,
    string QrCodeBase64,
    decimal ValorBruto,
    decimal ValorTotal,
    decimal TaxaComissao,
    decimal ValorLiquido,
    string Status
);

public sealed class SimularPagamentoPixCommandHandler : IRequestHandler<SimularPagamentoPixCommand, Result<PixSimuladoDto>>
{
    private readonly IAppDbContext _db;

    public SimularPagamentoPixCommandHandler(IAppDbContext db) => _db = db;

    public async Task<Result<PixSimuladoDto>> Handle(SimularPagamentoPixCommand request, CancellationToken ct)
    {
        var pedido = await _db.Pedidos
            .Include(p => p.Loja)
            .FirstOrDefaultAsync(p => p.Id == request.PedidoId, ct);
        if (pedido is null) return Result<PixSimuladoDto>.Failure("Pedido não encontrado.");
        if (pedido.ClienteId != request.ClienteId) return Result<PixSimuladoDto>.Failure("Pedido não pertence ao cliente.");
        if (pedido.PixSimuladoEmUtc is not null) return Result<PixSimuladoDto>.Failure("PIX já simulado.");

        var configuracao = await _db.ConfiguracoesGlobais.AsNoTracking().FirstOrDefaultAsync(ct);
        if (configuracao is null) return Result<PixSimuladoDto>.Failure("Configuração de comissão não encontrada.");

        var taxa = pedido.Loja.TaxaComissaoPercentual ?? configuracao.TaxaComissaoPadraoPercentual;
        var pixPayload = GerarBrCodeFicticio(pedido.Id, pedido.ValorTotal.Valor);

        pedido.RegistrarPagamentoPix(taxa, pixPayload);

        var pagamento = await _db.Pagamentos.FirstOrDefaultAsync(p => p.PedidoId == pedido.Id, ct);
        if (pagamento is null)
        {
            pagamento = new Pagamento(pedido.Id, pedido.ValorTotal.Valor);
            _db.Pagamentos.Add(pagamento);
        }
        pagamento.Confirmar(pixPayload, pedido.PixSimuladoEmUtc!.Value);

        await _db.SaveChangesAsync(ct);

        return Result<PixSimuladoDto>.Success(new PixSimuladoDto(
            pixPayload,
            Convert.ToBase64String(System.Text.Encoding.UTF8.GetBytes(pixPayload)),
            pedido.ValorBruto.Valor,
            pedido.ValorTotal.Valor,
            pedido.TaxaComissaoValor!.Valor,
            pedido.ValorLiquidoVendedor!.Valor,
            "PAGO_FICTICIO"
        ));
    }

    private static string GerarBrCodeFicticio(Guid pedidoId, decimal valor)
    {
        var valorStr = valor.ToString("F2", System.Globalization.CultureInfo.InvariantCulture);
        var refId = pedidoId.ToString("N")[..12].ToUpper();
        return $"00020126580014BR.GOV.BCB.PIX0136{refId}52040000530398654{valorStr}5802BR5913GASTRONOMIA6009SAO PAULO6207{refId}6304ABCD";
    }
}
