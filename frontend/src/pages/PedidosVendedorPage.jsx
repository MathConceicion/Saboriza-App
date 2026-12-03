import { useEffect, useState } from "react"
import PropTypes from "prop-types"
import { Link } from "react-router-dom"
import { pedidosService } from "../services/pedidos.service"
import { entregasService } from "../services/entregas.service"
import { agendaService } from "../services/agenda.service"
import { useUi } from "../context/UiContext"
import { Button } from "../components/ui/Button"
import { Badge } from "../components/ui/Badge"
import { Skeleton } from "../components/ui/Skeleton"
import { EmptyState } from "../components/ui/EmptyState"
import { Sheet } from "../components/ui/Sheet"
import { Modal } from "../components/ui/Modal"
import { formatPreco, formatDataHora } from "../lib/formatters"
import { mensagemPorStatus } from "../lib/apiErrors"

const abas = [
  { id: "aprovar", titulo: "A aprovar" },
  { id: "entregas", titulo: "Entregas" },
  { id: "historico", titulo: "Histórico" },
]

const statusOpcoes = ["Todos", "EmPreparo", "ProntoParaRetirada", "Finalizado"]

const statusMeta = {
  EmPreparo: { tone: "warning", rotulo: "Em preparo" },
  ProntoParaRetirada: { tone: "info", rotulo: "Pronto p/ retirada" },
  Finalizado: { tone: "success", rotulo: "Finalizado" },
}

function formatoDia(d) {
  return d.toISOString().slice(0, 10)
}

export default function PedidosVendedorPage() {
  const [aba, setAba] = useState("aprovar")
  const [entregas, setEntregas] = useState([])
  const [carregandoEntregas, setCarregandoEntregas] = useState(false)

  useEffect(() => {
    if (aba !== "entregas") return undefined
    let ativo = true
    setCarregandoEntregas(true)
    entregasService
      .listarDaLoja()
      .then((r) => { if (ativo) setEntregas(r ?? []) })
      .catch(() => { if (ativo) setEntregas([]) })
      .finally(() => { if (ativo) setCarregandoEntregas(false) })
    return () => { ativo = false }
  }, [aba])

  return (
    <div>
      <h1 className="font-display text-xl font-bold sm:text-2xl">Pedidos</h1>
      <p className="text-sm text-neutral-600 mt-1">Aprove novos pedidos e consulte o histórico com valores.</p>
      <div className="mt-6 mb-8 flex gap-4 overflow-x-auto border-b border-neutral-200 [overscroll-behavior-x:contain] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-6">
        {abas.map((a) => (
          <button
            key={a.id}
            type="button"
            onClick={() => setAba(a.id)}
            className={["pb-2 text-sm font-semibold", aba === a.id ? "text-primary border-b-2 border-primary" : "text-neutral-400"].join(" ")}
          >
            {a.titulo}
          </button>
        ))}
      </div>
      {aba === "aprovar" ? <AbaAprovar /> : null}
      {aba === "entregas" ? <AbaEntregas itens={entregas} carregando={carregandoEntregas} /> : null}
      {aba === "historico" ? <AbaHistorico /> : null}
    </div>
  )
}

function AbaAprovar() {
  const { showToast } = useUi()
  const [pendentes, setPendentes] = useState([])
  const [loading, setLoading] = useState(true)
  const [erro, setErro] = useState(null)
  const [aprovandoId, setAprovandoId] = useState(null)
  const [pedidoRecusa, setPedidoRecusa] = useState(null)
  const [motivoRecusa, setMotivoRecusa] = useState("")
  const [recusandoId, setRecusandoId] = useState(null)

  function carregar() {
    setLoading(true)
    setErro(null)
    pedidosService
      .listarPendentes()
      .then((r) => setPendentes(r.items ?? r ?? []))
      .catch((e) => {
        setPendentes([])
        setErro(mensagemPorStatus(e, "Não foi possível carregar os pedidos."))
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    carregar()
  }, [])

  async function handleAprovar(pedidoId) {
    setAprovandoId(pedidoId)
    try {
      await pedidosService.aprovar(pedidoId)
      showToast("Pedido aprovado e enviado à agenda", "success")
      carregar()
    } catch (e) {
      showToast(mensagemPorStatus(e, "Não foi possível aprovar."), "danger")
    } finally {
      setAprovandoId(null)
    }
  }

  function abrirRecusa(pedido) {
    setPedidoRecusa(pedido)
    setMotivoRecusa("")
  }

  function fecharRecusa() {
    if (recusandoId) return
    setPedidoRecusa(null)
    setMotivoRecusa("")
  }

  async function handleRecusar() {
    if (!pedidoRecusa) return
    setRecusandoId(pedidoRecusa.pedidoId)
    try {
      await pedidosService.recusar(pedidoRecusa.pedidoId, motivoRecusa.trim())
      showToast("Pedido recusado", "success")
      setPedidoRecusa(null)
      setMotivoRecusa("")
      carregar()
    } catch (e) {
      showToast(mensagemPorStatus(e, "Não foi possível recusar."), "danger")
    } finally {
      setRecusandoId(null)
    }
  }

  if (loading) return <Skeleton variant="card" />
  if (erro) {
    return (
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-danger bg-danger/10 p-3 text-sm">
        <span className="min-w-0 flex-1">{erro}</span>
        <Button size="sm" variant="ghost" onClick={carregar}>Tentar novamente</Button>
      </div>
    )
  }
  if (pendentes.length === 0) return <EmptyState titulo="Nenhum pedido pendente" descricao="Novos pedidos dos clientes aparecem aqui." />
  return (
    <>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {pendentes.map((p) => (
          <div key={p.pedidoId} className="rounded-xl border border-neutral-200 bg-white p-4">
            <div className="mb-2 flex min-w-0 flex-wrap items-center justify-between gap-2">
              <strong className="min-w-0 truncate">{p.clienteNome}</strong>
              {p.pixSimulado ? <Badge tone="success">Pago (PIX)</Badge> : <Badge tone="warning">Aguardando pagto</Badge>}
            </div>
            <p className="break-words text-sm text-neutral-600">{(p.itensResumo ?? []).join(", ")}</p>
            <div className="mt-2 flex items-center justify-between text-sm">
              <span className="font-bold text-primary">{formatPreco(p.valorBruto)}</span>
              <span className="text-xs text-neutral-500">{formatDataHora(p.criadoEmUtc)}</span>
            </div>
            <p className="mt-1 font-mono text-xs text-neutral-500">{String(p.pedidoId).slice(0, 8).toUpperCase()}</p>
            <div className="mt-3 flex gap-2">
              <Button size="sm" variant="danger" fullWidth onClick={() => abrirRecusa(p)}>Recusar</Button>
              <Button size="sm" fullWidth loading={aprovandoId === p.pedidoId} onClick={() => handleAprovar(p.pedidoId)}>Aprovar</Button>
            </div>
          </div>
        ))}
      </div>
      <Modal open={Boolean(pedidoRecusa)} onClose={fecharRecusa} title="Recusar pedido">
        <p className="text-sm text-neutral-600">
          Pedido <strong>#{String(pedidoRecusa?.pedidoId ?? "").slice(0, 8).toUpperCase()}</strong> de {pedidoRecusa?.clienteNome}. Ao recusar, o pedido será cancelado e removido da lista de pendentes.
        </p>
        <label className="flex flex-col gap-1 text-sm mt-4">
          <span className="font-medium">Motivo (opcional)</span>
          <textarea
            value={motivoRecusa}
            onChange={(e) => setMotivoRecusa(e.target.value)}
            maxLength={500}
            rows={3}
            placeholder="Ex.: produto esgotado"
            className="rounded-xl border border-neutral-200 bg-white p-3"
          />
        </label>
        <div className="flex gap-2 mt-5">
          <Button variant="ghost" fullWidth onClick={fecharRecusa}>Voltar</Button>
          <Button variant="danger" fullWidth loading={recusandoId === pedidoRecusa?.pedidoId} onClick={handleRecusar}>Recusar pedido</Button>
        </div>
      </Modal>
    </>
  )
}

function AbaEntregas({ itens, carregando }) {
  if (carregando) return <Skeleton variant="card" />
  if (itens.length === 0) {
    return <EmptyState titulo="Nenhuma entrega ativa" descricao="Pedidos com entrega aparecem aqui após ficarem prontos." />
  }
  return (
    <div className="flex flex-col gap-3">
      {itens.map((entrega) => (
        <article key={entrega.pedidoId} className="flex flex-wrap items-center gap-3 rounded-xl border border-neutral-200 bg-white p-4">
          <div className="min-w-0 flex-1">
            <p className="font-bold">#{String(entrega.pedidoId).slice(0, 8).toUpperCase()} • {entrega.clienteNome}</p>
            <p className="text-sm text-neutral-600">
              {entrega.entregadorNome} • {entrega.etaMinutos} min
            </p>
            <p className="text-xs text-neutral-500">{formatDataHora(entrega.criadoEmUtc)}</p>
          </div>
          <span className="font-bold text-primary">{formatPreco(entrega.valorTotal)}</span>
          <Badge tone={entrega.status === "Entregue" ? "success" : "info"}>{entrega.status}</Badge>
          <Link to={`/pedido/${entrega.pedidoId}`} className="text-sm font-semibold text-primary hover:underline">Acompanhar</Link>
        </article>
      ))}
    </div>
  )
}

AbaEntregas.propTypes = {
  itens: PropTypes.arrayOf(
    PropTypes.shape({
      pedidoId: PropTypes.string.isRequired,
      clienteNome: PropTypes.string,
      entregadorNome: PropTypes.string,
      etaMinutos: PropTypes.number,
      valorTotal: PropTypes.number,
      status: PropTypes.string,
      criadoEmUtc: PropTypes.string,
    })
  ).isRequired,
  carregando: PropTypes.bool.isRequired,
}

function FiltrosPedidos({ status, onStatus, data, onData, onAplicar, onLimpar }) {
  return (
    <div className="flex flex-col gap-4">
      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium">Status</span>
        <select value={status} onChange={(e) => onStatus(e.target.value)} className="h-11 rounded-xl border border-neutral-200 bg-white px-3">
          {statusOpcoes.map((s) => (
            <option key={s} value={s}>{s === "Todos" ? "Todos" : (statusMeta[s]?.rotulo ?? s)}</option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium">Dia</span>
        <input type="date" value={data} onChange={(e) => onData(e.target.value)} className="h-11 rounded-xl border border-neutral-200 bg-white px-3" />
      </label>
      <div className="flex gap-2 mt-2">
        <Button variant="ghost" fullWidth onClick={onLimpar}>Limpar</Button>
        <Button fullWidth onClick={onAplicar}>Aplicar</Button>
      </div>
    </div>
  )
}

FiltrosPedidos.propTypes = {
  status: PropTypes.string.isRequired,
  onStatus: PropTypes.func.isRequired,
  data: PropTypes.string.isRequired,
  onData: PropTypes.func.isRequired,
  onAplicar: PropTypes.func.isRequired,
  onLimpar: PropTypes.func.isRequired,
}

function AbaHistorico() {
  const { showToast } = useUi()
  const [itens, setItens] = useState([])
  const [loading, setLoading] = useState(true)
  const [busca, setBusca] = useState("")
  const [buscaAplicada, setBuscaAplicada] = useState("")
  const [status, setStatus] = useState("Todos")
  const [data, setData] = useState(() => formatoDia(new Date()))
  const [filtrosAbertos, setFiltrosAbertos] = useState(false)

  function carregar(statusAtual, dataAtual) {
    setLoading(true)
    agendaService
      .listarDoDia({ data: dataAtual, status: statusAtual === "Todos" ? undefined : statusAtual })
      .then((r) => setItens(r.items ?? r ?? []))
      .catch((e) => {
        setItens([])
        showToast(mensagemPorStatus(e, "Não foi possível carregar o histórico."), "danger")
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    carregar("Todos", formatoDia(new Date()))
  }, [])

  function handleAplicarFiltros() {
    setFiltrosAbertos(false)
    carregar(status, data)
  }

  function handleLimparFiltros() {
    const hoje = formatoDia(new Date())
    setStatus("Todos")
    setData(hoje)
    setBusca("")
    setBuscaAplicada("")
    setFiltrosAbertos(false)
    carregar("Todos", hoje)
  }

  function handleBuscar(e) {
    if (e) e.preventDefault()
    setBuscaAplicada(busca.trim().toLowerCase())
  }

  const filtrados = itens.filter((p) => {
    if (!buscaAplicada) return true
    return String(p.pedidoId ?? "").toLowerCase().includes(buscaAplicada)
  })
  const comFiltro = status !== "Todos" || buscaAplicada !== ""

  return (
    <div>
      <h2 className="text-xl font-bold">Histórico</h2>
      <p className="text-sm text-neutral-600 mt-1">Lista de pedidos com valores e status.</p>
      <form onSubmit={handleBuscar} className="flex flex-col sm:flex-row gap-2 mt-4 mb-4">
        <label className="text-sm flex flex-col gap-1 flex-1">
          <span className="font-medium">Número do pedido</span>
          <input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar número do pedido"
            className="h-11 rounded-xl border border-neutral-200 bg-white px-3"
          />
        </label>
        <div className="flex gap-2 sm:items-end">
          <Button type="submit" variant="secondary">Buscar</Button>
          <Button type="button" variant="secondary" onClick={() => setFiltrosAbertos(true)}>
            Mais filtros{comFiltro ? " •" : ""}
          </Button>
        </div>
      </form>
      {loading ? <Skeleton variant="card" /> : null}
      {!loading && filtrados.length === 0 ? <EmptyState titulo="Nenhum pedido" descricao="Ajuste a busca ou os filtros." /> : null}
      {!loading && filtrados.length > 0 ? (
        <div className="bg-white rounded-xl border border-neutral-200 overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b border-neutral-200 text-left">
                <th className="p-3">Pedido</th>
                <th className="p-3">Status</th>
                <th className="p-3">Cliente</th>
                <th className="p-3">Itens</th>
                <th className="p-3">Valor</th>
                <th className="p-3">Aprovado em</th>
              </tr>
            </thead>
            <tbody>
              {filtrados.map((p) => {
                const meta = statusMeta[p.status] ?? { tone: "neutral", rotulo: p.status }
                return (
                  <tr key={p.agendaId ?? p.pedidoId} className="border-b border-neutral-100">
                    <td className="p-3 font-mono text-xs">{String(p.pedidoId ?? "").slice(0, 8).toUpperCase()}</td>
                    <td className="p-3"><Badge tone={meta.tone}>{meta.rotulo}</Badge></td>
                    <td className="p-3">{p.clienteNome}</td>
                    <td className="p-3 text-neutral-600">{(p.itensResumo ?? []).join(", ")}</td>
                    <td className="p-3 font-semibold whitespace-nowrap">{formatPreco(p.valorBruto ?? 0)}</td>
                    <td className="p-3 whitespace-nowrap text-neutral-600">{p.aprovadoEmUtc ? formatDataHora(p.aprovadoEmUtc) : "-"}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      ) : null}
      <Sheet open={filtrosAbertos} onClose={() => setFiltrosAbertos(false)} side="right" title="Filtrar pedidos">
        <FiltrosPedidos
          status={status}
          onStatus={setStatus}
          data={data}
          onData={setData}
          onAplicar={handleAplicarFiltros}
          onLimpar={handleLimparFiltros}
        />
      </Sheet>
    </div>
  )
}
