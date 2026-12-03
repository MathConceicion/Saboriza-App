namespace GastronomiaMarketplace.WebAPI.Controllers;

using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using GastronomiaMarketplace.Application.Entregas.Queries.CalcularEntrega;

[ApiController]
[Route("api/entregas")]
public sealed class EntregasController : ControllerBase
{
    private readonly IMediator _mediator;

    public EntregasController(IMediator mediator) => _mediator = mediator;

    [HttpGet("estimar")]
    [AllowAnonymous]
    public async Task<IActionResult> Estimar(
        [FromQuery] Guid lojaId,
        [FromQuery] string? cep = null,
        [FromQuery] double? lat = null,
        [FromQuery] double? lng = null,
        CancellationToken ct = default)
    {
        var result = await _mediator.Send(new CalcularEntregaQuery(lojaId, cep, lat, lng), ct);
        return result.IsSuccess ? Ok(result.Value) : BadRequest(new { error = result.Error });
    }
}
