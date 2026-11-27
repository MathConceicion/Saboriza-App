namespace GastronomiaMarketplace.Application.Solicitacoes.Queries.ListarSolicitacoesAdmin;

using FluentValidation;

public sealed class ListarSolicitacoesAdminQueryValidator : AbstractValidator<ListarSolicitacoesAdminQuery>
{
    public ListarSolicitacoesAdminQueryValidator()
    {
        RuleFor(x => x.Pagina).GreaterThanOrEqualTo(1).WithMessage("Página inválida.");
        RuleFor(x => x.Tamanho).InclusiveBetween(1, 50).WithMessage("Tamanho da página deve estar entre 1 e 50.");
    }
}
