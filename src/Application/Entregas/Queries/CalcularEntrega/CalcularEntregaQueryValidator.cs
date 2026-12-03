namespace GastronomiaMarketplace.Application.Entregas.Queries.CalcularEntrega;

using FluentValidation;

public sealed class CalcularEntregaQueryValidator : AbstractValidator<CalcularEntregaQuery>
{
    public CalcularEntregaQueryValidator()
    {
        RuleFor(x => x.LojaId).NotEmpty().WithMessage("Loja é obrigatória.");
        RuleFor(x => x.Latitude).InclusiveBetween(-90d, 90d).When(x => x.Latitude.HasValue)
            .WithMessage("Latitude inválida.");
        RuleFor(x => x.Longitude).InclusiveBetween(-180d, 180d).When(x => x.Longitude.HasValue)
            .WithMessage("Longitude inválida.");
        RuleFor(x => x).Must(x => x.Latitude.HasValue == x.Longitude.HasValue)
            .WithMessage("Informe latitude e longitude juntas.");
    }
}
