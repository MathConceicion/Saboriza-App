namespace GastronomiaMarketplace.Application.Pedidos.Commands.CancelarPedido;

using MediatR;
using Microsoft.EntityFrameworkCore;
using GastronomiaMarketplace.Application.Common.Exceptions;
using GastronomiaMarketplace.Application.Common.Interfaces;
using GastronomiaMarketplace.Application.Common.Models;
using GastronomiaMarketplace.Application.Pedidos.Notificacoes;
using GastronomiaMarketplace.Domain.Enums;
using GastronomiaMarketplace.Domain.Exceptions;

public sealed record CancelarPedidoCommand(
    Guid PedidoId,
    Guid AtorUsuarioId,
    Guid? AtorVendorId,
    bool IsAdmin,
    string? Motivo
) : IRequest<Result>;

public sealed class CancelarPedidoCommandHandler : IRequestHandler<CancelarPedidoCommand, Result>
{
    private readonly IAppDbContext _db;

    public CancelarPedidoCommandHandler(IAppDbContext db) => _db = db;

    public async Task<Result> Handle(CancelarPedidoCommand request, CancellationToken ct)
    {
        var pedido = await _db.Pedidos
            .Include(p => p.Itens)
            .Include(p => p.Loja)
            .FirstOrDefaultAsync(p => p.Id == request.PedidoId, ct);
        if (pedido is null) return Result.Failure("Pedido não encontrado.");

        var éCliente = pedido.ClienteId == request.AtorUsuarioId;
        var éVendedorDaLoja = request.AtorVendorId.HasValue && pedido.Loja.VendedorId == request.AtorVendorId.Value;
        if (!request.IsAdmin && !éCliente && !éVendedorDaLoja)
            return Result.Failure("Você não tem permissão para cancelar este pedido.");

        var statusAnterior = pedido.Status;
        try
        {
            pedido.Cancelar(request.Motivo);
        }
        catch (RegraDeNegocioException ex)
        {
            return Result.Failure(ex.Message);
        }
        NotificacaoPedidoHelper.Adicionar(_db, pedido, "Pedido cancelado", "Seu pedido foi cancelado.");

        if (statusAnterior is StatusPedido.EmPreparo or StatusPedido.ProntoParaRetirada)
        {
            var produtoIds = pedido.Itens.Select(i => i.ProdutoId).ToList();
            var produtos = await _db.Produtos.Where(p => produtoIds.Contains(p.Id)).ToListAsync(ct);
            foreach (var item in pedido.Itens)
            {
                var produto = produtos.FirstOrDefault(p => p.Id == item.ProdutoId);
                if (produto is not null) produto.EstornarEstoque(item.Quantidade);
            }

            var itemAgenda = await _db.ItensAgenda.FirstOrDefaultAsync(a => a.PedidoId == pedido.Id, ct);
            itemAgenda?.Cancelar();
        }

        try
        {
            await _db.SaveChangesAsync(ct);
        }
        catch (DbUpdateConcurrencyException)
        {
            throw new ConflitoException("Conflito ao cancelar o pedido. Recarregue e tente novamente.");
        }

        return Result.Success();
    }
}
