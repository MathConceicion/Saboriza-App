namespace GastronomiaMarketplace.Application.Dashboard.Queries.RankingLojasPedidos;

using MediatR;

public sealed record RankingLojasPedidosQuery(
    int Quantidade = 5,
    DateTime? De = null,
    DateTime? Ate = null
) : IRequest<IReadOnlyList<LojaRankingPedidosDto>>;

public sealed record LojaRankingPedidosDto(
    Guid LojaId,
    string NomeLoja,
    int QuantidadePedidos
);
