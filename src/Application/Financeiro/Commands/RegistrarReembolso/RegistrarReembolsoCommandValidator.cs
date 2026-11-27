namespace GastronomiaMarketplace.Application.Financeiro.Commands.RegistrarReembolso;

using FluentValidation;

public sealed class RegistrarReembolsoCommandValidator : AbstractValidator<RegistrarReembolsoCommand>
{
    public RegistrarReembolsoCommandValidator()
    {
        RuleFor(x => x.PagamentoId).NotEmpty().WithMessage("Pagamento é obrigatório.");
        RuleFor(x => x.AtorUsuarioId).NotEmpty().WithMessage("Administrador autenticado é obrigatório.");
        RuleFor(x => x.Motivo)
            .NotEmpty().WithMessage("Informe o motivo do reembolso.")
            .MaximumLength(500).WithMessage("Motivo excede 500 caracteres.");
    }
}
