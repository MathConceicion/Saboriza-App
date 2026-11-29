import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { useAuth } from "../../context/AuthContext"
import { useUi } from "../../context/UiContext"
import { Button } from "../../components/ui/Button"
import { Card } from "../../components/ui/Card"
import { Icon } from "../../components/ui/Icon"
import { GrowthChart } from "../../components/dashboard/GrowthChart"
import { adminDashboardService } from "../../services/adminDashboard.service"
import { financeiroAdminService } from "../../services/financeiroAdmin.service"
import { formatPreco } from "../../lib/formatters"
import { CARD_TONES } from "../../lib/dashboard"

const estatisticas = [
  { titulo: "Total de Usuários", icone: "users", tone: "blue", chave: "totalUsuarios" },
  { titulo: "Total de Lojas", icone: "store", tone: "green", chave: "totalLojas" },
  { titulo: "Lojas Pendentes", icone: "clock", tone: "orange", chave: "lojasAguardandoAprovacao" },
  { titulo: "Lojas Aprovadas", icone: "check", tone: "green", chave: "lojasAprovadas" },
  { titulo: "Total de Produtos", icone: "clipboard", tone: "blue", chave: "totalProdutos" },
  { titulo: "Total de Vendas", icone: "cart", tone: "green", chave: "totalVendas" },
  { titulo: "Faturamento Geral", icone: "creditCard", tone: "red", chave: "faturamentoGeral" },
  { titulo: "Novos Usuários (30d)", icone: "user", tone: "blue", chave: "novosUsuarios30Dias" },
]

function formatarPercentual(valor) {
  return `${Number(valor ?? 0).toFixed(1).replace(".", ",")}%`
}

export default function AdminDashboardPage() {
  const { user } = useAuth()
  const { showToast } = useUi()
  const [dados, setDados] = useState(null)
  const [crescimento, setCrescimento] = useState([])
  const [ranking, setRanking] = useState([])
  const [taxaAprovacao, setTaxaAprovacao] = useState(null)
  const [taxaCancelamento, setTaxaCancelamento] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.allSettled([
      adminDashboardService.estatisticas(),
      adminDashboardService.crescimento(),
    ]).then(([resultadoEstatisticas, resultadoCrescimento]) => {
      if (resultadoEstatisticas.status === "fulfilled") {
        setDados(resultadoEstatisticas.value)
      } else {
        showToast("Não foi possível carregar as estatísticas.", "danger")
      }

      if (resultadoCrescimento.status === "fulfilled") {
        setCrescimento(resultadoCrescimento.value ?? [])
      } else {
        setCrescimento([])
      }
    }).finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    Promise.allSettled([
      adminDashboardService.lojasMaisUtilizadas({ quantidade: 5 }),
      adminDashboardService.taxaAprovacaoLojas(),
      financeiroAdminService.taxaCancelamento(),
    ]).then(([resultadoRanking, resultadoAprovacao, resultadoCancelamento]) => {
      if (resultadoRanking.status === "fulfilled") setRanking(resultadoRanking.value ?? [])
      if (resultadoAprovacao.status === "fulfilled") setTaxaAprovacao(resultadoAprovacao.value)
      if (resultadoCancelamento.status === "fulfilled") setTaxaCancelamento(resultadoCancelamento.value)
    })
  }, [])

  if (loading) return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
        <div key={i} className="bg-white rounded-xl border border-neutral-200 p-4 sm:p-6">
          <div className="h-4 w-3/4 rounded bg-neutral-200 animate-pulse mb-4" />
          <div className="h-3 w-full rounded bg-neutral-200 animate-pulse" />
          <div className="h-3 w-2/3 rounded bg-neutral-200 animate-pulse mt-2" />
        </div>
      ))}
    </div>
  )

  return (
    <div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between lg:mb-8">
        <div>
          <h1 className="font-display text-xl font-bold text-neutral-900 sm:text-2xl">Visão Geral da Plataforma</h1>
          <p className="text-sm text-neutral-600 sm:text-base">Bem-vindo(a), {user?.nome}. Aqui você gerencia toda a plataforma Saboriza.</p>
        </div>
        <Button variant="secondary" size="sm" onClick={() => window.location.reload()} className="w-full shrink-0 sm:w-auto">
          <Icon name="clock" className="mr-2 h-4 w-4" /> Atualizar
        </Button>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-3 sm:mb-8 sm:gap-4 lg:grid-cols-4">
        {estatisticas.map((item) => (
          <Card key={item.chave} className="min-w-0 p-4 sm:p-5">
            <div className="flex items-start justify-between gap-2">
              <p className="min-w-0 text-xs font-medium leading-4 text-neutral-600 sm:text-sm sm:leading-5">{item.titulo}</p>
              <div className={`shrink-0 rounded-lg p-2 ${CARD_TONES[item.tone]} sm:rounded-xl sm:p-2.5`}>
                <Icon name={item.icone} className="h-4 w-4 sm:h-5 sm:w-5" />
              </div>
            </div>
            <p className="mt-2 truncate text-base font-bold tabular-nums text-neutral-900 min-[360px]:text-lg sm:mt-1 sm:text-xl">
              {item.chave === "faturamentoGeral" ? formatPreco(dados?.[item.chave] ?? 0) : dados?.[item.chave] ?? "—"}
            </p>
          </Card>
        ))}
      </div>

      <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-3 lg:gap-6">
        <div className="rounded-xl border border-neutral-200 bg-white p-4 sm:p-6 lg:col-span-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-semibold text-neutral-900">Lojas mais utilizadas</h2>
            <Link to="/admin/lojas" className="text-sm font-semibold text-primary hover:text-primary-dark">Ver lojas</Link>
          </div>
          <p className="mt-1 text-sm text-neutral-600">Ranking por quantidade de pedidos recebidos.</p>
          {ranking.length === 0 ? (
            <p className="mt-4 text-sm text-neutral-500">Nenhum pedido registrado até o momento.</p>
          ) : (
            <div className="mt-4 divide-y divide-neutral-100">
              {ranking.map((loja, indice) => (
                <div key={loja.lojaId} className="flex items-center gap-3 py-2">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">{indice + 1}</span>
                  <span className="min-w-0 flex-1 truncate text-sm font-medium text-neutral-900">{loja.nomeLoja}</span>
                  <span className="shrink-0 text-sm tabular-nums text-neutral-600">{loja.quantidadePedidos} pedido(s)</span>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="space-y-4">
          <div className="rounded-xl border border-neutral-200 bg-white p-4 sm:p-6">
            <p className="text-sm text-neutral-600">Taxa de aprovação de lojas</p>
            <p className="mt-2 text-2xl font-bold tabular-nums text-neutral-900">{formatarPercentual(taxaAprovacao?.taxaPercentual)}</p>
            <p className="mt-1 text-xs text-neutral-500">
              {taxaAprovacao?.aprovadas ?? 0} aprovadas de {taxaAprovacao?.total ?? 0} solicitações
            </p>
          </div>
          <div className="rounded-xl border border-neutral-200 bg-white p-4 sm:p-6">
            <p className="text-sm text-neutral-600">Taxa de cancelamento de pedidos</p>
            <p className="mt-2 text-2xl font-bold tabular-nums text-neutral-900">{formatarPercentual(taxaCancelamento?.taxaPercentual)}</p>
            <p className="mt-1 text-xs text-neutral-500">
              {taxaCancelamento?.pedidosCancelados ?? 0} cancelados de {taxaCancelamento?.totalPedidos ?? 0} pedidos
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3 lg:gap-6">
        <div className="min-w-0 lg:col-span-2">
          <GrowthChart dados={crescimento} />
        </div>
        <div className="rounded-xl border border-neutral-200 bg-white p-4 sm:p-6">
          <h2 className="text-lg font-semibold text-neutral-900">Resumo Rápido</h2>
          <div className="mt-4 space-y-3">
            <div className="flex flex-col gap-3 rounded-lg bg-neutral-50 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm text-neutral-600">Lojas aguardando aprovação</p>
                <p className="text-lg font-bold text-orange-600">{dados?.lojasAguardandoAprovacao ?? "—"}</p>
              </div>
              <Link
                to="/admin/solicitacoes-lojas"
                className="inline-flex h-9 w-full shrink-0 items-center justify-center rounded-xl bg-primary px-3 text-sm font-semibold text-white transition-colors hover:bg-primary-dark sm:w-auto"
              >
                Ver solicitações
              </Link>
            </div>
            <div className="flex flex-col gap-3 rounded-lg bg-neutral-50 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm text-neutral-600">Produtos cadastrados</p>
                <p className="text-lg font-bold text-blue-600">{dados?.totalProdutos ?? "—"}</p>
              </div>
              <Link
                to="/admin/produtos"
                className="inline-flex h-9 w-full shrink-0 items-center justify-center rounded-xl border border-neutral-200 bg-white px-3 text-sm font-semibold text-neutral-700 transition-colors hover:bg-neutral-100 sm:w-auto"
              >
                Ver produtos
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
