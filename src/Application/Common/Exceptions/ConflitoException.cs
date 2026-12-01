namespace GastronomiaMarketplace.Application.Common.Exceptions;

public sealed class ConflitoException : Exception
{
    public ConflitoException(string message) : base(message) { }
}
