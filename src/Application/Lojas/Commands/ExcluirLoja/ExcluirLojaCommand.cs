namespace GastronomiaMarketplace.Application.Lojas.Commands.ExcluirLoja;

using MediatR;
using Microsoft.EntityFrameworkCore;
using GastronomiaMarketplace.Application.Common.Interfaces;
using GastronomiaMarketplace.Application.Common.Models;
using GastronomiaMarketplace.Domain.Enums;

public sealed record ExcluirLojaCommand(
    Guid LojaId,
    Guid AtorUsuarioId
) : IRequest<Result>;

public sealed class ExcluirLojaCommandHandler : IRequestHandler<ExcluirLojaCommand, Result>
{
    private readonly IAppDbContext _db;

    public ExcluirLojaCommandHandler(IAppDbContext db) => _db = db;

    public async Task<Result> Handle(ExcluirLojaCommand request, CancellationToken ct)
    {
        var loja = await _db.Lojas
            .FirstOrDefaultAsync(l => l.Id == request.LojaId, ct);
        if (loja is null) return Result.Failure("Loja não encontrada.");

        var temPedidosEmAndamento = await _db.Pedidos
            .AnyAsync(p => p.LojaId == loja.Id
                && (p.Status == StatusPedido.Pendente
                    || p.Status == StatusPedido.EmPreparo
                    || p.Status == StatusPedido.ProntoParaRetirada), ct);
        if (temPedidosEmAndamento)
            return Result.Failure("Não é possível excluir uma loja com pedidos em andamento.");

        var produtos = await _db.Produtos
            .Where(p => p.LojaId == loja.Id)
            .ToListAsync(ct);
        foreach (var produto in produtos)
            produto.MarcarComoDeletado();

        loja.Desativar();
        loja.MarcarComoDeletado();

        await _db.SaveChangesAsync(ct);
        return Result.Success();
    }
}
