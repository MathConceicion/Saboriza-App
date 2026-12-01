namespace GastronomiaMarketplace.Application.Solicitacoes.Commands.RecusarSolicitacao;

using FluentValidation;

public sealed class RecusarSolicitacaoCommandValidator : AbstractValidator<RecusarSolicitacaoCommand>
{
    public RecusarSolicitacaoCommandValidator()
    {
        RuleFor(x => x.SolicitacaoId).NotEmpty().WithMessage("Solicitação é obrigatória.");
        RuleFor(x => x.AtorUsuarioId).NotEmpty().WithMessage("Administrador autenticado é obrigatório.");
        RuleFor(x => x.Motivo)
            .NotEmpty().WithMessage("Informe o motivo da recusa.")
            .MaximumLength(500).WithMessage("Motivo excede 500 caracteres.");
    }
}
