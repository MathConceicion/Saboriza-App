namespace GastronomiaMarketplace.Application.Pedidos.Commands.GerenciarEntrega;

using MediatR;
using Microsoft.EntityFrameworkCore;
using GastronomiaMarketplace.Application.Common.Interfaces;
using GastronomiaMarketplace.Application.Common.Models;
using GastronomiaMarketplace.Domain.Entities;
using GastronomiaMarketplace.Domain.Enums;

public sealed class ConfirmarEntregaCommandHandler : IRequestHandler<ConfirmarEntregaCommand, Result<Guid>>
{
    private readonly IAppDbContext _db;
    private readonly IClock _clock;

    public ConfirmarEntregaCommandHandler(IAppDbContext db, IClock clock)
    {
        _db = db;
        _clock = clock;
    }

    public async Task<Result<Guid>> Handle(ConfirmarEntregaCommand request, CancellationToken ct)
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
        if (pedido.Status != StatusPedido.EmEntrega)
            return Result<Guid>.Failure($"Pedido não está em entrega. Status atual: {pedido.Status}.");

        var agora = _clock.UtcNow;
        pedido.ConfirmarEntrega(request.Codigo, agora);
        var itemAgenda = await _db.ItensAgenda.FirstOrDefaultAsync(a => a.PedidoId == pedido.Id, ct);
        if (itemAgenda is not null && itemAgenda.Status == StatusPedido.ProntoParaRetirada)
            itemAgenda.Finalizar(agora);
        _db.Notificacoes.Add(new Notificacao(
            "Pedido entregue",
            "Seu pedido foi entregue. Bom apetite!",
            TipoNotificacao.PedidoAtualizado,
            pedido.ClienteId,
            $"/pedido/{pedido.Id}",
            "Pedido",
            pedido.Id.ToString()));
        await _db.SaveChangesAsync(ct);
        return Result<Guid>.Success(pedido.Id);
    }
}
