import { useEffect, useRef, useState } from "react"
import { useUi } from "../../context/UiContext"
import { lojasAdminService } from "../../services/lojasAdmin.service"
import { Button } from "../../components/ui/Button"
import { Input } from "../../components/ui/Input"
import { Badge } from "../../components/ui/Badge"
import { Modal } from "../../components/ui/Modal"
import { formatDataHora, formatPreco } from "../../lib/formatters"
import { mensagemPorStatus } from "../../lib/apiErrors"
import { useDebouncedValue } from "../../hooks/useDebouncedValue"

export default function AdminLojasPage() {
  const { showToast } = useUi()
  const pedidoRef = useRef(0)
  const [lojas, setLojas] = useState([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [carregando, setCarregando] = useState(false)
  const [busca, setBusca] = useState("")
  const [filtros, setFiltros] = useState({ busca: "", ativo: null, aprovado: null, pagina: 1, tamanho: 20 })
  const buscaDebounced = useDebouncedValue(busca)
  const [detalhe, setDetalhe] = useState(null)
  const [detalheAberto, setDetalheAberto] = useState(false)
  const [carregandoDetalhe, setCarregandoDetalhe] = useState(false)
  const [lojaParaExcluir, setLojaParaExcluir] = useState(null)
  const [exclusaoAberta, setExclusaoAberta] = useState(false)
  const [excluindo, setExcluindo] = useState(false)

  useEffect(() => {
    setFiltros((atual) => (atual.busca === buscaDebounced ? atual : { ...atual, busca: buscaDebounced, pagina: 1 }))
  }, [buscaDebounced])

  async function carregar() {
    const pedido = ++pedidoRef.current
    setCarregando(true)
    try {
      const r = await lojasAdminService.listar({
        busca: filtros.busca || undefined,
        ativo: filtros.ativo,
        aprovado: filtros.aprovado,
        pagina: filtros.pagina,
        tamanho: filtros.tamanho,
      })
      if (pedido !== pedidoRef.current) return
      setLojas(r.items ?? r ?? [])
      setTotal(r.totalCount ?? r.total ?? 0)
    } catch (e) {
      if (pedido === pedidoRef.current) showToast(mensagemPorStatus(e, "Não foi possível listar lojas."), "danger")
    } finally {
      if (pedido === pedidoRef.current) {
        setCarregando(false)
        setLoading(false)
      }
    }
  }

  useEffect(() => { carregar() }, [filtros.busca, filtros.ativo, filtros.aprovado, filtros.pagina])

  function handleSuspender(loja) {
    if (!confirm(`Suspender a loja "${loja.nome}"?`)) return
    lojasAdminService
      .suspender(loja.id)
      .then(() => { showToast("Loja suspensa com sucesso.", "success"); carregar() })
      .catch((e) => showToast(mensagemPorStatus(e, "Não foi possível suspender."), "danger"))
  }

  function handleReativar(loja) {
    if (!confirm(`Reativar a loja "${loja.nome}"?`)) return
    lojasAdminService
      .reativar(loja.id)
      .then(() => { showToast("Loja reativada com sucesso.", "success"); carregar() })
      .catch((e) => showToast(mensagemPorStatus(e, "Não foi possível reativar."), "danger"))
  }

  async function handleDetalhes(loja) {
    setDetalheAberto(true)
    setDetalhe(null)
    setCarregandoDetalhe(true)
    try {
      setDetalhe(await lojasAdminService.obter(loja.id))
    } catch (e) {
      setDetalheAberto(false)
      showToast(mensagemPorStatus(e, "Não foi possível carregar os detalhes."), "danger")
    } finally {
      setCarregandoDetalhe(false)
    }
  }

  function handleAbrirExclusao(loja) {
    setLojaParaExcluir(loja)
    setExclusaoAberta(true)
  }

  async function handleConfirmarExclusao() {
    if (!lojaParaExcluir) return
    setExcluindo(true)
    try {
      await lojasAdminService.excluir(lojaParaExcluir.id)
      showToast("Loja excluída com sucesso.", "success")
      setExclusaoAberta(false)
      setLojaParaExcluir(null)
      if (detalhe?.id === lojaParaExcluir.id) setDetalheAberto(false)
      carregar()
    } catch (e) {
      showToast(mensagemPorStatus(e, "Não foi possível excluir a loja."), "danger")
    } finally {
      setExcluindo(false)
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
          <h1 className="font-display text-xl font-bold text-neutral-900 sm:text-2xl">Gerenciamento de Lojas</h1>
          <p className="text-sm text-neutral-600 sm:text-base">Suspenda, reative e acompanhe todas as lojas da plataforma.</p>
        </div>
        <div className="grid w-full grid-cols-1 gap-3 sm:flex xl:w-auto">
          <div className="sm:flex-1 xl:w-56 xl:flex-none">
            <Input
              placeholder="Buscar por loja ou proprietário"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
          </div>
          <select
            value={filtros.ativo === null ? "" : filtros.ativo ? "1" : "0"}
            onChange={(e) => setFiltros({ ...filtros, ativo: e.target.value === "" ? null : e.target.value === "1", pagina: 1 })}
            className="h-11 w-full rounded-xl border border-neutral-200 bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary sm:w-36"
            aria-label="Filtrar por situação"
          >
            <option value="">Todas as situações</option>
            <option value="1">Ativas</option>
            <option value="0">Suspensas</option>
          </select>
          <select
            value={filtros.aprovado === null ? "" : filtros.aprovado ? "1" : "0"}
            onChange={(e) => setFiltros({ ...filtros, aprovado: e.target.value === "" ? null : e.target.value === "1", pagina: 1 })}
            className="h-11 w-full rounded-xl border border-neutral-200 bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary sm:w-40"
            aria-label="Filtrar por aprovação"
          >
            <option value="">Todas as aprovações</option>
            <option value="1">Aprovadas</option>
            <option value="0">Não Aprovadas</option>
          </select>
        </div>
      </div>

      {lojas.length === 0 ? (
        <div aria-busy={carregando} className={`rounded-xl border border-neutral-200 bg-white p-8 text-center text-neutral-500 ${carregando ? "opacity-60" : ""}`}>
          Nenhuma loja encontrada.
        </div>
      ) : (
        <>
          <div aria-busy={carregando} className={`space-y-3 transition-opacity xl:hidden ${carregando ? "opacity-60" : ""}`}>
            {lojas.map((l) => (
              <article key={l.id} className="rounded-xl border border-neutral-200 bg-white p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="font-semibold text-neutral-900">{l.nome}</h2>
                    <p className="mt-1 break-words text-xs text-neutral-500">{l.enderecoComercial}</p>
                  </div>
                  {l.ativo ? <Badge tone="success">Ativa</Badge> : <Badge tone="danger">Suspensa</Badge>}
                </div>
                <dl className="mt-3 space-y-2 text-sm">
                  <div className="flex justify-between gap-3">
                    <dt className="shrink-0 text-neutral-500">Proprietário</dt>
                    <dd className="break-words text-right font-medium">{l.nomeProprietario}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="shrink-0 text-neutral-500">Categoria</dt>
                    <dd className="text-right">{l.categoria}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="shrink-0 text-neutral-500">Produtos</dt>
                    <dd className="text-right">{l.totalProdutos}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="shrink-0 text-neutral-500">Criação</dt>
                    <dd className="text-right text-neutral-600">{formatDataHora(l.criadoEmUtc)}</dd>
                  </div>
                </dl>
                <div className="mt-4 grid grid-cols-1 gap-2">
                  <Button size="sm" variant="secondary" onClick={() => handleDetalhes(l)}>Ver detalhes</Button>
                  <div className="grid grid-cols-2 gap-2">
                    {l.ativo ? (
                      <Button size="sm" variant="danger" onClick={() => handleSuspender(l)}>Suspender</Button>
                    ) : (
                      <Button size="sm" variant="success" onClick={() => handleReativar(l)}>Reativar</Button>
                    )}
                    <Button size="sm" variant="danger" onClick={() => handleAbrirExclusao(l)}>Excluir</Button>
                  </div>
                </div>
              </article>
            ))}
          </div>

          <div aria-busy={carregando} className={`hidden overflow-x-auto rounded-xl border border-neutral-200 bg-white transition-opacity xl:block ${carregando ? "opacity-60" : ""}`}>
            <table className="w-full min-w-[900px] text-sm">
              <thead>
                <tr className="border-b border-neutral-200 text-left text-neutral-600">
                  <th className="p-3">Loja</th>
                  <th className="p-3">Proprietário</th>
                  <th className="p-3">Categoria</th>
                  <th className="p-3">Produtos</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Criação</th>
                  <th className="p-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody>
                {lojas.map((l) => (
                  <tr key={l.id} className="border-b border-neutral-100 transition-colors last:border-0 hover:bg-neutral-50">
                    <td className="p-3">
                      <div className="font-semibold">{l.nome}</div>
                      <div className="text-xs text-neutral-500">{l.enderecoComercial} — {l.categoria}</div>
                    </td>
                    <td className="p-3">{l.nomeProprietario}</td>
                    <td className="p-3">{l.categoria}</td>
                    <td className="p-3">{l.totalProdutos}</td>
                    <td className="p-3">
                      {l.ativo ? <Badge tone="success">Ativa</Badge> : <Badge tone="danger">Suspensa</Badge>}
                    </td>
                    <td className="whitespace-nowrap p-3 text-neutral-600">{formatDataHora(l.criadoEmUtc)}</td>
                    <td className="p-3">
                      <div className="flex flex-wrap justify-end gap-2">
                        <Button size="sm" variant="secondary" onClick={() => handleDetalhes(l)}>Detalhes</Button>
                        {l.ativo ? (
                          <Button size="sm" variant="danger" onClick={() => handleSuspender(l)}>Suspender</Button>
                        ) : (
                          <Button size="sm" variant="success" onClick={() => handleReativar(l)}>Reativar</Button>
                        )}
                        <Button size="sm" variant="danger" onClick={() => handleAbrirExclusao(l)}>Excluir</Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {lojas.length > 0 && (
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-neutral-600">Exibindo {lojas.length} de {total} lojas</p>
          <div className="grid grid-cols-2 gap-2 sm:flex">
            <Button size="sm" disabled={filtros.pagina === 1 || carregando} onClick={() => setFiltros({ ...filtros, pagina: filtros.pagina - 1 })}>
              Anterior
            </Button>
            <Button size="sm" disabled={lojas.length < filtros.tamanho || carregando} onClick={() => setFiltros({ ...filtros, pagina: filtros.pagina + 1 })}>
              Próxima
            </Button>
          </div>
        </div>
      )}

      <Modal open={detalheAberto} onClose={() => setDetalheAberto(false)} title="Detalhes da loja">
        {carregandoDetalhe ? (
          <div className="flex min-h-[180px] items-center justify-center">
            <div className="h-8 w-40 rounded bg-neutral-200 animate-pulse" />
          </div>
        ) : detalhe ? (
          <div className="space-y-3 text-sm">
            {detalhe.fotoUrl ? <img src={detalhe.fotoUrl} alt={detalhe.nome} className="h-36 w-full rounded-xl object-cover" /> : null}
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="font-semibold text-neutral-900">{detalhe.nome}</h3>
                {detalhe.descricao ? <p className="mt-1 text-neutral-600">{detalhe.descricao}</p> : null}
              </div>
              <div className="flex shrink-0 flex-wrap justify-end gap-1">
                <Badge tone={detalhe.ativo ? "success" : "danger"}>{detalhe.ativo ? "Ativa" : "Suspensa"}</Badge>
                <Badge tone={detalhe.aprovado ? "info" : "warning"}>{detalhe.aprovado ? "Aprovada" : "Não aprovada"}</Badge>
              </div>
            </div>
            <dl className="space-y-2">
              {[
                ["Categoria", detalhe.categoria],
                ["Endereço", detalhe.enderecoComercial],
                ["CEP", detalhe.cep],
                ["Coordenadas", `${Number(detalhe.latitude).toFixed(6)}, ${Number(detalhe.longitude).toFixed(6)}`],
                ["Proprietário", detalhe.nomeProprietario],
                ["E-mail do proprietário", detalhe.emailProprietario],
                ["Telefone", detalhe.telefoneProprietario],
                ["CNPJ", detalhe.cnpj || "Não informado"],
                ["Status do vendedor", detalhe.statusVendedor],
                ["Taxa de comissão", detalhe.taxaComissaoPercentual != null ? `${Number(detalhe.taxaComissaoPercentual).toLocaleString("pt-BR")}%` : "Taxa global"],
                ["Horário", detalhe.horarioAbertura && detalhe.horarioFechamento ? `${detalhe.horarioAbertura} às ${detalhe.horarioFechamento}` : "Não informado"],
                ["Produtos", String(detalhe.totalProdutos)],
                ["Pedidos", String(detalhe.totalPedidos)],
                ["Faturamento", formatPreco(detalhe.faturamento ?? 0)],
                ["Criada em", formatDataHora(detalhe.criadoEmUtc)],
                ["Atualizada em", detalhe.atualizadoEmUtc ? formatDataHora(detalhe.atualizadoEmUtc) : "—"],
                ["ID da loja", detalhe.id],
                ["ID do vendedor", detalhe.vendedorId],
                ["ID do usuário", detalhe.vendedorUsuarioId],
              ].map(([rotulo, valor]) => (
                <div key={rotulo} className="flex justify-between gap-3 border-b border-neutral-100 pb-2 last:border-0 last:pb-0">
                  <dt className="shrink-0 text-neutral-500">{rotulo}</dt>
                  <dd className="break-all text-right font-medium">{valor}</dd>
                </div>
              ))}
            </dl>
          </div>
        ) : (
          <p className="text-sm text-neutral-500">Não foi possível carregar os detalhes.</p>
        )}
      </Modal>

      <Modal open={exclusaoAberta} onClose={() => { if (!excluindo) setExclusaoAberta(false) }} title="Excluir loja">
        <p className="mb-2">Tem certeza que deseja excluir a loja <strong>{lojaParaExcluir?.nome}</strong>?</p>
        <p className="mb-4 text-sm text-neutral-600">A loja e todos os seus produtos deixarão de aparecer na plataforma. Esta ação não pode ser desfeita.</p>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={() => setExclusaoAberta(false)} disabled={excluindo}>Cancelar</Button>
          <Button variant="danger" onClick={handleConfirmarExclusao} loading={excluindo}>Excluir loja</Button>
        </div>
      </Modal>
    </div>
  )
}
