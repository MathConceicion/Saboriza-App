import { useEffect, useState } from "react"
import { useUi } from "../context/UiContext"
import { solicitacoesService } from "../services/solicitacoes.service"
import { Button } from "../components/ui/Button"
import { Input } from "../components/ui/Input"
import { Badge } from "../components/ui/Badge"
import { formatDataHora } from "../lib/formatters"
import { mensagemPorStatus } from "../lib/apiErrors"

const TIPOS = [
  { valor: 1, rotulo: "Alteração de dados" },
  { valor: 2, rotulo: "Cancelamento" },
  { valor: 3, rotulo: "Exclusão de conta" },
  { valor: 4, rotulo: "Suporte" },
  { valor: 5, rotulo: "Aumento de limite" },
]

const STATUS_INFO = {
  Pendente: { tone: "warning", rotulo: "Pendente" },
  Aprovada: { tone: "success", rotulo: "Aprovada" },
  Recusada: { tone: "danger", rotulo: "Recusada" },
}

function statusInfo(status) {
  return STATUS_INFO[status] ?? { tone: "neutral", rotulo: status }
}

export default function SolicitacoesPage() {
  const { showToast } = useUi()
  const [solicitacoes, setSolicitacoes] = useState([])
  const [loading, setLoading] = useState(true)
  const [enviando, setEnviando] = useState(false)
  const [tipo, setTipo] = useState(1)
  const [titulo, setTitulo] = useState("")
  const [descricao, setDescricao] = useState("")
  const [novoLimite, setNovoLimite] = useState("")

  async function carregar() {
    try {
      const r = await solicitacoesService.listar()
      setSolicitacoes(r.items ?? r ?? [])
    } catch (e) {
      showToast(mensagemPorStatus(e, "Não foi possível carregar suas solicitações."), "danger")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { carregar() }, [])

  async function enviar(event) {
    event.preventDefault()
    const tituloLimpo = titulo.trim()
    const descricaoLimpa = descricao.trim()
    if (tituloLimpo.length < 3) {
      showToast("Informe um título com ao menos 3 caracteres.", "danger")
      return
    }
    if (descricaoLimpa.length < 5) {
      showToast("Descreva sua solicitação com ao menos 5 caracteres.", "danger")
      return
    }
    if (Number(tipo) === 5 && Number(novoLimite) <= 0) {
      showToast("Informe o novo limite desejado.", "danger")
      return
    }

    setEnviando(true)
    try {
      await solicitacoesService.criar({
        tipo: Number(tipo),
        titulo: tituloLimpo,
        descricao: descricaoLimpa,
        dadosAlteradosJson: Number(tipo) === 5 ? JSON.stringify({ novoLimite: Number(novoLimite) }) : null,
      })
      showToast("Solicitação enviada com sucesso.", "success")
      setTitulo("")
      setDescricao("")
      setNovoLimite("")
      carregar()
    } catch (e) {
      showToast(mensagemPorStatus(e, "Não foi possível enviar a solicitação."), "danger")
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="mb-2 text-2xl font-bold text-neutral-900">Minhas solicitações</h1>
      <p className="mb-6 text-sm text-neutral-600">Envie pedidos de alteração de dados, cancelamento, exclusão de conta, suporte ou aumento de limites.</p>

      <form onSubmit={enviar} className="mb-8 space-y-4 rounded-2xl border border-neutral-200 bg-white p-5 shadow-card">
        <div>
          <label htmlFor="tipo-solicitacao" className="mb-1 block text-sm font-medium text-neutral-900">Tipo de solicitação</label>
          <select
            id="tipo-solicitacao"
            value={tipo}
            onChange={(event) => setTipo(Number(event.target.value))}
            className="h-11 w-full rounded-xl border border-neutral-200 bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
          >
            {TIPOS.map((opcao) => (
              <option key={opcao.valor} value={opcao.valor}>{opcao.rotulo}</option>
            ))}
          </select>
        </div>
        <Input label="Título" value={titulo} onChange={(event) => setTitulo(event.target.value)} placeholder="Resumo da solicitação" />
        <div>
          <label htmlFor="descricao-solicitacao" className="mb-1 block text-sm font-medium text-neutral-900">Descrição</label>
          <textarea
            id="descricao-solicitacao"
            value={descricao}
            onChange={(event) => setDescricao(event.target.value)}
            rows={4}
            className="w-full rounded-xl border border-neutral-200 bg-white p-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            placeholder="Explique com detalhes o que você precisa"
          />
        </div>
        {Number(tipo) === 5 ? (
          <Input
            label="Novo limite desejado"
            type="number"
            min="1"
            value={novoLimite}
            onChange={(event) => setNovoLimite(event.target.value)}
          />
        ) : null}
        <Button type="submit" loading={enviando}>Enviar solicitação</Button>
      </form>

      {loading ? (
        <div className="h-24 animate-pulse rounded-xl bg-neutral-200" />
      ) : solicitacoes.length === 0 ? (
        <p className="rounded-xl border border-neutral-200 bg-white p-8 text-center text-sm text-neutral-500">Você ainda não enviou solicitações.</p>
      ) : (
        <div className="space-y-3">
          {solicitacoes.map((s) => {
            const info = statusInfo(s.status)
            return (
              <article key={s.id} className="rounded-xl border border-neutral-200 bg-white p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="break-words font-semibold text-neutral-900">{s.titulo}</h2>
                    <p className="mt-1 text-xs text-neutral-500">{formatDataHora(s.criadoEmUtc)}</p>
                  </div>
                  <Badge tone={info.tone}>{info.rotulo}</Badge>
                </div>
                <p className="mt-3 whitespace-pre-wrap break-words text-sm text-neutral-600">{s.descricao}</p>
                {s.motivoRecusa ? <p className="mt-3 break-words rounded-lg bg-danger/10 p-3 text-sm text-danger">Motivo: {s.motivoRecusa}</p> : null}
                {s.decididaEmUtc ? <p className="mt-2 text-xs text-neutral-500">Decidida em {formatDataHora(s.decididaEmUtc)}</p> : null}
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
