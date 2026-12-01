namespace GastronomiaMarketplace.Application.Cep.Queries.ConsultarCep;

using MediatR;
using GastronomiaMarketplace.Application.Common.Interfaces;
using GastronomiaMarketplace.Application.Common.Models;

public sealed class ConsultarCepQueryHandler : IRequestHandler<ConsultarCepQuery, Result<CepDto>>
{
    private readonly IViaCepService _viaCep;
    private readonly IGeocodingService _geocoding;

    public ConsultarCepQueryHandler(IViaCepService viaCep, IGeocodingService geocoding)
    {
        _viaCep = viaCep;
        _geocoding = geocoding;
    }

    public async Task<Result<CepDto>> Handle(ConsultarCepQuery request, CancellationToken ct)
    {
        var digitos = new string(request.Cep.Where(char.IsDigit).ToArray());
        var formatado = digitos.Length == 8 ? $"{digitos[..5]}-{digitos[5..]}" : request.Cep.Trim();

        GastronomiaMarketplace.Application.Common.Interfaces.ViaCepResponse? viaCep = null;
        try
        {
            viaCep = await _viaCep.ObterEnderecoPorCepAsync(digitos, ct);
        }
        catch (HttpRequestException) { }
        catch (TaskCanceledException) { }

        if (viaCep is not null)
        {
            var partes = new[] { viaCep.Logradouro, viaCep.Bairro }
                .Where(p => !string.IsNullOrWhiteSpace(p))
                .ToArray();
            var localidade = new[] { viaCep.Localidade, viaCep.Uf }
                .Where(p => !string.IsNullOrWhiteSpace(p))
                .ToArray();
            var endereco = partes.Length == 0 ? $"CEP {formatado}" : string.Join(", ", partes);
            if (localidade.Length > 0) endereco += $" - {string.Join("/", localidade)}";

            var coordenada = await _geocoding.GeocodificarCepAsync(viaCep.Cep, ct);
            return Result<CepDto>.Success(new CepDto(
                viaCep.Cep,
                endereco,
                coordenada?.Latitude,
                coordenada?.Longitude,
                viaCep.Bairro,
                viaCep.Localidade,
                viaCep.Uf
            ));
        }

        var coordenadaDemo = await _geocoding.GeocodificarCepAsync(formatado, ct);
        if (coordenadaDemo is not null)
        {
            return Result<CepDto>.Success(new CepDto(
                formatado,
                $"CEP {formatado}",
                coordenadaDemo.Latitude,
                coordenadaDemo.Longitude,
                null,
                null,
                null
            ));
        }

        return Result<CepDto>.Failure("CEP não encontrado.");
    }
}
