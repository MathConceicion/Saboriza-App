namespace GastronomiaMarketplace.Application.Pedidos.Notificacoes;

using GastronomiaMarketplace.Application.Common.Interfaces;
using GastronomiaMarketplace.Domain.Entities;

public static class NotificacaoPedidoHelper
{
    public static void Adicionar(IAppDbContext db, Pedido pedido, string titulo, string mensagem)
    {
        db.Notificacoes.Add(new Notificacao(
            titulo,
            mensagem,
            TipoNotificacao.PedidoAtualizado,
            pedido.ClienteId,
            $"/pedido/{pedido.Id}",
            "Pedido",
            pedido.Id.ToString()));
    }
}
