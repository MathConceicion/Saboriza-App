namespace GastronomiaMarketplace.Application.Notificacoes.Commands.MarcarTodasNotificacoesLidas;

using FluentValidation;

public sealed class MarcarTodasNotificacoesLidasCommandValidator : AbstractValidator<MarcarTodasNotificacoesLidasCommand>
{
    public MarcarTodasNotificacoesLidasCommandValidator()
    {
        RuleFor(x => x.UsuarioId).NotEmpty().WithMessage("Usuário autenticado é obrigatório.");
    }
}
