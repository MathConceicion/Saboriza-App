namespace GastronomiaMarketplace.Application.Solicitacoes.Commands.AprovarSolicitacao;

using FluentValidation;

public sealed class AprovarSolicitacaoCommandValidator : AbstractValidator<AprovarSolicitacaoCommand>
{
    public AprovarSolicitacaoCommandValidator()
    {
        RuleFor(x => x.SolicitacaoId).NotEmpty().WithMessage("Solicitação é obrigatória.");
        RuleFor(x => x.AtorUsuarioId).NotEmpty().WithMessage("Administrador autenticado é obrigatório.");
    }
}
