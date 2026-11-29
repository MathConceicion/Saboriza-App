namespace GastronomiaMarketplace.Tests.Pedidos;

using System;
using GastronomiaMarketplace.Application.Common.Interfaces;

public sealed class TestClock : IClock
{
    public DateTime UtcNow => DateTime.UtcNow;
}
