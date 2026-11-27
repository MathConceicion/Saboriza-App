namespace GastronomiaMarketplace.Application.Solicitacoes.Commands.CriarSolicitacao;

using FluentValidation;

public sealed class CriarSolicitacaoCommandValidator : AbstractValidator<CriarSolicitacaoCommand>
{
    public CriarSolicitacaoCommandValidator()
    {
        RuleFor(x => x.UsuarioId).NotEmpty().WithMessage("Usuário é obrigatório.");
        RuleFor(x => x.Tipo).IsInEnum().WithMessage("Tipo de solicitação inválido.");
        RuleFor(x => x.Titulo)
            .NotEmpty().WithMessage("Título é obrigatório.")
            .MaximumLength(200).WithMessage("Título excede 200 caracteres.");
        RuleFor(x => x.Descricao)
            .NotEmpty().WithMessage("Descrição é obrigatória.")
            .MaximumLength(4000).WithMessage("Descrição excede 4000 caracteres.");
        RuleFor(x => x.DadosAlteradosJson)
            .MaximumLength(4000).WithMessage("Dados adicionais excedem 4000 caracteres.");
    }
}
