namespace GastronomiaMarketplace.Application.Pedidos.Commands.GerenciarEntrega;

using MediatR;
using GastronomiaMarketplace.Application.Common.Models;

public sealed record SaiuParaEntregaCommand(
    Guid PedidoId,
    Guid AtorUsuarioId,
    Guid? AtorVendorId,
    bool IsAdmin) : IRequest<Result<Guid>>;

public sealed record ConfirmarEntregaCommand(
    Guid PedidoId,
    string? Codigo,
    Guid AtorUsuarioId,
    Guid? AtorVendorId,
    bool IsAdmin) : IRequest<Result<Guid>>;
