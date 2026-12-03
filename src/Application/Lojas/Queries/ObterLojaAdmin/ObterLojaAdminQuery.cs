namespace GastronomiaMarketplace.Application.Lojas.Queries.ObterLojaAdmin;

using MediatR;
using Microsoft.EntityFrameworkCore;
using GastronomiaMarketplace.Application.Common.Helpers;
using GastronomiaMarketplace.Application.Common.Interfaces;
using GastronomiaMarketplace.Application.Common.Models;
using GastronomiaMarketplace.Domain.Enums;

public sealed record ObterLojaAdminQuery(Guid LojaId) : IRequest<Result<LojaAdminDetalheDto>>;

public sealed record LojaAdminDetalheDto(
    Guid Id,
    string Nome,
    string? Descricao,
    string? FotoUrl,
    Guid CategoriaLojaId,
    string Categoria,
    string EnderecoComercial,
    string Cep,
    double Latitude,
    double Longitude,
    bool Ativo,
    bool Aprovado,
    decimal? TaxaComissaoPercentual,
    string? HorarioAbertura,
    string? HorarioFechamento,
    DateTime CriadoEmUtc,
    DateTime? AtualizadoEmUtc,
    Guid VendedorId,
    Guid VendedorUsuarioId,
    string NomeProprietario,
    string EmailProprietario,
    string TelefoneProprietario,
    string? Cnpj,
    string StatusVendedor,
    int TotalProdutos,
    int TotalPedidos,
    decimal Faturamento
);

public sealed class ObterLojaAdminQueryHandler : IRequestHandler<ObterLojaAdminQuery, Result<LojaAdminDetalheDto>>
{
    private readonly IAppDbContext _db;

    public ObterLojaAdminQueryHandler(IAppDbContext db) => _db = db;

    public async Task<Result<LojaAdminDetalheDto>> Handle(ObterLojaAdminQuery request, CancellationToken ct)
    {
        var loja = await _db.Lojas
            .AsNoTracking()
            .Include(l => l.Vendedor).ThenInclude(v => v.Usuario)
            .Include(l => l.CategoriaLoja)
            .FirstOrDefaultAsync(l => l.Id == request.LojaId, ct);
        if (loja is null) return Result<LojaAdminDetalheDto>.Failure("Loja não encontrada.");

        var totalProdutos = await _db.Produtos
            .AsNoTracking()
            .CountAsync(p => p.LojaId == loja.Id, ct);

        var pedidos = await _db.Pedidos
            .AsNoTracking()
            .Where(p => p.LojaId == loja.Id)
            .Select(p => new { p.Status, p.ValorBruto })
            .ToListAsync(ct);

        var faturamento = pedidos
            .Where(p => p.Status == StatusPedido.Finalizado || p.Status == StatusPedido.Entregue)
            .Sum(p => p.ValorBruto.Valor);

        var horario = HorarioHelper.ExtrairHorario(loja.HorarioFuncionamentoJson);

        var dto = new LojaAdminDetalheDto(
            loja.Id,
            loja.Nome,
            loja.Descricao,
            loja.FotoUrl,
            loja.CategoriaLojaId,
            loja.CategoriaLoja.Nome,
            loja.EnderecoComercial,
            loja.Cep,
            loja.Localizacao.Y,
            loja.Localizacao.X,
            loja.Ativo,
            loja.Aprovado,
            loja.TaxaComissaoPercentual,
            horario?.Abertura,
            horario?.Fechamento,
            loja.CriadoEmUtc,
            loja.AtualizadoEmUtc,
            loja.VendedorId,
            loja.Vendedor.UsuarioId,
            loja.Vendedor.Usuario.NomeCompleto,
            loja.Vendedor.Usuario.Email,
            loja.Vendedor.Telefone,
            loja.Vendedor.Cnpj,
            loja.Vendedor.Status.ToString(),
            totalProdutos,
            pedidos.Count,
            faturamento
        );

        return Result<LojaAdminDetalheDto>.Success(dto);
    }
}
