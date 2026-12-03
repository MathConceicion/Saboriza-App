import PropTypes from "prop-types"
import { useEffect, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { pedidosService } from "../services/pedidos.service"
import { Badge } from "../components/ui/Badge"
import { Button } from "../components/ui/Button"
import { EmptyState } from "../components/ui/EmptyState"
import { Skeleton } from "../components/ui/Skeleton"
import { formatDataHora, formatPreco } from "../lib/formatters"
import { mensagemPorStatus } from "../lib/apiErrors"

const STATUS_INFO = {
  1: { label: "Pendente", tone: "warning" },
  2: { label: "Em preparo", tone: "info" },
  3: { label: "Pronto para retirada", tone: "info" },
  4: { label: "Finalizado", tone: "success" },
  5: { label: "Cancelado", tone: "danger" },
  6: { label: "Saiu para entrega", tone: "info" },
  7: { label: "Entregue", tone: "success" },
}

function statusInfo(status) {
  return STATUS_INFO[status] ?? { label: "Desconhecido", tone: "neutral" }
}

function estaEmAndamento(pedido) {
  return pedido.status !== 4 && pedido.status !== 5 && pedido.status !== 7
}

export default function MeusPedidosPage() {
  const navigate = useNavigate()
  const [pedidos, setPedidos] = useState([])
  const [loading, setLoading] = useState(true)
  const [erro, setErro] = useState(null)

  function carregar() {
    setLoading(true)
    setErro(null)
    pedidosService
      .listarMeus()
      .then((r) => setPedidos(r ?? []))
      .catch((e) => {
        setPedidos([])
        setErro(mensagemPorStatus(e, "Erro ao carregar pedidos"))
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    carregar()
  }, [])

  const emAndamento = pedidos.filter(estaEmAndamento)
  const anteriores = pedidos.filter((p) => !estaEmAndamento(p))

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">Meus pedidos</h1>
      {loading ? <Skeleton variant="card" /> : null}
      {!loading && erro ? (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-danger bg-danger/10 p-3 text-sm">
          <span className="min-w-0 flex-1">{erro}</span>
          <Button size="sm" variant="ghost" onClick={carregar}>Tentar novamente</Button>
        </div>
      ) : null}
      {!loading && !erro && pedidos.length === 0 ? (
        <EmptyState titulo="Nenhum pedido ainda" descricao="Seus pedidos pagos e o histórico aparecem aqui." actionLabel="Ver início" onAction={() => navigate("/")} />
      ) : null}
      {!loading && !erro && emAndamento.length > 0 ? (
        <section className="mb-8">
          <h2 className="text-lg font-semibold mb-3">Em andamento</h2>
          <div className="flex flex-col gap-4">
            {emAndamento.map((p) => (
              <PedidoCard key={p.pedidoId} pedido={p} destaque onCancelado={carregar} />
            ))}
          </div>
        </section>
      ) : null}
      {!loading && !erro && anteriores.length > 0 ? (
        <section>
          <h2 className="text-lg font-semibold mb-3">Pedidos anteriores</h2>
          <div className="flex flex-col gap-4">
            {anteriores.map((p) => (
              <PedidoCard key={p.pedidoId} pedido={p} onCancelado={carregar} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  )
}

function PedidoCard({ pedido, destaque, onCancelado }) {
  const info = statusInfo(pedido.status)
  const [cancelando, setCancelando] = useState(false)

  async function handleCancelar() {
    if (!window.confirm("Cancelar este pedido?")) return
    setCancelando(true)
    try {
      await pedidosService.cancelar(pedido.pedidoId, "Cancelado pelo cliente")
      onCancelado?.()
    } catch (e) {
      window.alert(mensagemPorStatus(e, "Não foi possível cancelar o pedido."))
    } finally {
      setCancelando(false)
    }
  }

  return (
    <article className={["bg-white rounded-2xl border shadow-card p-5", destaque ? "border-primary" : "border-neutral-200"].join(" ")}>
      <div className="flex items-center gap-2 flex-wrap">
        <div className="min-w-0 flex-1">
          <p className="font-bold">Pedido #{String(pedido.pedidoId).slice(0, 8).toUpperCase()}</p>
          <p className="break-words text-sm text-neutral-600">{pedido.lojaNome} • {formatDataHora(pedido.criadoEmUtc)}</p>
        </div>
        <span className="ml-auto shrink-0 whitespace-nowrap font-bold text-primary">{formatPreco(pedido.valorTotal ?? pedido.valorBruto)}</span>
      </div>
      <div className="flex items-center gap-2 mt-3 flex-wrap">
        <Badge tone={info.tone}>{info.label}</Badge>
        {pedido.pixSimulado ? <Badge tone="success">Pago via PIX</Badge> : <Badge tone="neutral">Pagamento pendente</Badge>}
      </div>
      <ul className="mt-3 pt-3 border-t border-neutral-100 text-sm text-neutral-600 flex flex-col gap-1">
        {(pedido.itensResumo ?? []).map((item) => (
          <li key={item} className="break-words">{item}</li>
        ))}
      </ul>
      <div className="mt-3 flex flex-wrap items-center gap-4">
        <Link to={`/pedido/${pedido.pedidoId}`} className="text-sm font-semibold text-primary hover:underline">Acompanhar pedido</Link>
        {destaque ? (
          <>
            <Link to={`/loja/${pedido.lojaId}`} className="text-sm font-semibold text-primary hover:underline">Ver loja</Link>
            <Button size="sm" variant="danger" loading={cancelando} onClick={handleCancelar}>Cancelar pedido</Button>
          </>
        ) : null}
      </div>
    </article>
  )
}

PedidoCard.propTypes = {
  pedido: PropTypes.shape({
    pedidoId: PropTypes.string.isRequired,
    lojaId: PropTypes.string.isRequired,
    lojaNome: PropTypes.string.isRequired,
    status: PropTypes.number.isRequired,
    valorBruto: PropTypes.number.isRequired,
    valorTotal: PropTypes.number,
    criadoEmUtc: PropTypes.string.isRequired,
    pixSimulado: PropTypes.bool.isRequired,
    itensResumo: PropTypes.arrayOf(PropTypes.string),
  }).isRequired,
  destaque: PropTypes.bool,
  onCancelado: PropTypes.func,
}
