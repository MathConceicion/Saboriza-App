namespace GastronomiaMarketplace.Tests.Domain;

using System;
using GastronomiaMarketplace.Domain.Exceptions;
using GastronomiaMarketplace.Domain.ValueObjects;
using Xunit;

public sealed class DinheiroTests
{
    [Fact]
    public void Construtor_DeveArredondarAwayFromZero()
    {
        var dinheiro = new Dinheiro(10.005m, "brl");

        Assert.Equal(10.01m, dinheiro.Valor);
        Assert.Equal("BRL", dinheiro.Moeda);
    }

    [Fact]
    public void Construtor_ComValorNegativo_DeveLancar()
    {
        Assert.Throws<ArgumentException>(() => new Dinheiro(-1m, "BRL"));
    }

    [Fact]
    public void Somar_ComMoedaDiferente_DeveLancar()
    {
        var brl = new Dinheiro(10m, "BRL");
        var usd = new Dinheiro(10m, "USD");

        Assert.Throws<InvalidOperationException>(() => brl.Somar(usd));
    }

    [Fact]
    public void Somar_DevePreservarInvariante()
    {
        var total = Dinheiro.Zero("BRL")
            .Somar(new Dinheiro(59.90m, "BRL"))
            .Somar(new Dinheiro(15m, "BRL"));

        Assert.Equal(74.90m, total.Valor);
    }
}
