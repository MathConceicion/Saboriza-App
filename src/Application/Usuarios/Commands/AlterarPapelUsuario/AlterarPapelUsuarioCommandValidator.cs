namespace GastronomiaMarketplace.Application.Usuarios.Commands.AlterarPapelUsuario;

using FluentValidation;

public sealed class AlterarPapelUsuarioCommandValidator : AbstractValidator<AlterarPapelUsuarioCommand>
{
    public AlterarPapelUsuarioCommandValidator()
    {
        RuleFor(x => x.UsuarioId).NotEmpty().WithMessage("Usuário é obrigatório.");
        RuleFor(x => x.AtorUsuarioId).NotEmpty().WithMessage("Administrador autenticado é obrigatório.");
        RuleFor(x => x.NovoPapel)
            .IsInEnum().WithMessage("Papel inválido.")
            .Must(papel => papel is Domain.Enums.PapelUsuario.Cliente or Domain.Enums.PapelUsuario.Admin)
            .WithMessage("Apenas Cliente e Admin podem ser definidos pelo painel.");
    }
}
