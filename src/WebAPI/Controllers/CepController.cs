namespace GastronomiaMarketplace.WebAPI.Controllers;

using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using GastronomiaMarketplace.Application.Cep.Queries.ConsultarCep;

[ApiController]
[Route("api/cep")]
public sealed class CepController : ControllerBase
{
    private readonly IMediator _mediator;

    public CepController(IMediator mediator) => _mediator = mediator;

    [HttpGet]
    [AllowAnonymous]
    public async Task<IActionResult> Consultar([FromQuery] string cep, CancellationToken ct)
    {
        var result = await _mediator.Send(new ConsultarCepQuery(cep), ct);
        return result.IsSuccess
            ? Ok(result.Value)
            : BadRequest(new { error = result.Error });
    }
}
