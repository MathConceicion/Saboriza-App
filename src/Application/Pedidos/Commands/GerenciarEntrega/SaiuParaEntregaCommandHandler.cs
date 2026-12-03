namespace GastronomiaMarketplace.Application.Pedidos.Commands.GerenciarEntrega;

using MediatR;
using Microsoft.EntityFrameworkCore;
using GastronomiaMarketplace.Application.Common.Interfaces;
using GastronomiaMarketplace.Application.Common.Models;
using GastronomiaMarketplace.Domain.Entities;
using GastronomiaMarketplace.Domain.Enums;

public sealed class SaiuParaEntregaCommandHandler : IRequestHandler<SaiuParaEntregaCommand, Result<Guid>>
{
    private readonly IAppDbContext _db;
    private readonly IClock _clock;

    public SaiuParaEntregaCommandHandler(IAppDbContext db, IClock clock)
    {
        _db = db;
        _clock = clock;
    }

    public async Task<Result<Guid>> Handle(SaiuParaEntregaCommand request, CancellationToken ct)
    {
        var pedido = await _db.Pedidos
            .Include(p => p.Loja)
            .FirstOrDefaultAsync(p => p.Id == request.PedidoId, ct);
        if (pedido is null) return Result<Guid>.Failure("Pedido não encontrado.");
        if (!request.IsAdmin)
        {
            if (request.AtorVendorId is null) return Result<Guid>.Failure("Usuário não possui vínculo de vendedor.");
            if (pedido.Loja.VendedorId != request.AtorVendorId.Value)
                return Result<Guid>.Failure("Vendedor não autorizado a gerenciar pedidos de outra loja.");
        }
        if (pedido.Modalidade != ModalidadeEntrega.Entrega)
            return Result<Guid>.Failure("Pedido não é de entrega.");
        if (pedido.Status != StatusPedido.ProntoParaRetirada)
            return Result<Guid>.Failure($"Pedido não está pronto para entrega. Status atual: {pedido.Status}.");

        pedido.SaiuParaEntrega(_clock.UtcNow);
        _db.Notificacoes.Add(new Notificacao(
            "Pedido saiu para entrega",
            "Seu pedido está a caminho. Acompanhe o progresso no app.",
            TipoNotificacao.PedidoAtualizado,
            pedido.ClienteId,
            $"/pedido/{pedido.Id}",
            "Pedido",
            pedido.Id.ToString()));
        await _db.SaveChangesAsync(ct);
        return Result<Guid>.Success(pedido.Id);
    }
}
