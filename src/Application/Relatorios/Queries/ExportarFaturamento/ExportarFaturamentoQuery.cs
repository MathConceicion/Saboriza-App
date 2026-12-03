namespace GastronomiaMarketplace.Application.Relatorios.Queries.ExportarFaturamento;

using System.Globalization;
using System.Text;
using MediatR;
using Microsoft.EntityFrameworkCore;
using GastronomiaMarketplace.Application.Common.Interfaces;
using GastronomiaMarketplace.Application.Common.Models;
using GastronomiaMarketplace.Domain.Enums;

public sealed record ExportarFaturamentoQuery(DateTime De, DateTime Ate) : IRequest<Result<string>>;

public sealed class ExportarFaturamentoQueryHandler : IRequestHandler<ExportarFaturamentoQuery, Result<string>>
{
    private static readonly CultureInfo Cultura = CultureInfo.GetCultureInfo("pt-BR");

    private readonly IAppDbContext _db;

    public ExportarFaturamentoQueryHandler(IAppDbContext db) => _db = db;

    public async Task<Result<string>> Handle(ExportarFaturamentoQuery request, CancellationToken ct)
    {
        var lancamentos = await _db.Pedidos
            .AsNoTracking()
            .Where(p => p.Status == StatusPedido.Finalizado || p.Status == StatusPedido.Entregue)
            .Where(p => p.CriadoEmUtc >= request.De && p.CriadoEmUtc <= request.Ate)
            .Where(p => p.TaxaComissaoValor != null)
            .Select(p => new
            {
                p.LojaId,
                LojaNome = p.Loja.Nome,
                Bruto = p.ValorBruto.Valor,
                Comissao = p.TaxaComissaoValor!.Valor,
                Liquido = p.ValorLiquidoVendedor!.Valor
            })
            .ToListAsync(ct);

        var porLoja = lancamentos
            .GroupBy(l => new { l.LojaId, l.LojaNome })
            .Select(g => new
            {
                LojaNome = g.Key.LojaNome,
                QtdPedidos = g.Count(),
                Bruto = g.Sum(l => l.Bruto),
                Comissao = g.Sum(l => l.Comissao),
                Liquido = g.Sum(l => l.Liquido)
            })
            .OrderByDescending(l => l.Bruto)
            .ToList();

        var csv = new StringBuilder();
        csv.AppendLine("Loja;Pedidos;Bruto;Comissao;Liquido");
        foreach (var loja in porLoja)
        {
            csv.AppendLine(string.Join(";",
                Escapar(loja.LojaNome),
                loja.QtdPedidos,
                Formatar(loja.Bruto),
                Formatar(loja.Comissao),
                Formatar(loja.Liquido)));
        }
        csv.AppendLine(string.Join(";",
            Escapar("TOTAL"),
            lancamentos.Count,
            Formatar(lancamentos.Sum(l => l.Bruto)),
            Formatar(lancamentos.Sum(l => l.Comissao)),
            Formatar(lancamentos.Sum(l => l.Liquido))));

        return Result<string>.Success(csv.ToString());
    }

    private static string Escapar(string valor) => $"\"{valor.Replace("\"", "\"\"")}\"";

    private static string Formatar(decimal valor) => valor.ToString("F2", Cultura);
}
