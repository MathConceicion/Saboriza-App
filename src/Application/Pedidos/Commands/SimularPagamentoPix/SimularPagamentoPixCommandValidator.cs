namespace GastronomiaMarketplace.Application.Pedidos.Commands.SimularPagamentoPix;

using FluentValidation;

public sealed class SimularPagamentoPixCommandValidator : AbstractValidator<SimularPagamentoPixCommand>
{
    public SimularPagamentoPixCommandValidator()
    {
        RuleFor(x => x.PedidoId).NotEmpty().WithMessage("Pedido é obrigatório.");
        RuleFor(x => x.ClienteId).NotEmpty().WithMessage("Cliente autenticado é obrigatório.");
    }
}
