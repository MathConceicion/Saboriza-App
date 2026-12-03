namespace GastronomiaMarketplace.Application.Pedidos.Queries.ListarEntregasEmAndamento;

using MediatR;
using Microsoft.EntityFrameworkCore;
using GastronomiaMarketplace.Application.Common.Interfaces;
using GastronomiaMarketplace.Domain.Enums;
using GastronomiaMarketplace.Domain.Services;

public sealed record ListarEntregasEmAndamentoQuery : IRequest<IReadOnlyList<EntregaEmAndamentoDto>>;

public sealed record EntregaEmAndamentoDto(
    Guid PedidoId,
    Guid LojaId,
    string LojaNome,
    string ClienteNome,
    string Status,
    decimal ValorTotal,
    int EtaMinutos,
    string EntregadorNome,
    string CodigoEntrega,
    DateTime CriadoEmUtc);

public sealed class ListarEntregasEmAndamentoQueryHandler : IRequestHandler<ListarEntregasEmAndamentoQuery, IReadOnlyList<EntregaEmAndamentoDto>>
{
    private readonly IAppDbContext _db;

    public ListarEntregasEmAndamentoQueryHandler(IAppDbContext db) => _db = db;

    public async Task<IReadOnlyList<EntregaEmAndamentoDto>> Handle(ListarEntregasEmAndamentoQuery request, CancellationToken ct)
    {
        var status = new[] { StatusPedido.EmPreparo, StatusPedido.ProntoParaRetirada, StatusPedido.EmEntrega };
        var pedidos = await _db.Pedidos
            .AsNoTracking()
            .Include(p => p.Loja)
            .Where(p => p.Modalidade == ModalidadeEntrega.Entrega && status.Contains(p.Status))
            .OrderByDescending(p => p.CriadoEmUtc)
            .Take(100)
            .ToListAsync(ct);

        return pedidos.Select(p =>
        {
            var entregador = EntregadorFicticioService.Gerar(p.Id);
            return new EntregaEmAndamentoDto(
                p.Id,
                p.LojaId,
                p.Loja.Nome,
                p.ClienteNomeSnapshot ?? "Cliente",
                p.Status.ToString(),
                p.ValorTotal.Valor,
                p.EtaMinutos,
                entregador.Nome,
                entregador.CodigoEntrega,
                p.CriadoEmUtc);
        }).ToList();
    }
}
