namespace GastronomiaMarketplace.Application.Cep.Queries.ConsultarCep;

using MediatR;
using GastronomiaMarketplace.Application.Common.Models;

public sealed record ConsultarCepQuery(string Cep) : IRequest<Result<CepDto>>;

public sealed record CepDto(
    string Cep,
    string Endereco,
    double? Latitude,
    double? Longitude,
    string? Bairro,
    string? Localidade,
    string? Uf
);
