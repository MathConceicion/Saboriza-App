namespace GastronomiaMarketplace.WebAPI.Controllers;

using System.Text;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using GastronomiaMarketplace.Application.Common.Interfaces;
using GastronomiaMarketplace.Application.SolicitacoesLojas.Queries.ListarSolicitacoesLojas;
using GastronomiaMarketplace.Application.SolicitacoesLojas.Commands.AprovarSolicitacaoLoja;
using GastronomiaMarketplace.Application.SolicitacoesLojas.Commands.RecusarSolicitacaoLoja;
using GastronomiaMarketplace.Application.SolicitacoesLojas.Commands.DefinirEmAnalise;
using GastronomiaMarketplace.Application.Solicitacoes.Queries.ListarSolicitacoesAdmin;
using GastronomiaMarketplace.Application.Solicitacoes.Commands.AprovarSolicitacao;
using GastronomiaMarketplace.Application.Solicitacoes.Commands.RecusarSolicitacao;
using GastronomiaMarketplace.Application.Usuarios.Queries.ListarUsuariosAdmin;
using GastronomiaMarketplace.Application.Usuarios.Commands.BloquearUsuario;
using GastronomiaMarketplace.Application.Usuarios.Commands.DesbloquearUsuario;
using GastronomiaMarketplace.Application.Usuarios.Commands.AlterarPapelUsuario;
using GastronomiaMarketplace.Application.Lojas.Queries.ListarLojasAdmin;
using GastronomiaMarketplace.Application.Lojas.Queries.ObterLojaAdmin;
using GastronomiaMarketplace.Application.Lojas.Queries.ListarLojasDoUsuarioAdmin;
using GastronomiaMarketplace.Application.Lojas.Commands.SuspenderLoja;
using GastronomiaMarketplace.Application.Lojas.Commands.ReativarLoja;
using GastronomiaMarketplace.Application.Lojas.Commands.ExcluirLoja;
using GastronomiaMarketplace.Application.Produtos.Queries.ListarProdutosAdmin;
using GastronomiaMarketplace.Application.Produtos.Commands.DesativarProdutoAdmin;
using GastronomiaMarketplace.Application.Produtos.Commands.AtivarProdutoAdmin;
using GastronomiaMarketplace.Application.Dashboard.Queries.EstatisticasDashboard;
using GastronomiaMarketplace.Application.Dashboard.Queries.CrescimentoDashboard;
using GastronomiaMarketplace.Application.Dashboard.Queries.RankingLojasPedidos;
using GastronomiaMarketplace.Application.Dashboard.Queries.TaxaCancelamento;
using GastronomiaMarketplace.Application.Dashboard.Queries.TaxaAprovacaoLojas;
using GastronomiaMarketplace.Application.Relatorios.Queries.ExportarFaturamento;
using GastronomiaMarketplace.Application.Financeiro.Queries.MetricasRecorrentes;
using GastronomiaMarketplace.Application.Financeiro.Queries.ListarTransacoesAdmin;
using GastronomiaMarketplace.Application.Financeiro.Commands.RecusarPagamentoAdmin;
using GastronomiaMarketplace.Application.Financeiro.Commands.RegistrarReembolso;
using GastronomiaMarketplace.Application.Notificacoes.Queries.ListarNotificacoes;
using GastronomiaMarketplace.Application.Notificacoes.Queries.ContarNaoLidas;
using GastronomiaMarketplace.Application.Notificacoes.Commands.MarcarNotificacaoLida;
using GastronomiaMarketplace.Application.Notificacoes.Commands.EnviarComunicadoGeral;
using GastronomiaMarketplace.Application.Notificacoes.Commands.EnviarNotificacaoLoja;
using GastronomiaMarketplace.Application.Pedidos.Queries.ListarEntregasEmAndamento;
using GastronomiaMarketplace.Domain.Enums;
using GastronomiaMarketplace.Infrastructure.Persistence;

[ApiController]
[Route("api/admin")]
public sealed class AdminController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly IMediator _mediator;
    private readonly ICurrentUser _currentUser;

    public AdminController(AppDbContext db, IMediator mediator, ICurrentUser currentUser)
    {
        _db = db;
        _mediator = mediator;
        _currentUser = currentUser;
    }

    [HttpGet("entregas")]
    [Authorize(Policy = "AdminOnly")]
    public async Task<IActionResult> ListarEntregas(CancellationToken ct)
    {
        return Ok(await _mediator.Send(new ListarEntregasEmAndamentoQuery(), ct));
    }

    [HttpGet("vendedores")]
    [Authorize(Policy = "AdminOnly")]
    public async Task<IActionResult> ListarVendedores([FromQuery] StatusVendedor? status, CancellationToken ct)
    {
        var query = _db.Vendedores.AsNoTracking().AsQueryable();
        if (status.HasValue) query = query.Where(v => v.Status == status.Value);
        var result = await query
            .OrderBy(v => v.CriadoEmUtc)
            .Select(v => new
            {
                vendedorId = v.Id,
                nomeLoja = v.NomeLoja,
                categoriaNome = v.CategoriaLoja.Nome,
                enderecoComercial = v.EnderecoComercial,
                cep = v.Cep,
                telefone = v.Telefone,
                cnpj = v.Cnpj,
                fotoUrl = v.FotoUrl,
                status = v.Status.ToString(),
                criadoEmUtc = v.CriadoEmUtc,
                usuarioEmail = v.Usuario.Email
            })
            .ToListAsync(ct);
        return Ok(result);
    }

    [HttpGet("produtos")]
    [Authorize(Policy = "AdminOnly")]
    public async Task<IActionResult> ListarProdutos([FromQuery] bool? aprovado, CancellationToken ct)
    {
        var query = _db.Produtos.AsNoTracking().AsQueryable();
        if (aprovado.HasValue) query = query.Where(p => p.Aprovado == aprovado.Value);
        var result = await query
            .OrderBy(p => p.CriadoEmUtc)
            .Select(p => new
            {
                produtoId = p.Id,
                lojaId = p.LojaId,
                lojaNome = p.Loja.Nome,
                nome = p.Nome,
                descricao = p.Descricao,
                preco = p.Preco,
                quantidadeEmEstoque = p.QuantidadeEmEstoque,
                ativo = p.Ativo,
                aprovado = p.Aprovado
            })
            .ToListAsync(ct);
        return Ok(result);
    }

    [HttpPatch("vendedores/{vendedorId:guid}/aprovar")]
    [Authorize(Policy = "AdminOnly")]
    public async Task<IActionResult> AprovarVendedor(Guid vendedorId, CancellationToken ct)
    {
        var vendedor = await _db.Vendedores.Include(v => v.CategoriaLoja).FirstOrDefaultAsync(v => v.Id == vendedorId, ct);
        if (vendedor is null) return NotFound(new { error = "Vendedor não encontrado." });
        vendedor.Aprovar();
        var factory = NetTopologySuite.NtsGeometryServices.Instance.CreateGeometryFactory(srid: 4326);
        var point = factory.CreatePoint(new NetTopologySuite.Geometries.Coordinate(vendedor.Longitude, vendedor.Latitude));
        var loja = new Domain.Entities.Loja(vendedor.Id, vendedor.NomeLoja, vendedor.CategoriaLojaId, vendedor.EnderecoComercial, vendedor.Cep, point, vendedor.FotoUrl);
        loja.Aprovar();
        if (!string.IsNullOrWhiteSpace(vendedor.HorarioFuncionamentoJson))
            loja.DefinirHorarioFuncionamentoJson(vendedor.HorarioFuncionamentoJson);
        _db.Lojas.Add(loja);
        await _db.SaveChangesAsync(ct);
        return Ok(new { vendedorId = vendedor.Id, lojaId = loja.Id, status = "Aprovado" });
    }

    [HttpPatch("produtos/{produtoId:guid}/aprovar")]
    [Authorize(Policy = "AdminOnly")]
    public async Task<IActionResult> AprovarProduto(Guid produtoId, CancellationToken ct)
    {
        var produto = await _db.Produtos.FirstOrDefaultAsync(p => p.Id == produtoId, ct);
        if (produto is null) return NotFound(new { error = "Produto não encontrado." });
        produto.Aprovar();
        await _db.SaveChangesAsync(ct);
        return NoContent();
    }

    [HttpPatch("configuracoes/taxa-comissao")]
    [Authorize(Policy = "AdminOnly")]
    public async Task<IActionResult> AtualizarTaxa([FromBody] AtualizarTaxaDto dto, CancellationToken ct)
    {
        if (dto.NovaTaxaPercentual < 0 || dto.NovaTaxaPercentual > 30) return BadRequest(new { error = "Taxa deve estar entre 0 e 30%." });
        var config = await _db.ConfiguracoesGlobais.FirstAsync(ct);
        config.AtualizarTaxa(dto.NovaTaxaPercentual, _currentUser.UserId!.Value);
        await _db.SaveChangesAsync(ct);
        return NoContent();
    }

    [HttpGet("audit-logs")]
    [Authorize(Policy = "AdminOnly")]
    public async Task<IActionResult> ListarAuditLogs([FromQuery] string? entidade, [FromQuery] string? entidadeId, [FromQuery] Guid? usuarioId, CancellationToken ct)
    {
        var query = _db.AuditLogs.AsNoTracking().AsQueryable();
        if (!string.IsNullOrWhiteSpace(entidade)) query = query.Where(a => a.Entidade == entidade);
        if (!string.IsNullOrWhiteSpace(entidadeId)) query = query.Where(a => a.EntidadeId == entidadeId);
        if (usuarioId.HasValue) query = query.Where(a => a.UsuarioId == usuarioId.Value);
        var result = await query.OrderByDescending(a => a.DataUtc).Take(100).ToListAsync(ct);
        return Ok(result);
    }

    [HttpGet("relatorios/faturamento")]
    [Authorize(Policy = "AdminOnly")]
    public async Task<IActionResult> Faturamento([FromQuery] DateTime de, [FromQuery] DateTime ate, CancellationToken ct)
    {
        var baseQuery = _db.Pedidos.AsNoTracking().Where(p => p.Status == Domain.Enums.StatusPedido.Finalizado || p.Status == Domain.Enums.StatusPedido.Entregue).Where(p => p.CriadoEmUtc >= de && p.CriadoEmUtc <= ate).Where(p => p.TaxaComissaoValor != null);
        var valores = await baseQuery.Select(p => new { Bruto = p.ValorBruto.Valor, Comissao = p.TaxaComissaoValor!.Valor, Liquido = p.ValorLiquidoVendedor!.Valor, p.LojaId, LojaNome = p.Loja.Nome }).ToListAsync(ct);
        var totalBruto = valores.Sum(x => x.Bruto);
        var totalComissao = valores.Sum(x => x.Comissao);
        var totalLiquido = valores.Sum(x => x.Liquido);
        var totalPedidos = valores.Count;
        var porLoja = valores.GroupBy(x => new { x.LojaId, x.LojaNome }).Select(g => new { lojaId = g.Key.LojaId, lojaNome = g.Key.LojaNome, bruto = g.Sum(x => x.Bruto), comissao = g.Sum(x => x.Comissao), liquido = g.Sum(x => x.Liquido), qtdPedidos = g.Count() }).OrderByDescending(x => x.bruto).ToList();
        return Ok(new { de, ate, faturamentoBrutoTotal = totalBruto, comissaoTotalRetida = totalComissao, repasseTotalVendedores = totalLiquido, totalPedidos, porLoja });
    }

    [HttpGet("relatorios/faturamento/exportar")]
    [Authorize(Policy = "AdminOnly")]
    public async Task<IActionResult> ExportarFaturamento([FromQuery] DateTime de, [FromQuery] DateTime ate, CancellationToken ct)
    {
        var query = new ExportarFaturamentoQuery(de, ate);
        var result = await _mediator.Send(query, ct);
        if (!result.IsSuccess) return BadRequest(new { error = result.Error });
        return File(
            Encoding.UTF8.GetBytes(result.Value!),
            "text/csv; charset=utf-8",
            $"faturamento-{de:yyyyMMdd}-{ate:yyyyMMdd}.csv");
    }

    [HttpGet("financeiro/metricas")]
    [Authorize(Policy = "AdminOnly")]
    public async Task<IActionResult> MetricasFinanceiras(CancellationToken ct)
    {
        return Ok(await _mediator.Send(new MetricasRecorrentesQuery(), ct));
    }

    [HttpGet("financeiro/transacoes")]
    [Authorize(Policy = "AdminOnly")]
    public async Task<IActionResult> ListarTransacoes(
        [FromQuery] StatusPagamento? status,
        [FromQuery] string? busca,
        [FromQuery] int pagina = 1,
        [FromQuery] int tamanho = 20,
        CancellationToken ct = default)
    {
        var query = new ListarTransacoesAdminQuery(status, busca, pagina, tamanho);
        return Ok(await _mediator.Send(query, ct));
    }

    [HttpPatch("financeiro/pagamentos/{pagamentoId:guid}/recusar")]
    [Authorize(Policy = "AdminOnly")]
    public async Task<IActionResult> RecusarPagamento(Guid pagamentoId, [FromBody] RecusarPagamentoAdminDto dto, CancellationToken ct)
    {
        var cmd = new RecusarPagamentoAdminCommand(pagamentoId, _currentUser.UserId!.Value, dto.Motivo);
        var result = await _mediator.Send(cmd, ct);
        return result.IsSuccess ? NoContent() : BadRequest(new { error = result.Error });
    }

    [HttpPost("financeiro/pagamentos/{pagamentoId:guid}/reembolso")]
    [Authorize(Policy = "AdminOnly")]
    public async Task<IActionResult> RegistrarReembolso(Guid pagamentoId, [FromBody] RegistrarReembolsoDto dto, CancellationToken ct)
    {
        var cmd = new RegistrarReembolsoCommand(pagamentoId, _currentUser.UserId!.Value, dto.Motivo);
        var result = await _mediator.Send(cmd, ct);
        return result.IsSuccess ? NoContent() : BadRequest(new { error = result.Error });
    }

    [HttpGet("solicitacoes-lojas")]
    [Authorize(Policy = "AdminOnly")]
    public async Task<IActionResult> ListarSolicitacoesLojas(
        [FromQuery] string? status,
        [FromQuery] string? busca,
        [FromQuery] int pagina = 1,
        [FromQuery] int tamanho = 20,
        CancellationToken ct = default)
    {
        var query = new ListarSolicitacoesLojasQuery(status, busca, pagina, tamanho);
        var result = await _mediator.Send(query, ct);
        return Ok(result);
    }

    [HttpPatch("solicitacoes-lojas/{vendedorId:guid}/aprovar")]
    [Authorize(Policy = "AdminOnly")]
    public async Task<IActionResult> AprovarSolicitacaoLoja(Guid vendedorId, CancellationToken ct)
    {
        var cmd = new AprovarSolicitacaoLojaCommand(vendedorId, _currentUser.UserId!.Value);
        var result = await _mediator.Send(cmd, ct);
        return result.IsSuccess ? Ok(new { vendedorId = result.Value }) : BadRequest(new { error = result.Error });
    }

    [HttpPatch("solicitacoes-lojas/{vendedorId:guid}/recusar")]
    [Authorize(Policy = "AdminOnly")]
    public async Task<IActionResult> RecusarSolicitacaoLoja(Guid vendedorId, [FromBody] RecusarSolicitacaoDto dto, CancellationToken ct)
    {
        var cmd = new RecusarSolicitacaoLojaCommand(vendedorId, dto.Motivo, _currentUser.UserId!.Value);
        var result = await _mediator.Send(cmd, ct);
        return result.IsSuccess ? NoContent() : BadRequest(new { error = result.Error });
    }

    [HttpPatch("solicitacoes-lojas/{vendedorId:guid}/analise")]
    [Authorize(Policy = "AdminOnly")]
    public async Task<IActionResult> DefinirEmAnaliseSolicitacaoLoja(Guid vendedorId, CancellationToken ct)
    {
        var cmd = new DefinirEmAnaliseCommand(vendedorId, _currentUser.UserId!.Value);
        var result = await _mediator.Send(cmd, ct);
        return result.IsSuccess ? NoContent() : BadRequest(new { error = result.Error });
    }

    [HttpGet("solicitacoes")]
    [Authorize(Policy = "AdminOnly")]
    public async Task<IActionResult> ListarSolicitacoes(
        [FromQuery] StatusSolicitacao? status,
        [FromQuery] TipoSolicitacao? tipo,
        [FromQuery] string? busca,
        [FromQuery] int pagina = 1,
        [FromQuery] int tamanho = 20,
        CancellationToken ct = default)
    {
        var query = new ListarSolicitacoesAdminQuery(status, tipo, busca, pagina, tamanho);
        return Ok(await _mediator.Send(query, ct));
    }

    [HttpPatch("solicitacoes/{solicitacaoId:guid}/aprovar")]
    [Authorize(Policy = "AdminOnly")]
    public async Task<IActionResult> AprovarSolicitacao(Guid solicitacaoId, CancellationToken ct)
    {
        var cmd = new AprovarSolicitacaoCommand(solicitacaoId, _currentUser.UserId!.Value);
        var result = await _mediator.Send(cmd, ct);
        return result.IsSuccess ? NoContent() : BadRequest(new { error = result.Error });
    }

    [HttpPatch("solicitacoes/{solicitacaoId:guid}/recusar")]
    [Authorize(Policy = "AdminOnly")]
    public async Task<IActionResult> RecusarSolicitacao(Guid solicitacaoId, [FromBody] RecusarSolicitacaoDto dto, CancellationToken ct)
    {
        var cmd = new RecusarSolicitacaoCommand(solicitacaoId, _currentUser.UserId!.Value, dto.Motivo);
        var result = await _mediator.Send(cmd, ct);
        return result.IsSuccess ? NoContent() : BadRequest(new { error = result.Error });
    }

    [HttpGet("usuarios")]
    [Authorize(Policy = "AdminOnly")]
    public async Task<IActionResult> ListarUsuariosAdmin(
        [FromQuery] string? busca,
        [FromQuery] string? papel,
        [FromQuery] bool? bloqueado,
        [FromQuery] int pagina = 1,
        [FromQuery] int tamanho = 20,
        CancellationToken ct = default)
    {
        var query = new ListarUsuariosAdminQuery(busca, papel, bloqueado, pagina, tamanho);
        var result = await _mediator.Send(query, ct);
        return Ok(result);
    }

    [HttpGet("usuarios/{usuarioId:guid}/lojas")]
    [Authorize(Policy = "AdminOnly")]
    public async Task<IActionResult> ListarLojasDoUsuario(Guid usuarioId, CancellationToken ct)
    {
        var query = new ListarLojasDoUsuarioAdminQuery(usuarioId);
        var result = await _mediator.Send(query, ct);
        return result.IsSuccess ? Ok(result.Value) : NotFound(new { error = result.Error });
    }

    [HttpPatch("usuarios/{usuarioId:guid}/bloquear")]
    [Authorize(Policy = "AdminOnly")]
    public async Task<IActionResult> BloquearUsuario(Guid usuarioId, [FromBody] BloquearUsuarioDto dto, CancellationToken ct)
    {
        var cmd = new BloquearUsuarioCommand(usuarioId, _currentUser.UserId!.Value, dto.Motivo);
        var result = await _mediator.Send(cmd, ct);
        return result.IsSuccess ? NoContent() : BadRequest(new { error = result.Error });
    }

    [HttpPatch("usuarios/{usuarioId:guid}/papel")]
    [Authorize(Policy = "AdminOnly")]
    public async Task<IActionResult> AlterarPapel(Guid usuarioId, [FromBody] AlterarPapelDto dto, CancellationToken ct)
    {
        var cmd = new AlterarPapelUsuarioCommand(usuarioId, dto.Papel, _currentUser.UserId!.Value);
        var result = await _mediator.Send(cmd, ct);
        return result.IsSuccess ? NoContent() : BadRequest(new { error = result.Error });
    }

    [HttpPatch("usuarios/{usuarioId:guid}/desbloquear")]
    [Authorize(Policy = "AdminOnly")]
    public async Task<IActionResult> DesbloquearUsuario(Guid usuarioId, CancellationToken ct)
    {
        var cmd = new DesbloquearUsuarioCommand(usuarioId, _currentUser.UserId!.Value);
        var result = await _mediator.Send(cmd, ct);
        return result.IsSuccess ? NoContent() : BadRequest(new { error = result.Error });
    }

    [HttpGet("lojas")]
    [Authorize(Policy = "AdminOnly")]
    public async Task<IActionResult> ListarLojasAdmin(
        [FromQuery] string? busca,
        [FromQuery] bool? ativo,
        [FromQuery] bool? aprovado,
        [FromQuery] int pagina = 1,
        [FromQuery] int tamanho = 20,
        CancellationToken ct = default)
    {
        var query = new ListarLojasAdminQuery(busca, ativo, aprovado, pagina, tamanho);
        var result = await _mediator.Send(query, ct);
        return Ok(result);
    }

    [HttpGet("lojas/{lojaId:guid}")]
    [Authorize(Policy = "AdminOnly")]
    public async Task<IActionResult> ObterLojaAdmin(Guid lojaId, CancellationToken ct)
    {
        var query = new ObterLojaAdminQuery(lojaId);
        var result = await _mediator.Send(query, ct);
        return result.IsSuccess ? Ok(result.Value) : NotFound(new { error = result.Error });
    }

    [HttpDelete("lojas/{lojaId:guid}")]
    [Authorize(Policy = "AdminOnly")]
    public async Task<IActionResult> ExcluirLoja(Guid lojaId, CancellationToken ct)
    {
        var cmd = new ExcluirLojaCommand(lojaId, _currentUser.UserId!.Value);
        var result = await _mediator.Send(cmd, ct);
        return result.IsSuccess ? NoContent() : BadRequest(new { error = result.Error });
    }

    [HttpPatch("lojas/{lojaId:guid}/suspender")]
    [Authorize(Policy = "AdminOnly")]
    public async Task<IActionResult> SuspenderLoja(Guid lojaId, CancellationToken ct)
    {
        var cmd = new SuspenderLojaCommand(lojaId, _currentUser.UserId!.Value);
        var result = await _mediator.Send(cmd, ct);
        return result.IsSuccess ? NoContent() : BadRequest(new { error = result.Error });
    }

    [HttpPatch("lojas/{lojaId:guid}/reativar")]
    [Authorize(Policy = "AdminOnly")]
    public async Task<IActionResult> ReativarLoja(Guid lojaId, CancellationToken ct)
    {
        var cmd = new ReativarLojaCommand(lojaId, _currentUser.UserId!.Value);
        var result = await _mediator.Send(cmd, ct);
        return result.IsSuccess ? NoContent() : BadRequest(new { error = result.Error });
    }

    [HttpGet("produtos-admin")]
    [Authorize(Policy = "AdminOnly")]
    public async Task<IActionResult> ListarProdutosAdmin(
        [FromQuery] string? busca,
        [FromQuery] Guid? lojaId,
        [FromQuery] bool? ativo,
        [FromQuery] bool? aprovado,
        [FromQuery] int pagina = 1,
        [FromQuery] int tamanho = 20,
        CancellationToken ct = default)
    {
        var query = new ListarProdutosAdminQuery(busca, lojaId, ativo, aprovado, pagina, tamanho);
        var result = await _mediator.Send(query, ct);
        return Ok(result);
    }

    [HttpPatch("produtos-admin/{produtoId:guid}/desativar")]
    [Authorize(Policy = "AdminOnly")]
    public async Task<IActionResult> DesativarProdutoAdmin(Guid produtoId, CancellationToken ct)
    {
        var cmd = new DesativarProdutoAdminCommand(produtoId, _currentUser.UserId!.Value);
        var result = await _mediator.Send(cmd, ct);
        return result.IsSuccess ? NoContent() : BadRequest(new { error = result.Error });
    }

    [HttpPatch("produtos-admin/{produtoId:guid}/ativar")]
    [Authorize(Policy = "AdminOnly")]
    public async Task<IActionResult> AtivarProdutoAdmin(Guid produtoId, CancellationToken ct)
    {
        var cmd = new AtivarProdutoAdminCommand(produtoId, _currentUser.UserId!.Value);
        var result = await _mediator.Send(cmd, ct);
        return result.IsSuccess ? NoContent() : BadRequest(new { error = result.Error });
    }

    [HttpGet("dashboard/estatisticas")]
    [Authorize(Policy = "AdminOnly")]
    public async Task<IActionResult> EstatisticasDashboard(CancellationToken ct)
    {
        var query = new EstatisticasDashboardQuery();
        var result = await _mediator.Send(query, ct);
        return Ok(result);
    }

    [HttpGet("dashboard/crescimento")]
    [Authorize(Policy = "AdminOnly")]
    public async Task<IActionResult> CrescimentoDashboard([FromQuery] int meses = 6, CancellationToken ct = default)
    {
        var query = new CrescimentoDashboardQuery(meses);
        var result = await _mediator.Send(query, ct);
        return Ok(result);
    }

    [HttpGet("dashboard/lojas-mais-utilizadas")]
    [Authorize(Policy = "AdminOnly")]
    public async Task<IActionResult> LojasMaisUtilizadas(
        [FromQuery] int quantidade = 5,
        [FromQuery] DateTime? de = null,
        [FromQuery] DateTime? ate = null,
        CancellationToken ct = default)
    {
        return Ok(await _mediator.Send(new RankingLojasPedidosQuery(quantidade, de, ate), ct));
    }

    [HttpGet("dashboard/taxa-aprovacao-lojas")]
    [Authorize(Policy = "AdminOnly")]
    public async Task<IActionResult> TaxaAprovacaoLojas(CancellationToken ct)
    {
        return Ok(await _mediator.Send(new TaxaAprovacaoLojasQuery(), ct));
    }

    [HttpGet("financeiro/taxa-cancelamento")]
    [Authorize(Policy = "AdminOnly")]
    public async Task<IActionResult> TaxaCancelamento(
        [FromQuery] DateTime? de = null,
        [FromQuery] DateTime? ate = null,
        CancellationToken ct = default)
    {
        return Ok(await _mediator.Send(new TaxaCancelamentoQuery(de, ate), ct));
    }

    [HttpPost("notificacoes/comunicado-geral")]
    [Authorize(Policy = "AdminOnly")]
    public async Task<IActionResult> EnviarComunicadoGeral([FromBody] EnviarComunicadoDto dto, CancellationToken ct)
    {
        var cmd = new EnviarComunicadoGeralCommand(
            dto.Titulo,
            dto.Mensagem,
            dto.Url,
            _currentUser.UserId!.Value
        );
        var result = await _mediator.Send(cmd, ct);
        return result.IsSuccess
            ? Ok(new { destinatarios = result.Value })
            : BadRequest(new { error = result.Error });
    }

    [HttpPost("notificacoes/loja/{lojaId:guid}")]
    [Authorize(Policy = "AdminOnly")]
    public async Task<IActionResult> EnviarNotificacaoLoja(Guid lojaId, [FromBody] EnviarComunicadoDto dto, CancellationToken ct)
    {
        var cmd = new EnviarNotificacaoLojaCommand(
            lojaId,
            dto.Titulo,
            dto.Mensagem,
            dto.Url,
            _currentUser.UserId!.Value
        );
        var result = await _mediator.Send(cmd, ct);
        return result.IsSuccess
            ? Ok(new { usuarioId = result.Value })
            : BadRequest(new { error = result.Error });
    }

    [HttpGet("notificacoes")]
    [Authorize(Policy = "AdminOnly")]
    public async Task<IActionResult> ListarNotificacoes(
        [FromQuery] bool? apenasNaoLidas,
        [FromQuery] int pagina = 1,
        [FromQuery] int tamanho = 20,
        CancellationToken ct = default)
    {
        var usuarioId = _currentUser.UserId!.Value;
        var query = new ListarNotificacoesQuery(usuarioId, apenasNaoLidas, pagina, tamanho);
        var result = await _mediator.Send(query, ct);
        return Ok(result);
    }

    [HttpGet("notificacoes/contar-nao-lidas")]
    [Authorize(Policy = "AdminOnly")]
    public async Task<IActionResult> ContarNaoLidas(CancellationToken ct)
    {
        var usuarioId = _currentUser.UserId!.Value;
        var query = new ContarNaoLidasQuery(usuarioId);
        var result = await _mediator.Send(query, ct);
        return result.IsSuccess ? Ok(new { naoLidas = result.Value }) : BadRequest(new { error = result.Error });
    }

    [HttpPatch("notificacoes/{notificacaoId:guid}/ler")]
    [Authorize(Policy = "AdminOnly")]
    public async Task<IActionResult> MarcarNotificacaoLida(Guid notificacaoId, CancellationToken ct)
    {
        var usuarioId = _currentUser.UserId!.Value;
        var cmd = new MarcarNotificacaoLidaCommand(notificacaoId, usuarioId);
        var result = await _mediator.Send(cmd, ct);
        return result.IsSuccess ? NoContent() : BadRequest(new { error = result.Error });
    }
}

public sealed record AtualizarTaxaDto(decimal NovaTaxaPercentual);
public sealed record RecusarSolicitacaoDto(string Motivo);
public sealed record BloquearUsuarioDto(string Motivo);
public sealed record AlterarPapelDto(PapelUsuario Papel);
public sealed record RecusarPagamentoAdminDto(string Motivo);
public sealed record RegistrarReembolsoDto(string Motivo);
public sealed record EnviarComunicadoDto(string Titulo, string Mensagem, string? Url);

