namespace GastronomiaMarketplace.Application.Cep.Queries.ConsultarCep;

using FluentValidation;

public sealed class ConsultarCepQueryValidator : AbstractValidator<ConsultarCepQuery>
{
    public ConsultarCepQueryValidator()
    {
        RuleFor(x => x.Cep)
            .Must(cep => !string.IsNullOrWhiteSpace(cep) && new string(cep.Where(char.IsDigit).ToArray()).Length == 8)
            .WithMessage("Informe um CEP com 8 dígitos.");
    }
}
