namespace GastronomiaMarketplace.Application.Pedidos.Commands.CriarPedido;

using MediatR;
using Microsoft.EntityFrameworkCore;
using GastronomiaMarketplace.Application.Common.Helpers;
using GastronomiaMarketplace.Application.Common.Interfaces;
using GastronomiaMarketplace.Application.Common.Models;
using GastronomiaMarketplace.Domain.Entities;

public sealed class CriarPedidoCommandHandler : IRequestHandler<CriarPedidoCommand, Result<Guid>>
{
    private readonly IAppDbContext _db;
    private readonly IClock _clock;

    public CriarPedidoCommandHandler(IAppDbContext db, IClock clock)
    {
        _db = db;
        _clock = clock;
    }

    public async Task<Result<Guid>> Handle(CriarPedidoCommand request, CancellationToken ct)
    {
        var loja = await _db.Lojas.FirstOrDefaultAsync(l => l.Id == request.LojaId, ct);
        if (loja is null) return Result<Guid>.Failure("Loja não encontrada.");
        if (!loja.Ativo || !loja.Aprovado) return Result<Guid>.Failure("Loja não disponível.");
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
        var pedido = Pedido.Criar(request.ClienteId, request.LojaId, itensPedido, cliente.NomeCompleto);
        _db.Pedidos.Add(pedido);
        _db.Pagamentos.Add(new Pagamento(pedido.Id, pedido.ValorBruto.Valor));
        await _db.SaveChangesAsync(ct);
        return Result<Guid>.Success(pedido.Id);
    }
}
