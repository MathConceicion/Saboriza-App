namespace GastronomiaMarketplace.Application.Pedidos.Queries.ListarEntregasDaLoja;

using MediatR;
using Microsoft.EntityFrameworkCore;
using GastronomiaMarketplace.Application.Common.Interfaces;
using GastronomiaMarketplace.Domain.Enums;
using GastronomiaMarketplace.Domain.Services;

public sealed record ListarEntregasDaLojaQuery(Guid LojaId, Guid VendedorId, bool IsAdmin)
    : IRequest<IReadOnlyList<EntregaDaLojaDto>>;

public sealed record EntregaDaLojaDto(
    Guid PedidoId,
    string ClienteNome,
    string Status,
    decimal ValorTotal,
    int EtaMinutos,
    string EntregadorNome,
    DateTime CriadoEmUtc);

public sealed class ListarEntregasDaLojaQueryHandler : IRequestHandler<ListarEntregasDaLojaQuery, IReadOnlyList<EntregaDaLojaDto>>
{
    private readonly IAppDbContext _db;

    public ListarEntregasDaLojaQueryHandler(IAppDbContext db) => _db = db;

    public async Task<IReadOnlyList<EntregaDaLojaDto>> Handle(ListarEntregasDaLojaQuery request, CancellationToken ct)
    {
        if (request.LojaId == Guid.Empty) return [];
        var hoje = DateTime.UtcNow.Date;
        var status = new[] { StatusPedido.ProntoParaRetirada, StatusPedido.EmEntrega, StatusPedido.Entregue };
        var pedidos = await _db.Pedidos
            .AsNoTracking()
            .Include(p => p.Loja)
            .Where(p => p.LojaId == request.LojaId
                && p.Modalidade == ModalidadeEntrega.Entrega
                && status.Contains(p.Status)
                && p.CriadoEmUtc >= hoje
                && (request.IsAdmin || p.Loja.VendedorId == request.VendedorId))
            .OrderByDescending(p => p.CriadoEmUtc)
            .ToListAsync(ct);

        return pedidos.Select(p =>
        {
            var entregador = EntregadorFicticioService.Gerar(p.Id);
            return new EntregaDaLojaDto(
                p.Id,
                p.ClienteNomeSnapshot ?? "Cliente",
                p.Status.ToString(),
                p.ValorTotal.Valor,
                p.EtaMinutos,
                entregador.Nome,
                p.CriadoEmUtc);
        }).ToList();
    }
}
