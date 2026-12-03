namespace GastronomiaMarketplace.Application.Pedidos.Commands.CriarPedido;

using MediatR;
using GastronomiaMarketplace.Application.Common.Models;
using GastronomiaMarketplace.Domain.Enums;

public sealed record CriarPedidoCommand(
    Guid ClienteId,
    Guid LojaId,
    IReadOnlyList<CriarPedidoItemDto> Itens,
    ModalidadeEntrega Modalidade = ModalidadeEntrega.Retirada,
    decimal TaxaEntrega = 0m,
    int EtaMinutos = 0,
    double DistanciaKm = 0,
    string? Cep = null,
    double? Latitude = null,
    double? Longitude = null
) : IRequest<Result<Guid>>;

public sealed record CriarPedidoItemDto(Guid ProdutoId, int Quantidade);
