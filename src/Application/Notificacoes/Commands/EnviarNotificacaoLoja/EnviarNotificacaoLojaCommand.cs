namespace GastronomiaMarketplace.Application.Notificacoes.Commands.EnviarNotificacaoLoja;

using MediatR;
using GastronomiaMarketplace.Application.Common.Models;

public sealed record EnviarNotificacaoLojaCommand(
    Guid LojaId,
    string Titulo,
    string Mensagem,
    string? Url,
    Guid AtorUsuarioId
) : IRequest<Result<Guid>>;
