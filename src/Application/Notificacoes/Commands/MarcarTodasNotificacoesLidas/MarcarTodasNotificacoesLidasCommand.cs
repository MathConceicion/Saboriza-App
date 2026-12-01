namespace GastronomiaMarketplace.Application.Notificacoes.Commands.MarcarTodasNotificacoesLidas;

using MediatR;
using GastronomiaMarketplace.Application.Common.Models;

public sealed record MarcarTodasNotificacoesLidasCommand(Guid UsuarioId) : IRequest<Result<int>>;
