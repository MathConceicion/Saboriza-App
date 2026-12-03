namespace GastronomiaMarketplace.Application.Agenda.Commands.AvancarStatusAgenda;

using MediatR;
using Microsoft.EntityFrameworkCore;
using GastronomiaMarketplace.Application.Common.Interfaces;
using GastronomiaMarketplace.Application.Common.Models;
using GastronomiaMarketplace.Application.Pedidos.Notificacoes;
using GastronomiaMarketplace.Domain.Enums;
using GastronomiaMarketplace.Domain.Exceptions;

public sealed class AvancarStatusAgendaCommandHandler : IRequestHandler<AvancarStatusAgendaCommand, Result>
{
    private readonly IAppDbContext _db;
    private readonly IClock _clock;

    public AvancarStatusAgendaCommandHandler(IAppDbContext db, IClock clock)
    {
        _db = db;
        _clock = clock;
    }

    public async Task<Result> Handle(AvancarStatusAgendaCommand request, CancellationToken ct)
    {
        var item = await _db.ItensAgenda
            .Include(a => a.Pedido)
            .FirstOrDefaultAsync(a => a.Id == request.AgendaId, ct);
        if (item is null) return Result.Failure("Item da agenda não encontrado.");
        if (!request.IsAdmin && item.VendedorId != request.VendedorId)
            return Result.Failure("Vendedor não autorizado para esta agenda.");
        var agora = _clock.UtcNow;
        try
        {
            if (request.NovoStatus == StatusPedido.ProntoParaRetirada)
            {
                if (item.Pedido.Status is StatusPedido.Entregue or StatusPedido.Finalizado or StatusPedido.Cancelado)
                    return Result.Failure($"Pedido já está {item.Pedido.Status}. Não é possível marcar como pronto.");
                if (item.Pedido.Status != StatusPedido.EmPreparo)
                    return Result.Failure($"Pedido não está em preparo. Status atual: {item.Pedido.Status}.");
                item.AvancarParaProntoRetirada(agora);
                item.Pedido.MarcarProntoParaRetirada();
                NotificacaoPedidoHelper.Adicionar(_db, item.Pedido, "Pedido pronto", "Seu pedido está pronto para retirada.");
            }
            else if (request.NovoStatus == StatusPedido.EmEntrega)
            {
                if (item.Pedido.Modalidade != ModalidadeEntrega.Entrega)
                    return Result.Failure("Pedido não é de entrega.");
                if (item.Pedido.Status != StatusPedido.ProntoParaRetirada)
                    return Result.Failure($"Pedido não está pronto para entrega. Status atual: {item.Pedido.Status}.");
                item.Pedido.SaiuParaEntrega(agora);
                NotificacaoPedidoHelper.Adicionar(_db, item.Pedido, "Pedido saiu para entrega", "Seu pedido está a caminho. Acompanhe o progresso no app.");
            }
            else if (request.NovoStatus == StatusPedido.Finalizado)
            {
                if (item.Status == StatusPedido.Finalizado)
                    return Result.Failure("Item da agenda já está finalizado.");
                if (item.Status != StatusPedido.ProntoParaRetirada)
                    return Result.Failure($"Agenda só finaliza a partir de ProntoParaRetirada. Status atual: {item.Status}.");
                if (item.Pedido.Modalidade == ModalidadeEntrega.Entrega && item.Pedido.Status is not (StatusPedido.Entregue or StatusPedido.Finalizado))
                    return Result.Failure("Pedidos de entrega devem ser concluídos com a confirmação de entrega.");
                if (item.Pedido.Status is StatusPedido.Entregue or StatusPedido.Finalizado)
                {
                    item.Finalizar(agora);
                }
                else
                {
                    if (item.Pedido.Status != StatusPedido.ProntoParaRetirada)
                        return Result.Failure($"Pedido não está pronto para finalizar. Status atual: {item.Pedido.Status}.");
                    item.Finalizar(agora);
                    item.Pedido.Finalizar();
                    NotificacaoPedidoHelper.Adicionar(_db, item.Pedido, "Pedido finalizado", "Seu pedido foi finalizado.");
                }
            }
            else
            {
                return Result.Failure("Transição de agenda inválida.");
            }
            await _db.SaveChangesAsync(ct);
            return Result.Success();
        }
        catch (RegraDeNegocioException ex)
        {
            return Result.Failure(ex.Message);
        }
    }
}
