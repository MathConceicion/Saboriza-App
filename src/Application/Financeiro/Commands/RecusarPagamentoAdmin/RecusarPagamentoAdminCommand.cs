namespace GastronomiaMarketplace.Application.Financeiro.Commands.RecusarPagamentoAdmin;

using MediatR;
using Microsoft.EntityFrameworkCore;
using GastronomiaMarketplace.Application.Common.Interfaces;
using GastronomiaMarketplace.Application.Common.Models;
using GastronomiaMarketplace.Domain.Entities;
using GastronomiaMarketplace.Domain.Enums;

public sealed record RecusarPagamentoAdminCommand(Guid PagamentoId, Guid AtorUsuarioId, string Motivo) : IRequest<Result>;

public sealed class RecusarPagamentoAdminCommandHandler : IRequestHandler<RecusarPagamentoAdminCommand, Result>
{
    private readonly IAppDbContext _db;

    public RecusarPagamentoAdminCommandHandler(IAppDbContext db) => _db = db;

    public async Task<Result> Handle(RecusarPagamentoAdminCommand request, CancellationToken ct)
    {
        var pagamento = await _db.Pagamentos
            .Include(p => p.Pedido)
            .FirstOrDefaultAsync(p => p.Id == request.PagamentoId, ct);
        if (pagamento is null) return Result.Failure("Pagamento não encontrado.");

        try
        {
            pagamento.Recusar(request.Motivo, DateTime.UtcNow);
        }
        catch (Domain.Exceptions.RegraDeNegocioException ex)
        {
            return Result.Failure(ex.Message);
        }

        var referenciaPedido = pagamento.PedidoId.ToString("N")[..8].ToUpperInvariant();

        var notificacao = new Notificacao(
            "Pagamento recusado",
            $"O pagamento do pedido #{referenciaPedido} foi recusado. Motivo: {pagamento.MotivoRecusa}",
            TipoNotificacao.Sistema,
            pagamento.Pedido.ClienteId,
            "/meus-pedidos",
            "Pagamento",
            pagamento.Id.ToString()
        );
        _db.Notificacoes.Add(notificacao);

        await _db.SaveChangesAsync(ct);
        return Result.Success();
    }
}
