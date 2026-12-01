namespace GastronomiaMarketplace.Application.Dashboard.Queries.TaxaAprovacaoLojas;

using MediatR;

public sealed record TaxaAprovacaoLojasQuery() : IRequest<TaxaAprovacaoLojasDto>;

public sealed record TaxaAprovacaoLojasDto(
    int Aprovadas,
    int Pendentes,
    int Recusadas,
    int Total,
    decimal TaxaPercentual
);
