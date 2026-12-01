namespace GastronomiaMarketplace.Application.Financeiro.Commands.RecusarPagamentoAdmin;

using FluentValidation;

public sealed class RecusarPagamentoAdminCommandValidator : AbstractValidator<RecusarPagamentoAdminCommand>
{
    public RecusarPagamentoAdminCommandValidator()
    {
        RuleFor(x => x.PagamentoId).NotEmpty().WithMessage("Pagamento é obrigatório.");
        RuleFor(x => x.AtorUsuarioId).NotEmpty().WithMessage("Administrador autenticado é obrigatório.");
        RuleFor(x => x.Motivo)
            .NotEmpty().WithMessage("Informe o motivo da recusa.")
            .MaximumLength(500).WithMessage("Motivo excede 500 caracteres.");
    }
}
