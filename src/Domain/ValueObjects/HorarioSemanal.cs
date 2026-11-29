namespace GastronomiaMarketplace.Domain.ValueObjects;

using System.Globalization;
using System.Text.Json;
using GastronomiaMarketplace.Domain.Common;

public sealed class HorarioSemanal : ValueObject
{
    public const int TamanhoMaximoJson = 4096;

    public IReadOnlyList<HorarioDiaSemanal> Dias { get; }

    public HorarioSemanal(IEnumerable<HorarioDiaSemanal> dias)
    {
        var ordenados = dias.OrderBy(d => d.Dia).ToList();
        Validar(ordenados);
        Dias = ordenados.Select(Normalizar).ToList();
    }

    public static bool EhValido(string? json)
    {
        try
        {
            var dias = Parse(json, out var formatoSemanal);
            if (!formatoSemanal || dias is null) return false;
            Validar(dias);
            return true;
        }
        catch (Exception ex) when (ex is JsonException or ArgumentException or FormatException)
        {
            return false;
        }
    }

    public static HorarioSemanal? FromJson(string? json)
    {
        try
        {
            var dias = Parse(json, out var formatoSemanal);
            if (!formatoSemanal || dias is null) return null;
            return new HorarioSemanal(dias);
        }
        catch (Exception ex) when (ex is JsonException or ArgumentException or FormatException)
        {
            return null;
        }
    }

    public string ToJson()
    {
        var payload = Dias.Select(d => new { dia = d.Dia, abertura = d.Abertura, fechamento = d.Fechamento, ativo = d.Ativo });
        return JsonSerializer.Serialize(payload);
    }

    public bool AbertoEm(int dia, TimeOnly hora)
    {
        if (dia < 1 || dia > 7) return false;
        var entrada = Dias.FirstOrDefault(d => d.Dia == dia && d.Ativo);
        if (entrada is null) return false;
        var abertura = TimeOnly.ParseExact(entrada.Abertura, "HH:mm", CultureInfo.InvariantCulture);
        var fechamento = TimeOnly.ParseExact(entrada.Fechamento, "HH:mm", CultureInfo.InvariantCulture);
        return hora >= abertura && hora < fechamento;
    }

    public HorarioDiaSemanal? ObterDia(int dia)
    {
        return Dias.FirstOrDefault(d => d.Dia == dia && d.Ativo) ?? Dias.FirstOrDefault(d => d.Ativo);
    }

    private static List<HorarioDiaSemanal>? Parse(string? json, out bool formatoSemanal)
    {
        formatoSemanal = false;
        if (string.IsNullOrWhiteSpace(json) || json.Length > TamanhoMaximoJson) return null;
        using var documento = JsonDocument.Parse(json);
        if (documento.RootElement.ValueKind != JsonValueKind.Array) return null;
        formatoSemanal = true;
        var dias = new List<HorarioDiaSemanal>();
        foreach (var item in documento.RootElement.EnumerateArray())
        {
            if (item.ValueKind != JsonValueKind.Object) return null;
            if (!item.TryGetProperty("dia", out var diaOrigem) || diaOrigem.ValueKind != JsonValueKind.Number || !diaOrigem.TryGetInt32(out var dia)) return null;
            if (!item.TryGetProperty("abertura", out var aberturaOrigem) || aberturaOrigem.ValueKind != JsonValueKind.String) return null;
            if (!item.TryGetProperty("fechamento", out var fechamentoOrigem) || fechamentoOrigem.ValueKind != JsonValueKind.String) return null;
            if (!item.TryGetProperty("ativo", out var ativoOrigem) || ativoOrigem.ValueKind is not (JsonValueKind.True or JsonValueKind.False)) return null;
            dias.Add(new HorarioDiaSemanal(dia, aberturaOrigem.GetString() ?? string.Empty, fechamentoOrigem.GetString() ?? string.Empty, ativoOrigem.GetBoolean()));
        }
        return dias;
    }

    private static void Validar(IReadOnlyList<HorarioDiaSemanal> dias)
    {
        if (dias.Count > 7) throw new ArgumentException("Máximo de 7 dias por semana.");
        if (dias.Select(d => d.Dia).Distinct().Count() != dias.Count) throw new ArgumentException("Dias da semana duplicados.");
        foreach (var entry in dias)
        {
            if (entry.Dia is < 1 or > 7) throw new ArgumentException("Dia da semana deve estar entre 1 e 7.");
            if (!TimeOnly.TryParseExact(entry.Abertura?.Trim(), "HH:mm", CultureInfo.InvariantCulture, DateTimeStyles.None, out var abertura)) throw new ArgumentException("Abertura inválida. Use HH:mm.");
            if (!TimeOnly.TryParseExact(entry.Fechamento?.Trim(), "HH:mm", CultureInfo.InvariantCulture, DateTimeStyles.None, out var fechamento)) throw new ArgumentException("Fechamento inválido. Use HH:mm.");
            if (abertura >= fechamento) throw new ArgumentException("Abertura deve ser anterior ao fechamento.");
        }
    }

    private static HorarioDiaSemanal Normalizar(HorarioDiaSemanal entrada)
    {
        var abertura = TimeOnly.ParseExact(entrada.Abertura.Trim(), "HH:mm", CultureInfo.InvariantCulture);
        var fechamento = TimeOnly.ParseExact(entrada.Fechamento.Trim(), "HH:mm", CultureInfo.InvariantCulture);
        return new HorarioDiaSemanal(entrada.Dia, abertura.ToString("HH:mm"), fechamento.ToString("HH:mm"), entrada.Ativo);
    }

    protected override IEnumerable<object?> GetEqualityComponents()
    {
        foreach (var dia in Dias)
        {
            yield return dia.Dia;
            yield return dia.Abertura;
            yield return dia.Fechamento;
            yield return dia.Ativo;
        }
    }
}
