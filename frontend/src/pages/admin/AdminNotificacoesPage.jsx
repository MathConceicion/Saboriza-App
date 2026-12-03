import { useEffect, useState } from "react"
import { useUi } from "../../context/UiContext"
import { notificacoesService } from "../../services/notificacoes.service"
import { lojasAdminService } from "../../services/lojasAdmin.service"
import { Button } from "../../components/ui/Button"
import { Input } from "../../components/ui/Input"
import { formatDataHora } from "../../lib/formatters"
import { mensagemPorStatus } from "../../lib/apiErrors"
import { tipoLabel } from "../../lib/notificacoes"

function dadosValidos({ titulo, mensagem, url }) {
  const tituloLimpo = titulo.trim()
  const mensagemLimpa = mensagem.trim()
  const urlLimpa = url.trim()
  return tituloLimpo.length >= 3 && tituloLimpo.length <= 150
    && mensagemLimpa.length >= 3 && mensagemLimpa.length <= 2000
    && (urlLimpa === "" || urlLimpa.startsWith("/"))
}

const formularioVazio = { titulo: "", mensagem: "", url: "" }

export default function AdminNotificacoesPage() {
  const { showToast } = useUi()
  const [notificacoes, setNotificacoes] = useState([])
  const [naoLidas, setNaoLidas] = useState(0)
  const [loading, setLoading] = useState(true)
  const [apenasNaoLidas, setApenasNaoLidas] = useState(false)
  const [lojas, setLojas] = useState([])
  const [comunicado, setComunicado] = useState(formularioVazio)
  const [notificacaoLoja, setNotificacaoLoja] = useState({ ...formularioVazio, lojaId: "" })
  const [enviando, setEnviando] = useState(null)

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

  async function carregarLojas() {
    try {
      const r = await lojasAdminService.listar({ tamanho: 100 })
      const itens = r.items ?? r ?? []
      setLojas(itens.filter((loja) => loja.ativo !== false))
    } catch {
      setLojas([])
    }
  }

  async function enviarComunicado(event) {
    event.preventDefault()
    if (!dadosValidos(comunicado)) {
      showToast("Informe título e mensagem válidos e use uma URL interna iniciada por '/'.", "danger")
      return
    }
    setEnviando("geral")
    try {
      const r = await notificacoesService.enviarComunicadoGeral(comunicado)
      showToast(`Comunicado enviado para ${r.destinatarios ?? 0} usuário(s).`, "success")
      setComunicado(formularioVazio)
      carregar()
    } catch (e) {
      showToast(mensagemPorStatus(e, "Não foi possível enviar o comunicado."), "danger")
    } finally {
      setEnviando(null)
    }
  }

  async function enviarParaLoja(event) {
    event.preventDefault()
    if (!notificacaoLoja.lojaId) {
      showToast("Selecione uma loja.", "danger")
      return
    }
    if (!dadosValidos(notificacaoLoja)) {
      showToast("Informe título e mensagem válidos e use uma URL interna iniciada por '/'.", "danger")
      return
    }
    setEnviando("loja")
    try {
      await notificacoesService.enviarParaLoja(notificacaoLoja.lojaId, notificacaoLoja)
      showToast("Notificação enviada ao vendedor da loja.", "success")
      setNotificacaoLoja({ ...formularioVazio, lojaId: "" })
      carregar()
    } catch (e) {
      showToast(mensagemPorStatus(e, "Não foi possível enviar a notificação."), "danger")
    } finally {
      setEnviando(null)
    }
  }

  async function marcarTodasLidas() {
    try {
      await notificacoesService.marcarTodasLidas()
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

  useEffect(() => {
    carregar()
    carregarLojas()
  }, [apenasNaoLidas])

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

      <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <form onSubmit={enviarComunicado} className="rounded-xl border border-neutral-200 bg-white p-4 sm:p-5">
          <h2 className="text-base font-semibold text-neutral-900">Comunicado geral</h2>
          <p className="mt-1 text-sm text-neutral-600">Enviar uma notificação para todos os usuários ativos.</p>
          <div className="mt-4 space-y-3">
            <Input
              id="comunicado-titulo"
              label="Título"
              name="titulo"
              value={comunicado.titulo}
              onChange={(e) => setComunicado({ ...comunicado, titulo: e.target.value })}
              placeholder="Ex.: Novidade na Saboriza"
            />
            <div>
              <label htmlFor="comunicado-mensagem" className="mb-1 block text-sm font-medium text-neutral-700">Mensagem</label>
              <textarea
                id="comunicado-mensagem"
                name="mensagem"
                rows={3}
                value={comunicado.mensagem}
                onChange={(e) => setComunicado({ ...comunicado, mensagem: e.target.value })}
                className="w-full rounded-xl border border-neutral-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                placeholder="Escreva o comunicado"
              />
            </div>
            <Input
              id="comunicado-url"
              label="URL (opcional)"
              name="url"
              value={comunicado.url}
              onChange={(e) => setComunicado({ ...comunicado, url: e.target.value })}
              placeholder="/"
            />
            <Button type="submit" loading={enviando === "geral"} size="sm">
              Enviar para todos
            </Button>
          </div>
        </form>

        <form onSubmit={enviarParaLoja} className="rounded-xl border border-neutral-200 bg-white p-4 sm:p-5">
          <h2 className="text-base font-semibold text-neutral-900">Notificar loja específica</h2>
          <p className="mt-1 text-sm text-neutral-600">A notificação é entregue ao vendedor responsável pela loja.</p>
          <div className="mt-4 space-y-3">
            <div>
              <label htmlFor="notificacao-loja" className="mb-1 block text-sm font-medium text-neutral-700">Loja</label>
              <select
                id="notificacao-loja"
                name="lojaId"
                value={notificacaoLoja.lojaId}
                onChange={(e) => setNotificacaoLoja({ ...notificacaoLoja, lojaId: e.target.value })}
                className="h-11 w-full rounded-xl border border-neutral-200 bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              >
                <option value="">Selecione uma loja</option>
                {lojas.map((loja) => (
                  <option key={loja.id} value={loja.id}>{loja.nome}</option>
                ))}
              </select>
            </div>
            <Input
              id="notificacao-loja-titulo"
              label="Título"
              name="tituloLoja"
              value={notificacaoLoja.titulo}
              onChange={(e) => setNotificacaoLoja({ ...notificacaoLoja, titulo: e.target.value })}
              placeholder="Ex.: Atualização para sua loja"
            />
            <div>
              <label htmlFor="notificacao-loja-mensagem" className="mb-1 block text-sm font-medium text-neutral-700">Mensagem</label>
              <textarea
                id="notificacao-loja-mensagem"
                name="mensagemLoja"
                rows={3}
                value={notificacaoLoja.mensagem}
                onChange={(e) => setNotificacaoLoja({ ...notificacaoLoja, mensagem: e.target.value })}
                className="w-full rounded-xl border border-neutral-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                placeholder="Escreva a mensagem"
              />
            </div>
            <Input
              id="notificacao-loja-url"
              label="URL (opcional)"
              name="urlLoja"
              value={notificacaoLoja.url}
              onChange={(e) => setNotificacaoLoja({ ...notificacaoLoja, url: e.target.value })}
              placeholder="/vendedor/dashboard"
            />
            <Button type="submit" loading={enviando === "loja"} size="sm">
              Enviar notificação
            </Button>
          </div>
        </form>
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
                  <h3 className="min-w-0 break-words text-sm font-medium text-neutral-900">{n.titulo}</h3>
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
