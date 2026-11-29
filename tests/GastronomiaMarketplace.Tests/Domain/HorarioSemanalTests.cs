namespace GastronomiaMarketplace.Tests.Domain;

using System;
using System.Collections.Generic;
using GastronomiaMarketplace.Application.Common.Helpers;
using GastronomiaMarketplace.Domain.Entities;
using GastronomiaMarketplace.Domain.Exceptions;
using GastronomiaMarketplace.Domain.ValueObjects;
using Xunit;

public sealed class HorarioSemanalTests
{
    private const string JsonValido = """[{"dia":1,"abertura":"09:00","fechamento":"18:00","ativo":true},{"dia":7,"abertura":"10:00","fechamento":"14:00","ativo":true}]""";

    [Fact]
    public void EhValido_ComJsonValido_DeveRetornarVerdadeiro()
    {
        Assert.True(HorarioSemanal.EhValido(JsonValido));
    }

    [Fact]
    public void EhValido_ComDiasDuplicados_DeveRetornarFalso()
    {
        const string json = """[{"dia":1,"abertura":"09:00","fechamento":"18:00","ativo":true},{"dia":1,"abertura":"10:00","fechamento":"14:00","ativo":true}]""";

        Assert.False(HorarioSemanal.EhValido(json));
    }

    [Fact]
    public void EhValido_ComDiaForaDeUmASete_DeveRetornarFalso()
    {
        const string json = """[{"dia":0,"abertura":"09:00","fechamento":"18:00","ativo":true}]""";

        Assert.False(HorarioSemanal.EhValido(json));
        Assert.False(HorarioSemanal.EhValido("""[{"dia":8,"abertura":"09:00","fechamento":"18:00","ativo":true}]"""));
    }

    [Theory]
    [InlineData("9:00", "18:00")]
    [InlineData("09:00", "25:00")]
    [InlineData("09:60", "18:00")]
    [InlineData("09:00", "09:00")]
    [InlineData("18:00", "09:00")]
    public void EhValido_ComHorarioInvalido_DeveRetornarFalso(string abertura, string fechamento)
    {
        var json = $$"""[{"dia":1,"abertura":"{{abertura}}","fechamento":"{{fechamento}}","ativo":true}]""";

        Assert.False(HorarioSemanal.EhValido(json));
    }

    [Fact]
    public void EhValido_ComMaisDeSeteEntradas_DeveRetornarFalso()
    {
        var entradas = new List<string>();
        for (var dia = 1; dia <= 8; dia++)
            entradas.Add($$"""{"dia":{{dia}},"abertura":"09:00","fechamento":"18:00","ativo":true}""");
        var json = $"[{string.Join(",", entradas)}]";

        Assert.False(HorarioSemanal.EhValido(json));
    }

    [Fact]
    public void EhValido_ComPayloadAcimaDoLimite_DeveRetornarFalso()
    {
        var json = "[" + new string(' ', HorarioSemanal.TamanhoMaximoJson + 1) + "]";

        Assert.False(HorarioSemanal.EhValido(json));
    }

    [Fact]
    public void EhValido_ComFormatoAntigo_DeveRetornarFalso()
    {
        Assert.False(HorarioSemanal.EhValido("""{"abertura":"09:00","fechamento":"18:00"}"""));
    }

    [Fact]
    public void FromJson_DeveNormalizarEOrdenarOsDias()
    {
        var horario = HorarioSemanal.FromJson(JsonValido);

        Assert.NotNull(horario);
        Assert.Equal([1, 7], horario.Dias.Select(d => d.Dia));
        Assert.Equal("09:00", horario.Dias[0].Abertura);
        Assert.Equal("18:00", horario.Dias[0].Fechamento);
        Assert.True(horario.Dias[0].Ativo);
    }

    [Fact]
    public void AbertoEm_DeveRespeitarDiaDaSemanaEAtivo()
    {
        var horario = HorarioSemanal.FromJson(JsonValido)!;

        Assert.True(horario.AbertoEm(1, new TimeOnly(10, 0)));
        Assert.False(horario.AbertoEm(1, new TimeOnly(18, 0)));
        Assert.False(horario.AbertoEm(2, new TimeOnly(10, 0)));
    }

    [Fact]
    public void Loja_DefinirHorarioSemanal_DevePersistirJsonCanonico()
    {
        var loja = CriarLoja();

        loja.DefinirHorarioSemanal(JsonValido);

        Assert.NotNull(loja.HorarioFuncionamentoJson);
        Assert.True(HorarioSemanal.EhValido(loja.HorarioFuncionamentoJson));
    }

    [Fact]
    public void Loja_DefinirHorarioSemanal_ComJsonInvalido_DeveLancar()
    {
        var loja = CriarLoja();

        Assert.Throws<RegraDeNegocioException>(() => loja.DefinirHorarioSemanal("""[{"dia":1,"abertura":"18:00","fechamento":"09:00","ativo":true}]"""));
    }

    [Fact]
    public void AbertoAgora_ComFusoDeSaoPaulo_DeveUsarDiaDaSemanaLocal()
    {
        const string json = """[{"dia":1,"abertura":"09:00","fechamento":"18:00","ativo":true}]""";
        var segundaAsDezDaManhaEmBrasilia = new DateTime(2026, 11, 30, 13, 0, 0, DateTimeKind.Utc);

        Assert.True(HorarioHelper.AbertoAgora(json, segundaAsDezDaManhaEmBrasilia));
        Assert.False(HorarioHelper.AbertoAgora(json, new DateTime(2026, 11, 30, 23, 0, 0, DateTimeKind.Utc)));
        Assert.False(HorarioHelper.AbertoAgora(json, new DateTime(2026, 12, 1, 13, 0, 0, DateTimeKind.Utc)));
    }

    [Fact]
    public void AbertoAgora_ComFormatoAntigo_DeveContinuarFuncionando()
    {
        const string json = """{"abertura":"09:00","fechamento":"18:00"}""";
        var segundaAsDezDaManhaEmBrasilia = new DateTime(2026, 11, 30, 13, 0, 0, DateTimeKind.Utc);

        Assert.True(HorarioHelper.AbertoAgora(json, segundaAsDezDaManhaEmBrasilia));
    }

    [Fact]
    public void ExtrairHorario_ComSemanal_DeveManterCompatibilidadeComCampoUnico()
    {
        const string json = """[{"dia":1,"abertura":"09:00","fechamento":"18:00","ativo":true}]""";
        var segundaAsDezDaManhaEmBrasilia = new DateTime(2026, 11, 30, 13, 0, 0, DateTimeKind.Utc);

        var horario = HorarioHelper.ExtrairHorario(json, segundaAsDezDaManhaEmBrasilia);

        Assert.NotNull(horario);
        Assert.Equal("09:00", horario.Value.Abertura);
        Assert.Equal("18:00", horario.Value.Fechamento);
    }

    private static Loja CriarLoja()
    {
        var ponto = NetTopologySuite.NtsGeometryServices.Instance.CreateGeometryFactory(srid: 4326)
            .CreatePoint(new NetTopologySuite.Geometries.Coordinate(-46.656013, -23.561414));
        return new Loja(Guid.NewGuid(), "Loja Teste", Guid.NewGuid(), "Rua Teste, 1", "01310-100", ponto);
    }
}
