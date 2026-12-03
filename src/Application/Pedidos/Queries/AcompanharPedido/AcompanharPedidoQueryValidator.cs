namespace GastronomiaMarketplace.Application.Pedidos.Queries.AcompanharPedido;

using FluentValidation;

public sealed class AcompanharPedidoQueryValidator : AbstractValidator<AcompanharPedidoQuery>
{
    public AcompanharPedidoQueryValidator()
    {
        RuleFor(x => x.PedidoId).NotEmpty().WithMessage("Pedido é obrigatório.");
        RuleFor(x => x.SolicitanteId).NotEmpty().WithMessage("Usuário autenticado é obrigatório.");
    }
}
