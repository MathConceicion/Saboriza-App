namespace GastronomiaMarketplace.Application.Dashboard.Queries.TaxaCancelamento;

using MediatR;

public sealed record TaxaCancelamentoQuery(DateTime? De = null, DateTime? Ate = null) : IRequest<TaxaCancelamentoDto>;

public sealed record TaxaCancelamentoDto(
    int TotalPedidos,
    int PedidosCancelados,
    decimal TaxaPercentual,
    DateTime? De,
    DateTime? Ate
);
