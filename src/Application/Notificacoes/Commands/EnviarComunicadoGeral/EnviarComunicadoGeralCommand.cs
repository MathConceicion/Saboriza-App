namespace GastronomiaMarketplace.Application.Notificacoes.Commands.EnviarComunicadoGeral;

using MediatR;
using GastronomiaMarketplace.Application.Common.Models;

public sealed record EnviarComunicadoGeralCommand(
    string Titulo,
    string Mensagem,
    string? Url,
    Guid AtorUsuarioId
) : IRequest<Result<int>>;
