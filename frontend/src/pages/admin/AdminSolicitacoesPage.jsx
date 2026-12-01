import { useEffect, useRef, useState } from "react"
import { useUi } from "../../context/UiContext"
import { solicitacoesAdminService } from "../../services/solicitacoesAdmin.service"
import { Button } from "../../components/ui/Button"
import { Input } from "../../components/ui/Input"
import { Badge } from "../../components/ui/Badge"
import { Modal } from "../../components/ui/Modal"
import { formatDataHora } from "../../lib/formatters"
import { mensagemPorStatus } from "../../lib/apiErrors"
import { useDebouncedValue } from "../../hooks/useDebouncedValue"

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

function tipoRotulo(tipo) {
  return TIPOS.find((opcao) => opcao.valor === Number(tipo))?.rotulo ?? tipo
}

export default function AdminSolicitacoesPage() {
  const { showToast } = useUi()
  const pedidoRef = useRef(0)
  const [solicitacoes, setSolicitacoes] = useState([])
  const [total, setTotal] = useState(0)
  const [carregando, setCarregando] = useState(false)
  const [busca, setBusca] = useState("")
  const [filtros, setFiltros] = useState({ status: "", tipo: "", busca: "", pagina: 1, tamanho: 20 })
  const buscaDebounced = useDebouncedValue(busca)
  const [selecionada, setSelecionada] = useState(null)
  const [acao, setAcao] = useState(null)
  const [motivoRecusa, setMotivoRecusa] = useState("")
  const [processando, setProcessando] = useState(false)

  useEffect(() => {
    setFiltros((atual) => (atual.busca === buscaDebounced ? atual : { ...atual, busca: buscaDebounced, pagina: 1 }))
  }, [buscaDebounced])

  async function carregar() {
    const pedido = ++pedidoRef.current
    setCarregando(true)
    try {
      const r = await solicitacoesAdminService.listar({
        status: filtros.status || undefined,
        tipo: filtros.tipo || undefined,
        busca: filtros.busca || undefined,
        pagina: filtros.pagina,
        tamanho: filtros.tamanho,
      })
      if (pedido !== pedidoRef.current) return
      setSolicitacoes(r.items ?? r ?? [])
      setTotal(r.totalCount ?? r.total ?? 0)
    } catch (e) {
      if (pedido === pedidoRef.current) showToast(mensagemPorStatus(e, "Não foi possível listar solicitações."), "danger")
    } finally {
      if (pedido === pedidoRef.current) setCarregando(false)
    }
  }

  useEffect(() => { carregar() }, [filtros.status, filtros.tipo, filtros.busca, filtros.pagina])

  function abrirAcao(solicitacao, novaAcao) {
    setSelecionada(solicitacao)
    setAcao(novaAcao)
    setMotivoRecusa("")
  }

  async function confirmarAcao() {
    if (!selecionada || !acao) return
    if (acao === "recusar" && !motivoRecusa.trim()) {
      showToast("Informe o motivo da recusa.", "danger")
      return
    }
    setProcessando(true)
    try {
      if (acao === "aprovar") await solicitacoesAdminService.aprovar(selecionada.id)
      else await solicitacoesAdminService.recusar(selecionada.id, motivoRecusa.trim())
      showToast(acao === "aprovar" ? "Solicitação aprovada." : "Solicitação recusada.", "success")
      setSelecionada(null)
      setAcao(null)
      carregar()
    } catch (e) {
      showToast(mensagemPorStatus(e, "Não foi possível concluir a ação."), "danger")
    } finally {
      setProcessando(false)
    }
  }

  return (
    <div>
      <div className="mb-5 flex flex-col gap-4 sm:mb-6 xl:flex-row xl:items-start xl:justify-between">
        <div>
          <h1 className="font-display text-xl font-bold text-neutral-900 sm:text-2xl">Solicitações</h1>
          <p className="text-sm text-neutral-600 sm:text-base">Analise e decida sobre os pedidos enviados pelos usuários.</p>
        </div>
        <div className="grid w-full grid-cols-1 gap-3 sm:flex xl:w-auto">
          <div className="sm:flex-1 xl:w-56 xl:flex-none">
            <Input
              placeholder="Buscar por solicitação ou usuário"
              value={busca}
              onChange={(event) => setBusca(event.target.value)}
            />
          </div>
          <select
            value={filtros.status}
            onChange={(event) => setFiltros({ ...filtros, status: event.target.value, pagina: 1 })}
            className="h-11 w-full rounded-xl border border-neutral-200 bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary sm:w-40"
            aria-label="Filtrar por status"
          >
            <option value="">Todos os status</option>
            <option value="1">Pendentes</option>
            <option value="2">Aprovadas</option>
            <option value="3">Recusadas</option>
          </select>
          <select
            value={filtros.tipo}
            onChange={(event) => setFiltros({ ...filtros, tipo: event.target.value, pagina: 1 })}
            className="h-11 w-full rounded-xl border border-neutral-200 bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary sm:w-52"
            aria-label="Filtrar por tipo"
          >
            <option value="">Todos os tipos</option>
            {TIPOS.map((opcao) => (
              <option key={opcao.valor} value={opcao.valor}>{opcao.rotulo}</option>
            ))}
          </select>
        </div>
      </div>

      {solicitacoes.length === 0 ? (
        <div aria-busy={carregando} className={`rounded-xl border border-neutral-200 bg-white p-8 text-center text-neutral-500 ${carregando ? "opacity-60" : ""}`}>
          Nenhuma solicitação encontrada.
        </div>
      ) : (
        <>
          <div aria-busy={carregando} className={`space-y-3 transition-opacity xl:hidden ${carregando ? "opacity-60" : ""}`}>
            {solicitacoes.map((s) => {
              const info = statusInfo(s.status)
              return (
                <article key={s.id} className="rounded-xl border border-neutral-200 bg-white p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="font-semibold text-neutral-900">{s.titulo}</h2>
                      <p className="mt-1 text-xs text-neutral-500">{tipoRotulo(s.tipo)} • {formatDataHora(s.criadoEmUtc)}</p>
                    </div>
                    <Badge tone={info.tone}>{info.rotulo}</Badge>
                  </div>
                  <p className="mt-2 text-sm text-neutral-600">{s.usuarioNome} — {s.usuarioEmail}</p>
                  <p className="mt-2 line-clamp-3 text-sm text-neutral-600">{s.descricao}</p>
                  {s.status === "Pendente" ? (
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <Button size="sm" variant="success" onClick={() => abrirAcao(s, "aprovar")}>Aprovar</Button>
                      <Button size="sm" variant="danger" onClick={() => abrirAcao(s, "recusar")}>Recusar</Button>
                    </div>
                  ) : null}
                </article>
              )
            })}
          </div>

          <div aria-busy={carregando} className={`hidden overflow-x-auto rounded-xl border border-neutral-200 bg-white transition-opacity xl:block ${carregando ? "opacity-60" : ""}`}>
            <table className="w-full min-w-[880px] text-sm">
              <thead>
                <tr className="border-b border-neutral-200 text-left text-neutral-600">
                  <th className="p-3">Solicitação</th>
                  <th className="p-3">Usuário</th>
                  <th className="p-3">Tipo</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Data</th>
                  <th className="p-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody>
                {solicitacoes.map((s) => {
                  const info = statusInfo(s.status)
                  return (
                    <tr key={s.id} className="border-b border-neutral-100 last:border-0">
                      <td className="p-3">
                        <div className="font-semibold">{s.titulo}</div>
                        <div className="text-xs text-neutral-500">{s.id.slice(0, 8).toUpperCase()}</div>
                      </td>
                      <td className="p-3">
                        <div>{s.usuarioNome}</div>
                        <div className="text-xs text-neutral-500">{s.usuarioEmail}</div>
                      </td>
                      <td className="p-3">{tipoRotulo(s.tipo)}</td>
                      <td className="p-3"><Badge tone={info.tone}>{info.rotulo}</Badge></td>
                      <td className="whitespace-nowrap p-3 text-neutral-600">{formatDataHora(s.criadoEmUtc)}</td>
                      <td className="p-3">
                        {s.status === "Pendente" ? (
                          <div className="flex justify-end gap-2">
                            <Button size="sm" variant="success" onClick={() => abrirAcao(s, "aprovar")}>Aprovar</Button>
                            <Button size="sm" variant="danger" onClick={() => abrirAcao(s, "recusar")}>Recusar</Button>
                          </div>
                        ) : (
                          <span className="block text-right text-xs text-neutral-500">
                            {s.decididaEmUtc ? formatDataHora(s.decididaEmUtc) : "—"}
                          </span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-neutral-600">Exibindo {solicitacoes.length} de {total} solicitações</p>
            <div className="grid grid-cols-2 gap-2 sm:flex">
              <Button size="sm" disabled={filtros.pagina === 1 || carregando} onClick={() => setFiltros({ ...filtros, pagina: filtros.pagina - 1 })}>Anterior</Button>
              <Button size="sm" disabled={solicitacoes.length < filtros.tamanho || carregando} onClick={() => setFiltros({ ...filtros, pagina: filtros.pagina + 1 })}>Próxima</Button>
            </div>
          </div>
        </>
      )}

      <Modal
        open={Boolean(acao)}
        onClose={() => { if (!processando) setAcao(null) }}
        title={acao === "aprovar" ? "Aprovar solicitação" : "Recusar solicitação"}
      >
        <p className="mb-4">
          {acao === "aprovar" ? "Confirmar a aprovação da" : "Confirmar a recusa da"} solicitação <strong>{selecionada?.titulo}</strong>?
        </p>
        {acao === "recusar" ? (
          <Input label="Motivo da recusa" value={motivoRecusa} onChange={(event) => setMotivoRecusa(event.target.value)} />
        ) : (
          <p className="mb-4 text-sm text-neutral-600">O solicitante será notificado da decisão.</p>
        )}
        <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={() => setAcao(null)} disabled={processando}>Cancelar</Button>
          <Button variant={acao === "aprovar" ? "success" : "danger"} loading={processando} onClick={confirmarAcao}>
            {acao === "aprovar" ? "Aprovar" : "Recusar"}
          </Button>
        </div>
      </Modal>
    </div>
  )
}
