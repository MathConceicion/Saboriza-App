namespace GastronomiaMarketplace.Application.Pedidos.Commands.CriarPedido;

using FluentValidation;

public sealed class CriarPedidoCommandValidator : AbstractValidator<CriarPedidoCommand>
{
    public CriarPedidoCommandValidator()
    {
        RuleFor(x => x.ClienteId).NotEmpty().WithMessage("Cliente é obrigatório.");
        RuleFor(x => x.LojaId).NotEmpty().WithMessage("Loja é obrigatória.");
        RuleFor(x => x.Modalidade).IsInEnum().WithMessage("Modalidade de entrega inválida.");
        RuleFor(x => x.TaxaEntrega).InclusiveBetween(0m, 25m).WithMessage("Taxa de entrega deve estar entre 0 e 25.");
        RuleFor(x => x.EtaMinutos).InclusiveBetween(0, 120).WithMessage("Prazo estimado inválido.");
        RuleFor(x => x.DistanciaKm).InclusiveBetween(0d, 100d).WithMessage("Distância inválida.");
        RuleFor(x => x.Itens).Cascade(CascadeMode.Stop)
            .NotNull().WithMessage("Informe os itens do pedido.")
            .NotEmpty().WithMessage("Pedido deve conter ao menos um item.")
            .Must(itens => itens.All(i => i.ProdutoId != Guid.Empty)).WithMessage("Produto inválido.")
            .Must(itens => itens.All(i => i.Quantidade > 0)).WithMessage("Quantidade deve ser positiva.")
            .Must(itens => itens.Select(i => i.ProdutoId).Distinct().Count() == itens.Count)
            .WithMessage("Não é permitido repetir produtos no pedido.");
    }
}
