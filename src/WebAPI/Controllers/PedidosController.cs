namespace GastronomiaMarketplace.WebAPI.Controllers;

using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using GastronomiaMarketplace.Application.Common.Interfaces;
using GastronomiaMarketplace.Application.Pedidos.Commands.AprovarPedido;
using GastronomiaMarketplace.Application.Pedidos.Commands.CriarPedido;
using GastronomiaMarketplace.Application.Pedidos.Commands.GerenciarEntrega;
using GastronomiaMarketplace.Application.Pedidos.Queries.AcompanharPedido;
using GastronomiaMarketplace.Application.Pedidos.Commands.RecusarPedido;
using GastronomiaMarketplace.Application.Pedidos.Commands.CancelarPedido;
using GastronomiaMarketplace.Application.Pedidos.Commands.SimularPagamentoPix;
using GastronomiaMarketplace.Application.Pedidos.Queries.ListarMeusPedidos;
using GastronomiaMarketplace.Domain.Enums;
using GastronomiaMarketplace.Infrastructure.Persistence;

[ApiController]
[Route("api/pedidos")]
public sealed class PedidosController : ControllerBase
{
    private readonly IMediator _mediator;
    private readonly ICurrentUser _currentUser;
    private readonly AppDbContext _db;
    private readonly IAuthorizationService _auth;

    public PedidosController(IMediator mediator, ICurrentUser currentUser, AppDbContext db, IAuthorizationService auth)
    {
        _mediator = mediator;
        _currentUser = currentUser;
        _db = db;
        _auth = auth;
    }

    [HttpPost]
    [Authorize]
    public async Task<IActionResult> Criar([FromBody] CriarPedidoDto dto, CancellationToken ct)
    {
        if (!Enum.TryParse(dto.Modalidade, true, out ModalidadeEntrega modalidade))
            return BadRequest(new { error = "Modalidade inválida. Use Entrega ou Retirada." });
        var cmd = new CriarPedidoCommand(
            _currentUser.UserId!.Value,
            dto.LojaId,
            dto.Itens.Select(i => new CriarPedidoItemDto(i.ProdutoId, i.Quantidade)).ToList(),
            modalidade,
            dto.TaxaEntrega ?? 0m,
            dto.EtaMinutos ?? 0,
            dto.DistanciaKm ?? 0,
            dto.Cep,
            dto.Latitude,
            dto.Longitude);
        var result = await _mediator.Send(cmd, ct);
        return result.IsSuccess ? Ok(new { pedidoId = result.Value }) : BadRequest(new { error = result.Error });
    }

    [HttpGet("meus")]
    [Authorize]
    public async Task<IActionResult> Meus(CancellationToken ct)
    {
        var result = await _mediator.Send(new ListarMeusPedidosQuery(_currentUser.UserId!.Value), ct);
        return Ok(result);
    }

    [HttpGet("{id:guid}/acompanhamento")]
    [Authorize]
    public async Task<IActionResult> Acompanhamento(Guid id, CancellationToken ct)
    {
        var query = new AcompanharPedidoQuery(
            id,
            _currentUser.UserId!.Value,
            _currentUser.VendorId,
            _currentUser.IsAdmin);
        var result = await _mediator.Send(query, ct);
        return result.IsSuccess ? Ok(result.Value) : BadRequest(new { error = result.Error });
    }

    [HttpPost("{id:guid}/aprovar")]
    [Authorize(Policy = "VendedorAprovado")]
    public async Task<IActionResult> Aprovar(Guid id, CancellationToken ct)
    {
        if (!await PodeGerenciarPedidoAsync(id, ct)) return Forbid();
        var cmd = new AprovarPedidoCommand(
            PedidoId: id,
            AtorUsuarioId: _currentUser.UserId!.Value,
            AtorVendorId: _currentUser.VendorId,
            IsAdmin: _currentUser.IsAdmin
        );
        var result = await _mediator.Send(cmd, ct);
        return result.IsSuccess
            ? Ok(new { pedidoId = result.Value, status = "EmPreparo" })
            : BadRequest(new { error = result.Error });
    }

    [HttpPost("{id:guid}/recusar")]
    [Authorize(Policy = "VendedorAprovado")]
    public async Task<IActionResult> Recusar(Guid id, [FromBody] RecusarPedidoDto dto, CancellationToken ct)
    {
        if (!await PodeGerenciarPedidoAsync(id, ct)) return Forbid();
        var cmd = new RecusarPedidoCommand(
            PedidoId: id,
            AtorUsuarioId: _currentUser.UserId!.Value,
            AtorVendorId: _currentUser.VendorId,
            IsAdmin: _currentUser.IsAdmin,
            Motivo: dto.Motivo
        );
        var result = await _mediator.Send(cmd, ct);
        return result.IsSuccess
            ? Ok(new { pedidoId = result.Value, status = "Cancelado" })
            : BadRequest(new { error = result.Error });
    }

    [HttpPost("{id:guid}/cancelar")]
    [Authorize]
    public async Task<IActionResult> Cancelar(Guid id, [FromBody] CancelarPedidoDto dto, CancellationToken ct)
    {
        var cmd = new CancelarPedidoCommand(
            id,
            _currentUser.UserId!.Value,
            _currentUser.VendorId,
            _currentUser.IsAdmin,
            dto.Motivo);
        var result = await _mediator.Send(cmd, ct);
        return result.IsSuccess ? NoContent() : BadRequest(new { error = result.Error });
    }

    [HttpPost("{id:guid}/saiu-para-entrega")]
    [Authorize(Policy = "VendedorAprovado")]
    public async Task<IActionResult> SaiuParaEntrega(Guid id, CancellationToken ct)
    {
        if (!await PodeGerenciarPedidoAsync(id, ct)) return Forbid();
        var cmd = new SaiuParaEntregaCommand(id, _currentUser.UserId!.Value, _currentUser.VendorId, _currentUser.IsAdmin);
        var result = await _mediator.Send(cmd, ct);
        return result.IsSuccess
            ? Ok(new { pedidoId = result.Value, status = "EmEntrega" })
            : BadRequest(new { error = result.Error });
    }

    [HttpPost("{id:guid}/confirmar-entrega")]
    [Authorize(Policy = "VendedorAprovado")]
    public async Task<IActionResult> ConfirmarEntrega(Guid id, [FromBody] ConfirmarEntregaDto dto, CancellationToken ct)
    {
        if (!await PodeGerenciarPedidoAsync(id, ct)) return Forbid();
        var cmd = new ConfirmarEntregaCommand(id, dto.Codigo, _currentUser.UserId!.Value, _currentUser.VendorId, _currentUser.IsAdmin);
        var result = await _mediator.Send(cmd, ct);
        return result.IsSuccess
            ? Ok(new { pedidoId = result.Value, status = "Entregue" })
            : BadRequest(new { error = result.Error });
    }

    [HttpPost("{pedidoId:guid}/simular-pix")]
    [Authorize]
    [EnableRateLimiting("pix")]
    public async Task<IActionResult> SimularPix(Guid pedidoId, CancellationToken ct)
    {
        var cmd = new SimularPagamentoPixCommand(pedidoId, _currentUser.UserId!.Value);
        var result = await _mediator.Send(cmd, ct);
        return result.IsSuccess ? Ok(result.Value) : BadRequest(new { error = result.Error });
    }

    private async Task<bool> PodeGerenciarPedidoAsync(Guid pedidoId, CancellationToken ct)
    {
        var pedidoResource = await _db.Pedidos.AsNoTracking()
            .Where(p => p.Id == pedidoId)
            .Select(p => new Policies.PedidoResource(p.Id, p.Loja.VendedorId))
            .FirstOrDefaultAsync(ct);
        if (pedidoResource is null) return false;
        var authResult = await _auth.AuthorizeAsync(User, pedidoResource, "VendorOwnerOrAdmin");
        return authResult.Succeeded;
    }
}

public sealed record CriarPedidoDto(
    Guid LojaId,
    List<CriarPedidoItemInput> Itens,
    string? Modalidade = null,
    decimal? TaxaEntrega = null,
    int? EtaMinutos = null,
    double? DistanciaKm = null,
    string? Cep = null,
    double? Latitude = null,
    double? Longitude = null);
public sealed record CriarPedidoItemInput(Guid ProdutoId, int Quantidade);
public sealed record RecusarPedidoDto(string? Motivo);
public sealed record CancelarPedidoDto(string? Motivo);
public sealed record ConfirmarEntregaDto(string? Codigo);
