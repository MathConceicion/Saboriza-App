namespace GastronomiaMarketplace.Application.Dashboard.Queries.RankingLojasPedidos;

using FluentValidation;

public sealed class RankingLojasPedidosQueryValidator : AbstractValidator<RankingLojasPedidosQuery>
{
    public RankingLojasPedidosQueryValidator()
    {
        RuleFor(x => x.Quantidade)
            .InclusiveBetween(1, 20).WithMessage("Quantidade deve estar entre 1 e 20.");
        RuleFor(x => x)
            .Must(x => !x.De.HasValue || !x.Ate.HasValue || x.De.Value <= x.Ate.Value)
            .WithMessage("A data inicial não pode ser posterior à data final.");
    }
}
