import { useCallback, useEffect, useRef, useState } from "react"
import { Link } from "react-router-dom"
import { entregasService } from "../../services/entregas.service"
import { Button } from "../../components/ui/Button"
import { Badge } from "../../components/ui/Badge"
import { Skeleton } from "../../components/ui/Skeleton"
import { EmptyState } from "../../components/ui/EmptyState"
import { formatPreco, formatDataHora } from "../../lib/formatters"

const tons = {
  EmPreparo: "warning",
  ProntoParaRetirada: "info",
  EmEntrega: "info",
}

export default function AdminEntregasPage() {
  const [entregas, setEntregas] = useState([])
  const [loading, setLoading] = useState(true)
  const [erro, setErro] = useState(null)
  const ativoRef = useRef(true)

  const carregar = useCallback(() => {
    entregasService
      .listarEmAndamento()
      .then((r) => { if (ativoRef.current) { setEntregas(r ?? []); setErro(null) } })
      .catch(() => { if (ativoRef.current) setErro("Não foi possível carregar as entregas.") })
      .finally(() => { if (ativoRef.current) setLoading(false) })
  }, [])

  useEffect(() => {
    ativoRef.current = true
    carregar()
    const timer = setInterval(carregar, 30000)
    return () => { ativoRef.current = false; clearInterval(timer) }
  }, [carregar])

  if (loading) return <Skeleton variant="card" />

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-bold text-neutral-900 sm:text-2xl">Entregas em andamento</h1>
          <p className="text-sm text-neutral-600">Simulacao de entrega para demonstracao</p>
        </div>
        <Button variant="secondary" size="sm" onClick={carregar}>Atualizar</Button>
      </div>
      {erro ? <p className="mb-4 rounded-lg border border-danger bg-danger/10 p-3 text-sm text-danger">{erro}</p> : null}
      {entregas.length === 0 ? (
        <EmptyState titulo="Nenhuma entrega em andamento" descricao="Pedidos de entrega aparecerão aqui automaticamente." />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-neutral-200 bg-white">
          <table className="w-full min-w-[880px] text-left text-sm">
            <thead className="border-b border-neutral-200 bg-neutral-100 text-xs uppercase text-neutral-500">
              <tr>
                <th className="p-3">Pedido</th>
                <th className="p-3">Loja</th>
                <th className="p-3">Cliente</th>
                <th className="p-3">Entregador</th>
                <th className="p-3">Prazo</th>
                <th className="p-3">Status</th>
                <th className="p-3">Total</th>
                <th className="p-3" />
              </tr>
            </thead>
            <tbody>
              {entregas.map((entrega) => (
                <tr key={entrega.pedidoId} className="border-b border-neutral-100 last:border-0">
                  <td className="p-3 font-mono text-xs">#{String(entrega.pedidoId).slice(0, 8).toUpperCase()}</td>
                  <td className="p-3">{entrega.lojaNome}</td>
                  <td className="p-3">{entrega.clienteNome}</td>
                  <td className="p-3">{entrega.entregadorNome} • {entrega.codigoEntrega}</td>
                  <td className="p-3">{entrega.etaMinutos} min</td>
                  <td className="p-3"><Badge tone={tons[entrega.status] ?? "neutral"}>{entrega.status}</Badge></td>
                  <td className="p-3 font-bold whitespace-nowrap text-primary">{formatPreco(entrega.valorTotal)}</td>
                  <td className="p-3">
                    <Link to={`/pedido/${entrega.pedidoId}`} className="font-semibold text-primary hover:underline">Ver</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="border-t border-neutral-200 p-3 text-xs text-neutral-500">
            {formatDataHora(new Date().toISOString())} • Atualização automática a cada 30 segundos.
          </p>
        </div>
      )}
    </div>
  )
}
