namespace GastronomiaMarketplace.Application.Notificacoes.Commands.EnviarNotificacaoLoja;

using FluentValidation;

public sealed class EnviarNotificacaoLojaCommandValidator : AbstractValidator<EnviarNotificacaoLojaCommand>
{
    public EnviarNotificacaoLojaCommandValidator()
    {
        RuleFor(x => x.LojaId).NotEmpty().WithMessage("Loja é obrigatória.");
        RuleFor(x => x.Titulo)
            .NotEmpty().WithMessage("Informe o título da notificação.")
            .MaximumLength(150).WithMessage("Título excede 150 caracteres.");
        RuleFor(x => x.Mensagem)
            .NotEmpty().WithMessage("Informe a mensagem da notificação.")
            .MaximumLength(2000).WithMessage("Mensagem excede 2000 caracteres.");
        RuleFor(x => x.Url)
            .MaximumLength(500).WithMessage("URL excede 500 caracteres.")
            .Must(url => string.IsNullOrWhiteSpace(url) || url.StartsWith('/'))
            .WithMessage("A URL deve ser um caminho interno iniciado por '/'.");
        RuleFor(x => x.AtorUsuarioId).NotEmpty().WithMessage("Administrador autenticado é obrigatório.");
    }
}
