import { useEffect, useRef, useState } from "react"
import { useUi } from "../../context/UiContext"
import { financeiroAdminService } from "../../services/financeiroAdmin.service"
import { Button } from "../../components/ui/Button"
import { Input } from "../../components/ui/Input"
import { Badge } from "../../components/ui/Badge"
import { Modal } from "../../components/ui/Modal"
import { formatDataHora, formatPreco } from "../../lib/formatters"
import { mensagemPorStatus } from "../../lib/apiErrors"
import { useDebouncedValue } from "../../hooks/useDebouncedValue"

const STATUS_INFO = {
  Pendente: { tone: "warning", rotulo: "Pendente" },
  Recebido: { tone: "success", rotulo: "Recebido" },
  Recusado: { tone: "danger", rotulo: "Recusado" },
  Reembolsado: { tone: "info", rotulo: "Reembolsado" },
  Concluido: { tone: "info", rotulo: "Concluído" },
}

function statusInfo(status) {
  return STATUS_INFO[status] ?? { tone: "neutral", rotulo: status }
}

function formatarPercentual(valor) {
  return `${Number(valor ?? 0).toFixed(1).replace(".", ",")}%`
}

export default function AdminFinanceiroPage() {
  const { showToast } = useUi()
  const pedidoRef = useRef(0)
  const [metricas, setMetricas] = useState(null)
  const [taxaCancelamento, setTaxaCancelamento] = useState(null)
  const [transacoes, setTransacoes] = useState([])
  const [total, setTotal] = useState(0)
  const [carregando, setCarregando] = useState(false)
  const [busca, setBusca] = useState("")
  const [filtros, setFiltros] = useState({ status: "", busca: "", pagina: 1, tamanho: 20 })
  const buscaDebounced = useDebouncedValue(busca)
  const [acao, setAcao] = useState(null)
  const [motivo, setMotivo] = useState("")
  const [processando, setProcessando] = useState(false)

  useEffect(() => {
    setFiltros((atual) => (atual.busca === buscaDebounced ? atual : { ...atual, busca: buscaDebounced, pagina: 1 }))
  }, [buscaDebounced])

  async function carregarMetricas() {
    try {
      setMetricas(await financeiroAdminService.metricas())
    } catch (e) {
      showToast(mensagemPorStatus(e, "Não foi possível carregar as métricas."), "danger")
    }
  }

  async function carregarTaxaCancelamento() {
    try {
      setTaxaCancelamento(await financeiroAdminService.taxaCancelamento())
    } catch {
      setTaxaCancelamento(null)
    }
  }

  async function carregarTransacoes() {
    const pedido = ++pedidoRef.current
    setCarregando(true)
    try {
      const r = await financeiroAdminService.transacoes({
        status: filtros.status || undefined,
        busca: filtros.busca || undefined,
        pagina: filtros.pagina,
        tamanho: filtros.tamanho,
      })
      if (pedido !== pedidoRef.current) return
      setTransacoes(r.items ?? r ?? [])
      setTotal(r.totalCount ?? r.total ?? 0)
    } catch (e) {
      if (pedido === pedidoRef.current) showToast(mensagemPorStatus(e, "Não foi possível carregar as transações."), "danger")
    } finally {
      if (pedido === pedidoRef.current) setCarregando(false)
    }
  }

  useEffect(() => {
    carregarMetricas()
    carregarTaxaCancelamento()
    carregarTransacoes()
  }, [filtros.status, filtros.busca, filtros.pagina])

  function abrirAcao(transacao, novaAcao) {
    setAcao({ transacao, tipo: novaAcao })
    setMotivo("")
  }

  async function confirmarAcao() {
    if (!acao || !motivo.trim()) {
      showToast("Informe o motivo.", "danger")
      return
    }
    const { transacao, tipo } = acao
    setProcessando(true)
    try {
      if (tipo === "recusar") await financeiroAdminService.recusar(transacao.pagamentoId, motivo.trim())
      else await financeiroAdminService.reembolsar(transacao.pagamentoId, motivo.trim())
      showToast(tipo === "recusar" ? "Pagamento recusado." : "Reembolso registrado.", "success")
      setAcao(null)
      carregarMetricas()
      carregarTransacoes()
    } catch (e) {
      showToast(mensagemPorStatus(e, "Não foi possível concluir a ação."), "danger")
    } finally {
      setProcessando(false)
    }
  }

  const resumo = [
    { titulo: "MRR (30 dias)", valor: formatPreco(metricas?.mrr ?? 0), destaque: true },
    { titulo: "ARR (MRR × 12)", valor: formatPreco(metricas?.arr ?? 0), destaque: true },
    { titulo: "Pagamentos recebidos", valor: formatPreco(metricas?.totalRecebido ?? 0), extra: `${metricas?.qtdRecebidos ?? 0} pagamento(s)` },
    { titulo: "Pagamentos pendentes", valor: formatPreco(metricas?.totalPendente ?? 0), extra: `${metricas?.qtdPendentes ?? 0} pagamento(s)` },
    { titulo: "Pagamentos recusados", valor: formatPreco(metricas?.totalRecusado ?? 0), extra: `${metricas?.qtdRecusados ?? 0} pagamento(s)` },
    { titulo: "Reembolsos", valor: formatPreco(metricas?.totalReembolsado ?? 0), extra: `${metricas?.qtdReembolsados ?? 0} reembolso(s)` },
    {
      titulo: "Taxa de cancelamento",
      valor: formatarPercentual(taxaCancelamento?.taxaPercentual),
      extra: `${taxaCancelamento?.pedidosCancelados ?? 0} de ${taxaCancelamento?.totalPedidos ?? 0} pedido(s)`,
    },
  ]

  return (
    <div>
      <div className="mb-5 sm:mb-6">
        <h1 className="font-display text-xl font-bold text-neutral-900 sm:text-2xl">Financeiro</h1>
        <p className="text-sm text-neutral-600 sm:text-base">
          MRR: comissões dos pedidos finalizados nos últimos 30 dias. ARR: MRR projetado para 12 meses.
        </p>
      </div>

      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {resumo.map((item) => (
          <div key={item.titulo} className={`rounded-xl border bg-white p-4 ${item.destaque ? "border-primary" : "border-neutral-200"}`}>
            <p className="text-xs font-medium text-neutral-600">{item.titulo}</p>
            <p className="mt-2 text-lg font-bold tabular-nums text-neutral-900">{item.valor}</p>
            {item.extra ? <p className="mt-1 text-xs text-neutral-500">{item.extra}</p> : null}
          </div>
        ))}
      </div>

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="sm:w-72">
          <Input placeholder="Buscar por cliente ou código" value={busca} onChange={(event) => setBusca(event.target.value)} />
        </div>
        <select
          value={filtros.status}
          onChange={(event) => setFiltros({ ...filtros, status: event.target.value, pagina: 1 })}
          className="h-11 w-full rounded-xl border border-neutral-200 bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary sm:w-52"
          aria-label="Filtrar por status de pagamento"
        >
          <option value="">Todos os status</option>
          <option value="1">Pendentes</option>
          <option value="2">Recebidos</option>
          <option value="3">Recusados</option>
          <option value="4">Reembolsados</option>
        </select>
      </div>

      <div className={`space-y-3 xl:hidden ${carregando ? "opacity-60" : ""}`}>
        {transacoes.map((t) => {
          const info = statusInfo(t.status)
          return (
            <article key={`card-${t.tipo}-${t.id}`} className="rounded-xl border border-neutral-200 bg-white p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="font-semibold text-neutral-900">{t.tipo}</h2>
                  <p className="mt-1 break-words text-sm text-neutral-600">{t.clienteNome}</p>
                  <p className="mt-1 font-mono text-xs text-neutral-500">{String(t.pedidoId).slice(0, 8).toUpperCase()}</p>
                </div>
                <Badge tone={info.tone}>{info.rotulo}</Badge>
              </div>
              <dl className="mt-3 space-y-2 text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="shrink-0 text-neutral-500">Valor</dt>
                  <dd className="font-semibold">{formatPreco(t.valor)}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="shrink-0 text-neutral-500">Data</dt>
                  <dd className="text-right text-neutral-600">{formatDataHora(t.criadoEmUtc)}</dd>
                </div>
              </dl>
              <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {t.status === "Pendente" ? <Button size="sm" variant="danger" onClick={() => abrirAcao(t, "recusar")}>Recusar</Button> : null}
                {t.status === "Recebido" ? <Button size="sm" variant="secondary" onClick={() => abrirAcao(t, "reembolsar")}>Reembolsar</Button> : null}
              </div>
            </article>
          )
        })}
        {transacoes.length === 0 ? <p className="rounded-xl border border-neutral-200 bg-white p-8 text-center text-sm text-neutral-500">Nenhuma transação encontrada.</p> : null}
      </div>

      <div aria-busy={carregando} className={`hidden overflow-x-auto rounded-xl border border-neutral-200 bg-white xl:block ${carregando ? "opacity-60" : ""}`}>
        <table className="w-full min-w-[900px] text-sm">
          <thead>
            <tr className="border-b border-neutral-200 text-left text-neutral-600">
              <th className="p-3">Tipo</th>
              <th className="p-3">Cliente</th>
              <th className="p-3">Pedido</th>
              <th className="p-3 text-right">Valor</th>
              <th className="p-3">Status</th>
              <th className="p-3">Data</th>
              <th className="p-3 text-right">Ações</th>
            </tr>
          </thead>
          <tbody>
            {transacoes.map((t) => {
              const info = statusInfo(t.status)
              return (
                <tr key={`${t.tipo}-${t.id}`} className="border-b border-neutral-100 last:border-0">
                  <td className="p-3 font-medium">{t.tipo}</td>
                  <td className="p-3">{t.clienteNome}</td>
                  <td className="p-3 font-mono text-xs">{String(t.pedidoId).slice(0, 8).toUpperCase()}</td>
                  <td className="p-3 text-right font-semibold">{formatPreco(t.valor)}</td>
                  <td className="p-3"><Badge tone={info.tone}>{info.rotulo}</Badge></td>
                  <td className="whitespace-nowrap p-3 text-neutral-600">{formatDataHora(t.criadoEmUtc)}</td>
                  <td className="p-3">
                    <div className="flex justify-end gap-2">
                      {t.status === "Pendente" ? (
                        <Button size="sm" variant="danger" onClick={() => abrirAcao(t, "recusar")}>Recusar</Button>
                      ) : null}
                      {t.status === "Recebido" ? (
                        <Button size="sm" variant="secondary" onClick={() => abrirAcao(t, "reembolsar")}>Reembolsar</Button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
        {transacoes.length === 0 ? <p className="p-8 text-center text-sm text-neutral-500">Nenhuma transação encontrada.</p> : null}
      </div>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-neutral-600">Exibindo {transacoes.length} de {total} transações</p>
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <Button size="sm" disabled={filtros.pagina === 1 || carregando} onClick={() => setFiltros({ ...filtros, pagina: filtros.pagina - 1 })}>Anterior</Button>
          <Button size="sm" disabled={transacoes.length < filtros.tamanho || carregando} onClick={() => setFiltros({ ...filtros, pagina: filtros.pagina + 1 })}>Próxima</Button>
        </div>
      </div>

      <Modal
        open={Boolean(acao)}
        onClose={() => { if (!processando) setAcao(null) }}
        title={acao?.tipo === "recusar" ? "Recusar pagamento" : "Registrar reembolso"}
      >
        <p className="mb-4">
          {acao?.tipo === "recusar" ? "Confirmar a recusa do" : "Confirmar o reembolso do"} pagamento de <strong>{acao ? formatPreco(acao.transacao.valor) : ""}</strong>?
        </p>
        <Input label="Motivo" value={motivo} onChange={(event) => setMotivo(event.target.value)} />
        <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={() => setAcao(null)} disabled={processando}>Cancelar</Button>
          <Button variant={acao?.tipo === "recusar" ? "danger" : "primary"} loading={processando} onClick={confirmarAcao}>Confirmar</Button>
        </div>
      </Modal>
    </div>
  )
}
