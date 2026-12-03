namespace GastronomiaMarketplace.Application.Pedidos.Commands.GerenciarEntrega;

using FluentValidation;

public sealed class SaiuParaEntregaCommandValidator : AbstractValidator<SaiuParaEntregaCommand>
{
    public SaiuParaEntregaCommandValidator()
    {
        RuleFor(x => x.PedidoId).NotEmpty().WithMessage("Pedido é obrigatório.");
        RuleFor(x => x.AtorUsuarioId).NotEmpty().WithMessage("Usuário autenticado é obrigatório.");
    }
}

public sealed class ConfirmarEntregaCommandValidator : AbstractValidator<ConfirmarEntregaCommand>
{
    public ConfirmarEntregaCommandValidator()
    {
        RuleFor(x => x.PedidoId).NotEmpty().WithMessage("Pedido é obrigatório.");
        RuleFor(x => x.Codigo).NotEmpty().WithMessage("Informe o código de entrega.");
        RuleFor(x => x.Codigo).Matches(@"^\d{4}$").WithMessage("O código deve ter 4 dígitos.");
        RuleFor(x => x.AtorUsuarioId).NotEmpty().WithMessage("Usuário autenticado é obrigatório.");
    }
}
