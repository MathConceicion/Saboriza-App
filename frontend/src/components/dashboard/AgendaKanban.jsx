import PropTypes from "prop-types"
import { Button } from "../ui/Button"
import { Badge } from "../ui/Badge"
import { formatPreco, formatDataHora } from "../../lib/formatters"

const colunas = [
  { status: 2, titulo: "Em Preparo", tone: "warning", proximo: "ProntoParaRetirada", acao: "Marcar pronto" },
  { status: 3, titulo: "Pronto p/ Retirada", tone: "info", proximo: "Finalizado", acao: "Finalizar" },
  { status: 4, titulo: "Finalizado", tone: "success", proximo: null, acao: null },
  { status: 6, titulo: "Em entrega", tone: "info", proximo: null, acao: null },
]

export function AgendaKanban({ itens, entregas = [], avancandoId, onAvancar }) {
  const pedidosEmEntrega = new Set(
    entregas.filter((entrega) => entrega.status === "EmEntrega" || entrega.status === "Entregue").map((entrega) => entrega.pedidoId)
  )
  const entregasComoItens = entregas
    .filter((entrega) => entrega.status === "EmEntrega")
    .map((entrega, indice) => ({
      agendaId: entrega.pedidoId,
      pedidoId: entrega.pedidoId,
      clienteNome: entrega.clienteNome,
      aprovadoEmUtc: entrega.criadoEmUtc,
      status: 6,
      itensResumo: [`${entrega.entregadorNome} • ${entrega.etaMinutos} min`],
      valorBruto: entrega.valorTotal,
      posicaoFila: indice + 1,
    }))
  const todos = [...itens.filter((item) => !pedidosEmEntrega.has(item.pedidoId)), ...entregasComoItens]
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {colunas.map((col) => {
        const daColuna = todos.filter((i) => i.status === col.status)
        return (
          <div key={col.status} className="bg-neutral-100 rounded-xl p-3">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold">{col.titulo}</h3>
              <Badge tone={col.tone}>{String(daColuna.length)}</Badge>
            </div>
            <div className="flex flex-col gap-2">
              {daColuna.map((item) => (
                <div key={item.agendaId} className="bg-white rounded-xl border border-neutral-200 p-3">
                  <div className="flex min-w-0 items-center justify-between gap-2 text-sm">
                    <strong className="min-w-0 truncate">#{item.posicaoFila} {item.clienteNome}</strong>
                    <span className="shrink-0 font-mono text-xs text-neutral-500">{String(item.pedidoId).slice(0, 8).toUpperCase()}</span>
                  </div>
                  <p className="mt-1 break-words text-sm text-neutral-600">{(item.itensResumo ?? []).join(", ")}</p>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="font-bold text-primary">{formatPreco(item.valorBruto)}</span>
                    <span className="text-xs text-neutral-500">{formatDataHora(item.aprovadoEmUtc)}</span>
                  </div>
                  {(() => {
                    const proximo = col.status === 3 && item.modalidade === "Entrega" ? "EmEntrega" : col.proximo
                    const acao = col.status === 3 && item.modalidade === "Entrega" ? "Saiu para entrega" : col.acao
                    return proximo ? (
                      <div className="mt-2">
                        <Button size="sm" fullWidth loading={avancandoId === item.agendaId} onClick={() => onAvancar(item.agendaId, proximo)}>{acao}</Button>
                      </div>
                    ) : null
                  })()}
                </div>
              ))}
              {daColuna.length === 0 ? <p className="text-sm text-neutral-500 text-center py-4">Nada aqui</p> : null}
            </div>
          </div>
        )
      })}
    </div>
  )
}

AgendaKanban.propTypes = {
  itens: PropTypes.arrayOf(
    PropTypes.shape({
      agendaId: PropTypes.string.isRequired,
      pedidoId: PropTypes.string.isRequired,
      clienteNome: PropTypes.string,
      aprovadoEmUtc: PropTypes.string.isRequired,
      status: PropTypes.number.isRequired,
      modalidade: PropTypes.string,
      itensResumo: PropTypes.arrayOf(PropTypes.string),
      valorBruto: PropTypes.number.isRequired,
      posicaoFila: PropTypes.number.isRequired,
    })
  ).isRequired,
  entregas: PropTypes.arrayOf(
    PropTypes.shape({
      pedidoId: PropTypes.string.isRequired,
      clienteNome: PropTypes.string,
      status: PropTypes.string,
      entregadorNome: PropTypes.string,
      etaMinutos: PropTypes.number,
      valorTotal: PropTypes.number,
      criadoEmUtc: PropTypes.string,
    })
  ),
  avancandoId: PropTypes.string,
  onAvancar: PropTypes.func.isRequired,
}
