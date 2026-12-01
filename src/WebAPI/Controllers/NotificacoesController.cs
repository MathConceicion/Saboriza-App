namespace GastronomiaMarketplace.WebAPI.Controllers;

using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using GastronomiaMarketplace.Application.Common.Interfaces;
using GastronomiaMarketplace.Application.Notificacoes.Queries.ListarNotificacoes;
using GastronomiaMarketplace.Application.Notificacoes.Queries.ContarNaoLidas;
using GastronomiaMarketplace.Application.Notificacoes.Commands.MarcarNotificacaoLida;
using GastronomiaMarketplace.Application.Notificacoes.Commands.MarcarTodasNotificacoesLidas;

[ApiController]
[Route("api/notificacoes")]
public sealed class NotificacoesController : ControllerBase
{
    private readonly IMediator _mediator;
    private readonly ICurrentUser _currentUser;

    public NotificacoesController(IMediator mediator, ICurrentUser currentUser)
    {
        _mediator = mediator;
        _currentUser = currentUser;
    }

    [HttpGet]
    [Authorize]
    public async Task<IActionResult> Listar(
        [FromQuery] bool? apenasNaoLidas,
        [FromQuery] int pagina = 1,
        [FromQuery] int tamanho = 20,
        CancellationToken ct = default)
    {
        var usuarioId = _currentUser.UserId!.Value;
        return Ok(await _mediator.Send(new ListarNotificacoesQuery(usuarioId, apenasNaoLidas, pagina, tamanho), ct));
    }

    [HttpGet("contar-nao-lidas")]
    [Authorize]
    public async Task<IActionResult> ContarNaoLidas(CancellationToken ct)
    {
        var usuarioId = _currentUser.UserId!.Value;
        var result = await _mediator.Send(new ContarNaoLidasQuery(usuarioId), ct);
        return result.IsSuccess
            ? Ok(new { naoLidas = result.Value })
            : BadRequest(new { error = result.Error });
    }

    [HttpPatch("ler-todas")]
    [Authorize]
    public async Task<IActionResult> MarcarTodasLidas(CancellationToken ct)
    {
        var cmd = new MarcarTodasNotificacoesLidasCommand(_currentUser.UserId!.Value);
        var result = await _mediator.Send(cmd, ct);
        return result.IsSuccess
            ? Ok(new { marcadas = result.Value })
            : BadRequest(new { error = result.Error });
    }

    [HttpPatch("{notificacaoId:guid}/ler")]
    [Authorize]
    public async Task<IActionResult> MarcarLida(Guid notificacaoId, CancellationToken ct)
    {
        var cmd = new MarcarNotificacaoLidaCommand(notificacaoId, _currentUser.UserId!.Value);
        var result = await _mediator.Send(cmd, ct);
        return result.IsSuccess ? NoContent() : BadRequest(new { error = result.Error });
    }
}
