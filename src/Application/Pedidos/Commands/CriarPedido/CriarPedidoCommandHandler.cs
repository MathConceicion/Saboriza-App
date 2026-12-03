namespace GastronomiaMarketplace.Application.Pedidos.Commands.CriarPedido;

using MediatR;
using Microsoft.EntityFrameworkCore;
using GastronomiaMarketplace.Application.Common.Helpers;
using GastronomiaMarketplace.Application.Common.Interfaces;
using GastronomiaMarketplace.Application.Common.Models;
using GastronomiaMarketplace.Application.Entregas.Queries.CalcularEntrega;
using GastronomiaMarketplace.Domain.Entities;
using GastronomiaMarketplace.Domain.Enums;
using GastronomiaMarketplace.Domain.ValueObjects;

public sealed class CriarPedidoCommandHandler : IRequestHandler<CriarPedidoCommand, Result<Guid>>
{
    private readonly IAppDbContext _db;
    private readonly IClock _clock;
    private readonly IMediator? _mediator;

    public CriarPedidoCommandHandler(IAppDbContext db, IClock clock, IMediator? mediator = null)
    {
        _db = db;
        _clock = clock;
        _mediator = mediator;
    }

    public async Task<Result<Guid>> Handle(CriarPedidoCommand request, CancellationToken ct)
    {
        var loja = await _db.Lojas.FirstOrDefaultAsync(l => l.Id == request.LojaId, ct);
        if (loja is null) return Result<Guid>.Failure("Loja não encontrada.");
        if (!loja.Ativo || !loja.Aprovado) return Result<Guid>.Failure("Loja não disponível.");
        var compraNaPropriaLoja = await _db.Vendedores
            .AnyAsync(v => v.Id == loja.VendedorId && v.UsuarioId == request.ClienteId, ct);
        if (compraNaPropriaLoja) return Result<Guid>.Failure("Você não pode fazer pedidos na sua própria loja.");
        var abertoAgora = HorarioHelper.AbertoAgora(loja.HorarioFuncionamentoJson, _clock.UtcNow);
        if (abertoAgora == false) return Result<Guid>.Failure("Loja fechada no momento. Confira os horários de funcionamento e tente novamente mais tarde.");
        var cliente = await _db.Usuarios.FirstOrDefaultAsync(u => u.Id == request.ClienteId, ct);
        if (cliente is null) return Result<Guid>.Failure("Cliente não encontrado.");
        var produtoIds = request.Itens.Select(i => i.ProdutoId).ToList();
        var produtos = await _db.Produtos
            .Where(p => produtoIds.Contains(p.Id) && p.LojaId == request.LojaId)
            .ToListAsync(ct);
        if (produtos.Count != produtoIds.Distinct().Count())
            return Result<Guid>.Failure("Produto não encontrado nesta loja.");
        var itensPedido = new List<ItemPedido>();
        foreach (var dto in request.Itens)
        {
            var produto = produtos.FirstOrDefault(p => p.Id == dto.ProdutoId);
            if (produto is null) return Result<Guid>.Failure($"Produto {dto.ProdutoId} não encontrado.");
            if (!produto.Ativo || !produto.Aprovado) return Result<Guid>.Failure($"Produto {produto.Nome} não disponível.");
            itensPedido.Add(new ItemPedido(produto.Id, produto.Nome, produto.Preco, dto.Quantidade, produto.Ativo));
        }
        decimal taxaEntrega = 0m;
        int etaMinutos = 0;
        double distanciaKm = 0;
        if (request.Modalidade == ModalidadeEntrega.Entrega)
        {
            if (_mediator is null) return Result<Guid>.Failure("Serviço de cálculo de entrega indisponível.");
            var estimativa = await _mediator.Send(new CalcularEntregaQuery(request.LojaId, request.Cep, request.Latitude, request.Longitude), ct);
            if (!estimativa.IsSuccess) return Result<Guid>.Failure(estimativa.Error ?? "Erro ao calcular a entrega.");
            taxaEntrega = estimativa.Value!.TaxaEntrega;
            etaMinutos = estimativa.Value.EtaMinutos;
            distanciaKm = estimativa.Value.DistanciaKm;
        }
        var pedido = Pedido.Criar(
            request.ClienteId,
            request.LojaId,
            itensPedido,
            cliente.NomeCompleto,
            request.Modalidade,
            new Dinheiro(taxaEntrega, "BRL"),
            etaMinutos,
            distanciaKm);
        _db.Pedidos.Add(pedido);
        _db.Pagamentos.Add(new Pagamento(pedido.Id, pedido.ValorTotal.Valor));
        await _db.SaveChangesAsync(ct);
        return Result<Guid>.Success(pedido.Id);
    }
}
