namespace GastronomiaMarketplace.Application.Relatorios.Queries.ExportarFaturamento;

using FluentValidation;

public sealed class ExportarFaturamentoQueryValidator : AbstractValidator<ExportarFaturamentoQuery>
{
    public ExportarFaturamentoQueryValidator()
    {
        RuleFor(x => x.De).NotEmpty().WithMessage("Data inicial é obrigatória.");
        RuleFor(x => x.Ate).NotEmpty().WithMessage("Data final é obrigatória.");
        RuleFor(x => x)
            .Must(x => x.De <= x.Ate)
            .WithMessage("A data inicial não pode ser maior que a data final.")
            .WithName("Periodo");
    }
}
