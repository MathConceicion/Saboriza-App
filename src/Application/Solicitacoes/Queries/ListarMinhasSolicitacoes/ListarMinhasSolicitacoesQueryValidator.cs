namespace GastronomiaMarketplace.Application.Solicitacoes.Queries.ListarMinhasSolicitacoes;

using FluentValidation;

public sealed class ListarMinhasSolicitacoesQueryValidator : AbstractValidator<ListarMinhasSolicitacoesQuery>
{
    public ListarMinhasSolicitacoesQueryValidator()
    {
        RuleFor(x => x.UsuarioId).NotEmpty().WithMessage("Usuário é obrigatório.");
        RuleFor(x => x.Pagina).GreaterThanOrEqualTo(1).WithMessage("Página inválida.");
        RuleFor(x => x.Tamanho).InclusiveBetween(1, 50).WithMessage("Tamanho da página deve estar entre 1 e 50.");
    }
}
