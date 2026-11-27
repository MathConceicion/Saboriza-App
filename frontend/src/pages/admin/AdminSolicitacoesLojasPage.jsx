import { useEffect, useRef, useState } from "react"
import { useUi } from "../../context/UiContext"
import { solicitacoesLojasService } from "../../services/solicitacoesLojas.service"
import { Button } from "../../components/ui/Button"
import { Input } from "../../components/ui/Input"
import { Badge } from "../../components/ui/Badge"
import { Modal } from "../../components/ui/Modal"
import { formatDataHora } from "../../lib/formatters"
import { mensagemPorStatus } from "../../lib/apiErrors"
import { useDebouncedValue } from "../../hooks/useDebouncedValue"

const STATUS_OPCOES = [
  { valor: "", rotulo: "Todas" },
  { valor: "1", rotulo: "Pendentes" },
  { valor: "4", rotulo: "Em Análise" },
  { valor: "2", rotulo: "Aprovadas" },
  { valor: "3", rotulo: "Recusadas" },
]

function badgeParaStatus(status) {
  const map = {
    1: { tone: "warning", rotulo: "Pendente" },
    4: { tone: "info", rotulo: "Em Análise" },
    2: { tone: "success", rotulo: "Aprovada" },
    3: { tone: "danger", rotulo: "Recusada" },
  }
  return map[status] || { tone: "neutral", rotulo: "—" }
}

export default function AdminSolicitacoesLojasPage() {
  const { showToast } = useUi()
  const pedidoRef = useRef(0)
  const [solicitacoes, setSolicitacoes] = useState([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [carregando, setCarregando] = useState(false)
  const [busca, setBusca] = useState("")
  const [filtros, setFiltros] = useState({ status: "", busca: "", pagina: 1, tamanho: 20 })
  const buscaDebounced = useDebouncedValue(busca)

  useEffect(() => {
    setFiltros((atual) => (atual.busca === buscaDebounced ? atual : { ...atual, busca: buscaDebounced, pagina: 1 }))
  }, [buscaDebounced])

  const [modalAberta, setModalAberta] = useState(false)
  const [selecionada, setSelecionada] = useState(null)
  const [acaoModal, setAcaoModal] = useState(null)
  const [motivoRecusa, setMotivoRecusa] = useState("")

  async function carregar() {
    const pedido = ++pedidoRef.current
    setCarregando(true)
    try {
      const r = await solicitacoesLojasService.listar({
        status: filtros.status || undefined,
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
      if (pedido === pedidoRef.current) {
        setCarregando(false)
        setLoading(false)
      }
    }
  }

  useEffect(() => { carregar() }, [filtros.status, filtros.busca, filtros.pagina])

  function handleAprovar(solicitacao) {
    setSelecionada(solicitacao)
    setAcaoModal("aprovar")
    setModalAberta(true)
  }

  function handleRecusar(solicitacao) {
    setSelecionada(solicitacao)
    setAcaoModal("recusar")
    setMotivoRecusa("")
    setModalAberta(true)
  }

  function handleAnalise(solicitacao) {
    setSelecionada(solicitacao)
    setAcaoModal("analise")
    setModalAberta(true)
  }

  async function executarAcao() {
    if (!selecionada) return
    try {
      if (acaoModal === "aprovar") {
        await solicitacoesLojasService.aprovar(selecionada.vendedorId)
        showToast("Loja aprovada com sucesso.", "success")
      } else if (acaoModal === "recusar") {
        if (!motivoRecusa.trim()) {
          showToast("Informe o motivo da recusa.", "danger")
          return
        }
        await solicitacoesLojasService.recusar(selecionada.vendedorId, motivoRecusa.trim())
        showToast("Solicitação recusada.", "success")
      } else if (acaoModal === "analise") {
        await solicitacoesLojasService.definirEmAnalise(selecionada.vendedorId)
        showToast("Solicitação enviada para análise.", "success")
      }
      setModalAberta(false)
      carregar()
    } catch (e) {
      showToast(mensagemPorStatus(e, "Não foi possível concluir a ação."), "danger")
    }
  }

  if (loading) return (
    <div className="flex min-h-[320px] items-center justify-center">
      <div className="h-8 w-48 rounded bg-neutral-200 animate-pulse" />
    </div>
  )

  return (
    <div>
      <div className="mb-5 flex flex-col gap-4 sm:mb-6 xl:flex-row xl:items-start xl:justify-between">
        <div>
          <h1 className="font-display text-xl font-bold text-neutral-900 sm:text-2xl">Solicitações de Lojas</h1>
          <p className="text-sm text-neutral-600 sm:text-base">Aprove, recuse ou encaminhe para análise as solicitações de abertura de lojas.</p>
        </div>
        <div className="grid w-full grid-cols-1 gap-3 sm:flex xl:w-auto">
          <div className="sm:w-64">
            <Input
              placeholder="Buscar por loja, proprietário ou e-mail"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
          </div>
          <select
            value={filtros.status}
            onChange={(e) => setFiltros({ ...filtros, status: e.target.value, pagina: 1 })}
            className="h-11 w-full rounded-xl border border-neutral-200 bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary sm:w-44"
            aria-label="Filtrar por status"
          >
            {STATUS_OPCOES.map((o) => (
              <option key={o.valor} value={o.valor}>{o.rotulo}</option>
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
              const badge = badgeParaStatus(s.status.valor)
              return (
                <article key={s.vendedorId} className="rounded-xl border border-neutral-200 bg-white p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="font-semibold text-neutral-900">{s.nomeLoja}</h2>
                      <p className="mt-1 break-words text-xs text-neutral-500">{s.enderecoComercial} — {s.cep}</p>
                    </div>
                    <Badge tone={badge.tone}>{badge.rotulo}</Badge>
                  </div>
                  <dl className="mt-3 space-y-2 text-sm">
                    <div className="flex justify-between gap-3">
                      <dt className="shrink-0 text-neutral-500">Proprietário</dt>
                      <dd className="break-words text-right font-medium">{s.nomeProprietario}</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="shrink-0 text-neutral-500">E-mail</dt>
                      <dd className="break-all text-right">{s.emailProprietario}</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="shrink-0 text-neutral-500">Categoria</dt>
                      <dd className="text-right">{s.categoria}</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="shrink-0 text-neutral-500">Solicitada em</dt>
                      <dd className="text-right text-neutral-600">{formatDataHora(s.criadoEmUtc)}</dd>
                    </div>
                  </dl>
                  {(s.status.valor === 1 || s.status.valor === 4) ? (
                    <div className="mt-4 grid grid-cols-2 gap-2">
                      <Button size="sm" variant="primary" onClick={() => handleAprovar(s)} className="w-full">Aprovar</Button>
                      <Button size="sm" variant="danger" onClick={() => handleRecusar(s)} className="w-full">Recusar</Button>
                      {s.status.valor === 1 ? (
                        <Button size="sm" variant="ghost" onClick={() => handleAnalise(s)} className="col-span-2 w-full">Enviar para análise</Button>
                      ) : null}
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
                  <th className="p-3">Loja</th>
                  <th className="p-3">Proprietário</th>
                  <th className="p-3">E-mail</th>
                  <th className="p-3">Categoria</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Data Solicitação</th>
                  <th className="p-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody>
                {solicitacoes.map((s) => {
                  const badge = badgeParaStatus(s.status.valor)
                  return (
                    <tr key={s.vendedorId} className="border-b border-neutral-100 transition-colors last:border-0 hover:bg-neutral-50">
                      <td className="p-3">
                        <div className="font-semibold">{s.nomeLoja}</div>
                        <div className="text-xs text-neutral-500">{s.enderecoComercial} — {s.cep}</div>
                      </td>
                      <td className="p-3">{s.nomeProprietario}</td>
                      <td className="p-3">{s.emailProprietario}</td>
                      <td className="p-3">{s.categoria}</td>
                      <td className="p-3"><Badge tone={badge.tone}>{badge.rotulo}</Badge></td>
                      <td className="whitespace-nowrap p-3 text-neutral-600">{formatDataHora(s.criadoEmUtc)}</td>
                      <td className="p-3">
                        <div className="flex flex-wrap justify-end gap-2">
                          {(s.status.valor === 1 || s.status.valor === 4) ? (
                            <>
                              <Button size="sm" variant="primary" onClick={() => handleAprovar(s)}>Aprovar</Button>
                              <Button size="sm" variant="danger" onClick={() => handleRecusar(s)}>Recusar</Button>
                            </>
                          ) : null}
                          {s.status.valor === 1 ? (
                            <Button size="sm" variant="ghost" onClick={() => handleAnalise(s)}>Análise</Button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {solicitacoes.length > 0 && (
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-neutral-600">Exibindo {solicitacoes.length} de {total} solicitações</p>
          <div className="grid grid-cols-2 gap-2 sm:flex">
            <Button size="sm" disabled={filtros.pagina === 1 || carregando} onClick={() => setFiltros({ ...filtros, pagina: filtros.pagina - 1 })}>
              Anterior
            </Button>
            <Button size="sm" disabled={solicitacoes.length < filtros.tamanho || carregando} onClick={() => setFiltros({ ...filtros, pagina: filtros.pagina + 1 })}>
              Próxima
            </Button>
          </div>
        </div>
      )}

      <Modal open={modalAberta} onClose={() => setModalAberta(false)} title={acaoModal === "aprovar" ? "Aprovar Loja" : acaoModal === "recusar" ? "Recusar Solicitação" : "Enviar para Análise"}>
        {acaoModal === "aprovar" && (
          <>
            <p className="mb-4">Tem certeza que deseja aprovar a loja <strong>{selecionada?.nomeLoja}</strong>?</p>
            <p className="mb-4 text-sm text-neutral-600">O proprietário receberá uma notificação e poderá acessar o gerenciamento da loja.</p>
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button variant="ghost" onClick={() => setModalAberta(false)}>Cancelar</Button>
              <Button variant="primary" onClick={executarAcao}>Confirmar Aprovação</Button>
            </div>
          </>
        )}
        {acaoModal === "recusar" && (
          <>
            <p className="mb-4">Informe o motivo da recusa para a loja <strong>{selecionada?.nomeLoja}</strong>:</p>
            <Input label="Motivo" value={motivoRecusa} onChange={(e) => setMotivoRecusa(e.target.value)} required />
            <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button variant="ghost" onClick={() => setModalAberta(false)}>Cancelar</Button>
              <Button variant="danger" disabled={!motivoRecusa.trim()} onClick={executarAcao}>Confirmar Recusa</Button>
            </div>
          </>
        )}
        {acaoModal === "analise" && (
          <>
            <p className="mb-4">Tem certeza que deseja encaminhar a loja <strong>{selecionada?.nomeLoja}</strong> para análise?</p>
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button variant="ghost" onClick={() => setModalAberta(false)}>Cancelar</Button>
              <Button variant="primary" onClick={executarAcao}>Confirmar Análise</Button>
            </div>
          </>
        )}
      </Modal>
    </div>
  )
}
