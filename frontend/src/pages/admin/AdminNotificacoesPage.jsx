import { useEffect, useState } from "react"
import { useUi } from "../../context/UiContext"
import { notificacoesService } from "../../services/notificacoes.service"
import { Button } from "../../components/ui/Button"
import { formatDataHora } from "../../lib/formatters"
import { mensagemPorStatus } from "../../lib/apiErrors"

const TIPO_OPCOES = [
  { valor: 1, rotulo: "Solicitação de Loja" },
  { valor: 2, rotulo: "Novo Usuário" },
  { valor: 3, rotulo: "Loja Aprovada" },
  { valor: 4, rotulo: "Loja Recusada" },
  { valor: 5, rotulo: "Loja Suspensa" },
  { valor: 6, rotulo: "Usuário Bloqueado" },
  { valor: 7, rotulo: "Sistema" },
  { valor: 8, rotulo: "Solicitação" },
]

function tipoLabel(tipo) {
  const t = TIPO_OPCOES.find((x) => x.valor === tipo)
  return t ? t.rotulo : "—"
}

export default function AdminNotificacoesPage() {
  const { showToast } = useUi()
  const [notificacoes, setNotificacoes] = useState([])
  const [naoLidas, setNaoLidas] = useState(0)
  const [loading, setLoading] = useState(true)
  const [apenasNaoLidas, setApenasNaoLidas] = useState(false)

  async function carregar() {
    setLoading(true)
    try {
      const [r, c] = await Promise.all([
        notificacoesService.listar({ apenasNaoLidas, tamanho: 50 }),
        notificacoesService.contarNaoLidas(),
      ])
      setNotificacoes(r.items ?? r ?? [])
      setNaoLidas(c.naoLidas ?? 0)
    } catch (e) {
      showToast(mensagemPorStatus(e, "Não foi possível carregar notificações."), "danger")
    } finally {
      setLoading(false)
    }
  }

  async function marcarTodasLidas() {
    try {
      await Promise.all(notificacoes.filter((n) => !n.lida).map((n) => notificacoesService.marcarLida(n.id)))
      setNotificacoes(notificacoes.map((n) => ({ ...n, lida: true })))
      setNaoLidas(0)
      showToast("Todas as notificações foram marcadas como lidas.", "success")
    } catch (e) {
      showToast(mensagemPorStatus(e, "Não foi possível marcar as notificações."), "danger")
    }
  }

  async function marcarLida(id) {
    try {
      await notificacoesService.marcarLida(id)
      setNotificacoes(notificacoes.map((n) => (n.id === id ? { ...n, lida: true } : n)))
      setNaoLidas((prev) => Math.max(0, prev - 1))
    } catch {}
  }

  useEffect(() => { carregar() }, [apenasNaoLidas])

  if (loading) return (
    <div className="flex min-h-[320px] items-center justify-center">
      <div className="h-8 w-48 rounded bg-neutral-200 animate-pulse" />
    </div>
  )

  return (
    <div>
      <div className="mb-5 flex flex-col gap-3 sm:mb-6 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="font-display text-xl font-bold text-neutral-900 sm:text-2xl">Central de Notificações</h1>
          <p className="text-sm text-neutral-600 sm:text-base">Acompanhe eventos administrativos da plataforma Saboriza.</p>
        </div>
        <Button
          variant={naoLidas > 0 ? "danger" : "ghost"}
          size="sm"
          onClick={marcarTodasLidas}
          disabled={naoLidas === 0}
          className="w-full shrink-0 sm:w-auto"
        >
          Marcar todas como lidas ({naoLidas})
        </Button>
      </div>

      <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
        <div className="flex items-center justify-between border-b border-neutral-200 p-3">
          <label className="flex cursor-pointer select-none items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={apenasNaoLidas}
              onChange={(e) => setApenasNaoLidas(e.target.checked)}
              className="rounded text-primary focus:ring-primary"
            />
            Apenas não lidas
          </label>
        </div>
        <div className="divide-y divide-neutral-100">
          {notificacoes.length === 0 ? (
            <div className="p-6 text-center text-neutral-500">
              Nenhuma notificação encontrada.
            </div>
          ) : (
            notificacoes.map((n) => (
              <div
                key={n.id}
                role="button"
                tabIndex={0}
                onClick={() => marcarLida(n.id)}
                onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); marcarLida(n.id) } }}
                className={`cursor-pointer p-4 transition-colors hover:bg-neutral-50 ${!n.lida ? "bg-blue-50" : "bg-white"}`}
              >
                <div className="mb-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="text-xs font-semibold text-primary">{tipoLabel(n.tipo)}</span>
                  {!n.lida ? <span className="h-2 w-2 rounded-full bg-danger" aria-label="Não lida" /> : null}
                  <span className="ml-auto text-xs text-neutral-400">{formatDataHora(n.criadoEmUtc)}</span>
                </div>
                <div className="mb-1 flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-medium text-neutral-900">{n.titulo}</h3>
                  {n.url ? (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={(e) => { e.stopPropagation(); window.location.href = n.url }}
                      className="shrink-0 px-2 text-xs font-semibold text-primary"
                    >
                      Ver detalhes
                    </Button>
                  ) : null}
                </div>
                <p className="line-clamp-2 text-sm text-neutral-600">{n.mensagem}</p>
              </div>
            ))
          )}
        </div>
      </div>

      {notificacoes.length > 0 && (
        <div className="mt-4 text-sm text-neutral-600">
          {naoLidas === 1 ? "1 notificação não lida." : `${naoLidas} notificações não lidas.`}
        </div>
      )}
    </div>
  )
}
