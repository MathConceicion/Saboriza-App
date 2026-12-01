namespace GastronomiaMarketplace.Application.Financeiro.Queries.ListarTransacoesAdmin;

using FluentValidation;

public sealed class ListarTransacoesAdminQueryValidator : AbstractValidator<ListarTransacoesAdminQuery>
{
    public ListarTransacoesAdminQueryValidator()
    {
        RuleFor(x => x.Pagina).GreaterThanOrEqualTo(1).WithMessage("Página inválida.");
        RuleFor(x => x.Tamanho).InclusiveBetween(1, 50).WithMessage("Tamanho da página deve estar entre 1 e 50.");
    }
}
