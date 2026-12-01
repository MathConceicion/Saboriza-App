namespace GastronomiaMarketplace.Application.Vendedores.Queries.ObterLoja;

using MediatR;
using GastronomiaMarketplace.Application.Common.Models;
using GastronomiaMarketplace.Domain.ValueObjects;

public sealed record ObterLojaQuery(Guid LojaId) : IRequest<Result<LojaDto>>;

public sealed record LojaDto(
    Guid LojaId,
    string Nome,
    string CategoriaNome,
    string EnderecoComercial,
    string Cep,
    string? Descricao,
    string? FotoUrl,
    bool Ativo,
    string? HorarioAbertura = null,
    string? HorarioFechamento = null,
    bool? AbertoAgora = null,
    IReadOnlyList<HorarioDiaSemanal>? HorariosSemanais = null);
