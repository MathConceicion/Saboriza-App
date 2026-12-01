namespace GastronomiaMarketplace.Application.Pedidos.Commands.CancelarPedido;

using FluentValidation;

public sealed class CancelarPedidoCommandValidator : AbstractValidator<CancelarPedidoCommand>
{
    public CancelarPedidoCommandValidator()
    {
        RuleFor(x => x.PedidoId).NotEmpty().WithMessage("Pedido é obrigatório.");
        RuleFor(x => x.AtorUsuarioId).NotEmpty().WithMessage("Usuário autenticado é obrigatório.");
        RuleFor(x => x.Motivo).MaximumLength(500).WithMessage("Motivo excede 500 caracteres.");
    }
}
