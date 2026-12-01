namespace GastronomiaMarketplace.Tests.Vendedores;

using System;
using GastronomiaMarketplace.Application.Vendedores.Commands.DefinirHorarioSemanal;
using Xunit;

public sealed class DefinirHorarioSemanalValidatorTests
{
    private readonly DefinirHorarioSemanalCommandValidator _validador = new();

    private static DefinirHorarioSemanalCommand Comando(string json) =>
        new(Guid.NewGuid(), Guid.NewGuid(), Guid.NewGuid(), false, json);

    [Fact]
    public void Validar_ComJsonValido_NaoDeveRetornarErros()
    {
        var resultado = _validador.Validate(Comando("""[{"dia":1,"abertura":"09:00","fechamento":"18:00","ativo":true}]"""));

        Assert.True(resultado.IsValid);
    }

    [Fact]
    public void Validar_ComDiasDuplicados_DeveRetornarErro()
    {
        var resultado = _validador.Validate(Comando("""[{"dia":1,"abertura":"09:00","fechamento":"18:00","ativo":true},{"dia":1,"abertura":"10:00","fechamento":"14:00","ativo":true}]"""));

        Assert.Contains(resultado.Errors, erro => erro.PropertyName == "HorariosJson");
    }

    [Fact]
    public void Validar_ComHorarioInvalido_DeveRetornarErro()
    {
        var resultado = _validador.Validate(Comando("""[{"dia":1,"abertura":"09:00","fechamento":"09:00","ativo":true}]"""));

        Assert.Contains(resultado.Errors, erro => erro.PropertyName == "HorariosJson");
    }

    [Fact]
    public void Validar_ComPayloadGrande_DeveRetornarErro()
    {
        var json = "[" + new string(' ', 4097) + "]";

        var resultado = _validador.Validate(Comando(json));

        Assert.Contains(resultado.Errors, erro => erro.PropertyName == "HorariosJson");
    }

    [Fact]
    public void Validar_SemVendorIdENaoSendoAdmin_DeveRetornarErroDeAutorizacao()
    {
        var comando = new DefinirHorarioSemanalCommand(Guid.NewGuid(), Guid.NewGuid(), null, false, "[]");

        var resultado = _validador.Validate(comando);

        Assert.Contains(resultado.Errors, erro => erro.PropertyName == "Autorização");
    }
}
