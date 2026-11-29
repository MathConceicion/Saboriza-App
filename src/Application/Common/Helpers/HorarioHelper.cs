namespace GastronomiaMarketplace.Application.Common.Helpers;

using GastronomiaMarketplace.Domain.ValueObjects;

public static class HorarioHelper
{
    public static TimeZoneInfo FusoBrasilia()
    {
        try
        {
            return TimeZoneInfo.FindSystemTimeZoneById("America/Sao_Paulo");
        }
        catch (TimeZoneNotFoundException)
        {
            return TimeZoneInfo.FindSystemTimeZoneById("E. South America Standard Time");
        }
    }

    public static int DiaDaSemana(DateTime data)
    {
        return data.DayOfWeek == DayOfWeek.Sunday ? 7 : (int)data.DayOfWeek;
    }

    public static bool? AbertoAgora(string? horarioJson, DateTime utcAgora)
    {
        var agoraBrasilia = TimeZoneInfo.ConvertTimeFromUtc(utcAgora, FusoBrasilia());
        var semana = HorarioSemanal.FromJson(horarioJson);
        if (semana is not null)
            return semana.AbertoEm(DiaDaSemana(agoraBrasilia), TimeOnly.FromDateTime(agoraBrasilia));
        var horario = HorarioFuncionamento.FromJson(horarioJson);
        if (horario is null) return null;
        return horario.AbertoEm(TimeOnly.FromDateTime(agoraBrasilia));
    }

    public static (string Abertura, string Fechamento)? ExtrairHorario(string? horarioJson, DateTime? utcAgora = null)
    {
        var semana = HorarioSemanal.FromJson(horarioJson);
        if (semana is not null)
        {
            var dia = utcAgora.HasValue ? DiaDaSemana(TimeZoneInfo.ConvertTimeFromUtc(utcAgora.Value, FusoBrasilia())) : 0;
            var entrada = semana.ObterDia(dia);
            return entrada is null ? null : (entrada.Abertura, entrada.Fechamento);
        }
        var horario = HorarioFuncionamento.FromJson(horarioJson);
        if (horario is null) return null;
        return (horario.Abertura.ToString("HH:mm"), horario.Fechamento.ToString("HH:mm"));
    }

    public static IReadOnlyList<HorarioDiaSemanal>? ExtrairHorariosSemanais(string? horarioJson)
    {
        return HorarioSemanal.FromJson(horarioJson)?.Dias;
    }
}
