import { useState } from "react"
import PropTypes from "prop-types"
import { Badge } from "../ui/Badge"
import { formatPreco } from "../../lib/formatters"

const metricas = [
  { id: "usuarios", rotulo: "Usuários", legenda: "Novos usuários por mês", cor: "bg-primary" },
  { id: "lojas", rotulo: "Lojas", legenda: "Novas lojas por mês", cor: "bg-info" },
  { id: "vendas", rotulo: "Vendas", legenda: "Faturamento por mês", cor: "bg-success" },
]

const meses = {
  jan: "Jan",
  feb: "Fev",
  mar: "Mar",
  apr: "Abr",
  may: "Mai",
  jun: "Jun",
  jul: "Jul",
  aug: "Ago",
  sep: "Set",
  oct: "Out",
  nov: "Nov",
  dec: "Dez",
}

const formatoCompacto = new Intl.NumberFormat("pt-BR", { notation: "compact", maximumFractionDigits: 1 })
const formatoMoedaCompacta = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", notation: "compact", maximumFractionDigits: 1 })
const formatoInteiro = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 })

function formatarMes(valor) {
  const [mes, ano] = String(valor ?? "").split("/")
  const nome = meses[String(mes).toLowerCase().slice(0, 3)] ?? mes
  return ano ? `${nome}/${ano.slice(-2)}` : nome
}

function formatarValor(metrica, valor) {
  if (metrica === "vendas") return formatoMoedaCompacta.format(valor ?? 0)
  return formatoCompacto.format(valor ?? 0)
}

function formatarTotal(metrica, valor) {
  if (metrica === "vendas") return formatPreco(valor ?? 0)
  return formatoInteiro.format(valor ?? 0)
}

function calcularTopo(valor) {
  if (valor <= 0) return 4
  const bruto = valor / 4
  const potencia = Math.pow(10, Math.floor(Math.log10(bruto)))
  const normalizado = bruto / potencia
  const passo = normalizado <= 1 ? 1 : normalizado <= 2 ? 2 : normalizado <= 5 ? 5 : 10
  return passo * potencia * 4
}

export function GrowthChart({ dados = [] }) {
  const [metricaSelecionada, setMetricaSelecionada] = useState("usuarios")
  const metrica = metricas.find((item) => item.id === metricaSelecionada)
  const pontos = (dados ?? []).map((ponto) => ({
    rotulo: formatarMes(ponto.mes),
    valor: Number(ponto[metricaSelecionada]) || 0,
  }))
  const maiorValor = Math.max(...pontos.map((ponto) => ponto.valor), 0)
  const topo = calcularTopo(maiorValor)
  const linhas = [1, 0.75, 0.5, 0.25, 0]
  const total = pontos.reduce((soma, ponto) => soma + ponto.valor, 0)
  const ultimo = pontos.at(-1)?.valor ?? 0
  const penultimo = pontos.at(-2)?.valor ?? 0

  let variacao = null
  let variacaoTone = "neutral"
  if (penultimo > 0) {
    const percentual = ((ultimo - penultimo) / penultimo) * 100
    variacao = `${percentual >= 0 ? "+" : ""}${percentual.toFixed(1).replace(".", ",")}% vs. mês anterior`
    variacaoTone = percentual >= 0 ? "success" : "danger"
  } else if (ultimo > 0) {
    variacao = "Primeiro registro no período"
    variacaoTone = "info"
  }

  return (
    <section className="bg-white rounded-xl border border-neutral-200 p-4 sm:p-6" aria-label="Gráfico de crescimento da plataforma">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-neutral-900">Crescimento da Plataforma</h2>
          <p className="text-sm text-neutral-600 mt-1">Acompanhe a evolução mês a mês da plataforma.</p>
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Métrica do gráfico">
          {metricas.map((item) => {
            const ativo = item.id === metricaSelecionada
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={ativo}
                onClick={() => setMetricaSelecionada(item.id)}
                className={[
                  "h-9 rounded-xl px-3 text-sm font-semibold transition-colors",
                  ativo ? "bg-neutral-900 text-white" : "bg-neutral-100 text-neutral-600 hover:bg-neutral-200",
                ].join(" ")}
              >
                {item.rotulo}
              </button>
            )
          })}
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-neutral-400">Total no período</p>
          <p className="text-2xl font-bold text-neutral-900 mt-1">{formatarTotal(metricaSelecionada, total)}</p>
        </div>
        {variacao ? <Badge tone={variacaoTone}>{variacao}</Badge> : null}
      </div>

      {maiorValor === 0 ? (
        <div className="mt-6 flex h-44 sm:h-56 items-center justify-center rounded-xl border border-dashed border-neutral-200 bg-neutral-50 px-4 text-center text-sm text-neutral-500">
          Nenhum registro de {metrica.rotulo.toLowerCase()} no período selecionado.
        </div>
      ) : (
        <div className="mt-6 flex gap-2 sm:gap-3">
          <div className="flex h-44 w-12 shrink-0 flex-col justify-between text-right text-[10px] text-neutral-400 sm:h-56 sm:w-14 sm:text-xs">
            {linhas.map((linha) => (
              <span key={linha} className="truncate">{formatarValor(metricaSelecionada, topo * linha)}</span>
            ))}
          </div>
          <div className="min-w-0 flex-1">
            <div className="relative h-44 sm:h-56 border-l border-b border-neutral-200">
              <div className="pointer-events-none absolute inset-0 flex flex-col justify-between">
                {linhas.map((linha) => (
                  <div key={linha} className="border-t border-dashed border-neutral-100" />
                ))}
              </div>
              <div className="relative flex h-full items-end justify-between gap-1.5 px-1 sm:gap-3 sm:px-2">
                {pontos.map((ponto, indice) => {
                  const altura = Math.max((ponto.valor / topo) * 100, ponto.valor > 0 ? 3 : 0)
                  return (
                    <div key={`${ponto.rotulo}-${indice}`} className="flex h-full flex-1 items-end justify-center">
                      <div
                        className={["w-full max-w-12 rounded-t-lg transition-opacity", metrica.cor, ponto.valor > 0 ? "opacity-90 hover:opacity-100" : "opacity-15"].join(" ")}
                        style={{ height: `${altura}%` }}
                        title={`${ponto.rotulo}: ${formatarTotal(metricaSelecionada, ponto.valor)}`}
                      />
                    </div>
                  )
                })}
              </div>
            </div>
            <div className="mt-2 flex justify-between gap-1 px-1 sm:gap-3 sm:px-2">
              {pontos.map((ponto, indice) => (
                <div key={`${ponto.rotulo}-${indice}`} className="min-w-0 flex-1 text-center">
                  <p className="hidden truncate text-[10px] font-semibold text-neutral-600 sm:block sm:text-xs">{formatarValor(metricaSelecionada, ponto.valor)}</p>
                  <p className="truncate text-[10px] text-neutral-400 sm:text-xs">{ponto.rotulo}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="mt-4 flex items-center gap-2 text-xs text-neutral-500">
        <span className={`h-2.5 w-2.5 rounded-full ${metrica.cor}`} />
        {metrica.legenda}
      </div>
    </section>
  )
}

GrowthChart.propTypes = {
  dados: PropTypes.arrayOf(PropTypes.shape({
    mes: PropTypes.string,
    usuarios: PropTypes.number,
    lojas: PropTypes.number,
    vendas: PropTypes.number,
  })),
}
