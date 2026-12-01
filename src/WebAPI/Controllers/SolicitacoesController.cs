namespace GastronomiaMarketplace.WebAPI.Controllers;

using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using GastronomiaMarketplace.Application.Common.Interfaces;
using GastronomiaMarketplace.Application.Solicitacoes.Commands.CriarSolicitacao;
using GastronomiaMarketplace.Application.Solicitacoes.Queries.ListarMinhasSolicitacoes;
using GastronomiaMarketplace.Domain.Enums;

[ApiController]
[Route("api/solicitacoes")]
public sealed class SolicitacoesController : ControllerBase
{
    private readonly IMediator _mediator;
    private readonly ICurrentUser _currentUser;

    public SolicitacoesController(IMediator mediator, ICurrentUser currentUser)
    {
        _mediator = mediator;
        _currentUser = currentUser;
    }

    [HttpGet]
    [Authorize]
    public async Task<IActionResult> Listar(
        [FromQuery] StatusSolicitacao? status,
        [FromQuery] int pagina = 1,
        [FromQuery] int tamanho = 20,
        CancellationToken ct = default)
    {
        var query = new ListarMinhasSolicitacoesQuery(_currentUser.UserId!.Value, status, pagina, tamanho);
        return Ok(await _mediator.Send(query, ct));
    }

    [HttpPost]
    [Authorize]
    public async Task<IActionResult> Criar([FromBody] CriarSolicitacaoDto dto, CancellationToken ct)
    {
        var cmd = new CriarSolicitacaoCommand(
            _currentUser.UserId!.Value,
            dto.Tipo,
            dto.Titulo,
            dto.Descricao,
            dto.DadosAlteradosJson);
        var result = await _mediator.Send(cmd, ct);
        return result.IsSuccess
            ? Ok(new { solicitacaoId = result.Value })
            : BadRequest(new { error = result.Error });
    }
}

public sealed record CriarSolicitacaoDto(TipoSolicitacao Tipo, string Titulo, string Descricao, string? DadosAlteradosJson);
