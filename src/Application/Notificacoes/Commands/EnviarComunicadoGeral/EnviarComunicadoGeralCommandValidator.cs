namespace GastronomiaMarketplace.Application.Notificacoes.Commands.EnviarComunicadoGeral;

using FluentValidation;

public sealed class EnviarComunicadoGeralCommandValidator : AbstractValidator<EnviarComunicadoGeralCommand>
{
    public EnviarComunicadoGeralCommandValidator()
    {
        RuleFor(x => x.Titulo)
            .NotEmpty().WithMessage("Informe o título do comunicado.")
            .MaximumLength(150).WithMessage("Título excede 150 caracteres.");
        RuleFor(x => x.Mensagem)
            .NotEmpty().WithMessage("Informe a mensagem do comunicado.")
            .MaximumLength(2000).WithMessage("Mensagem excede 2000 caracteres.");
        RuleFor(x => x.Url)
            .MaximumLength(500).WithMessage("URL excede 500 caracteres.")
            .Must(url => string.IsNullOrWhiteSpace(url) || url.StartsWith('/'))
            .WithMessage("A URL deve ser um caminho interno iniciado por '/'.");
        RuleFor(x => x.AtorUsuarioId).NotEmpty().WithMessage("Administrador autenticado é obrigatório.");
    }
}
