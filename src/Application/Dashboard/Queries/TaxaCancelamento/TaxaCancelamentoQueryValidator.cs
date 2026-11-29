namespace GastronomiaMarketplace.Application.Dashboard.Queries.TaxaCancelamento;

using FluentValidation;

public sealed class TaxaCancelamentoQueryValidator : AbstractValidator<TaxaCancelamentoQuery>
{
    public TaxaCancelamentoQueryValidator()
    {
        RuleFor(x => x)
            .Must(x => !x.De.HasValue || !x.Ate.HasValue || x.De.Value <= x.Ate.Value)
            .WithMessage("A data inicial não pode ser posterior à data final.");
    }
}
