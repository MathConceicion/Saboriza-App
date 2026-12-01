import { useEffect, useRef, useState } from "react"
import { useUi } from "../../context/UiContext"
import { produtosAdminService } from "../../services/produtosAdmin.service"
import { Button } from "../../components/ui/Button"
import { Input } from "../../components/ui/Input"
import { Badge } from "../../components/ui/Badge"
import { formatPreco } from "../../lib/formatters"
import { mensagemPorStatus } from "../../lib/apiErrors"
import { useDebouncedValue } from "../../hooks/useDebouncedValue"

export default function AdminProdutosPage() {
  const { showToast } = useUi()
  const pedidoRef = useRef(0)
  const [produtos, setProdutos] = useState([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [carregando, setCarregando] = useState(false)
  const [busca, setBusca] = useState("")
  const [filtros, setFiltros] = useState({ busca: "", lojaId: "", ativo: null, aprovado: null, pagina: 1, tamanho: 20 })
  const buscaDebounced = useDebouncedValue(busca)

  useEffect(() => {
    setFiltros((atual) => (atual.busca === buscaDebounced ? atual : { ...atual, busca: buscaDebounced, pagina: 1 }))
  }, [buscaDebounced])

  async function carregar() {
    const pedido = ++pedidoRef.current
    setCarregando(true)
    try {
      const r = await produtosAdminService.listar({
        busca: filtros.busca || undefined,
        lojaId: filtros.lojaId || undefined,
        ativo: filtros.ativo,
        aprovado: filtros.aprovado,
        pagina: filtros.pagina,
        tamanho: filtros.tamanho,
      })
      if (pedido !== pedidoRef.current) return
      setProdutos(r.items ?? r ?? [])
      setTotal(r.totalCount ?? r.total ?? 0)
    } catch (e) {
      if (pedido === pedidoRef.current) showToast(mensagemPorStatus(e, "Não foi possível listar produtos."), "danger")
    } finally {
      if (pedido === pedidoRef.current) {
        setCarregando(false)
        setLoading(false)
      }
    }
  }

  useEffect(() => { carregar() }, [filtros.busca, filtros.lojaId, filtros.ativo, filtros.aprovado, filtros.pagina])

  function handleDesativar(produto) {
    if (!confirm(`Desativar o produto "${produto.nome}"?`)) return
    produtosAdminService
      .desativar(produto.id)
      .then(() => { showToast("Produto desativado com sucesso.", "success"); carregar() })
      .catch((e) => showToast(mensagemPorStatus(e, "Não foi possível desativar."), "danger"))
  }

  function handleAtivar(produto) {
    if (!confirm(`Ativar o produto "${produto.nome}"?`)) return
    produtosAdminService
      .ativar(produto.id)
      .then(() => { showToast("Produto ativado com sucesso.", "success"); carregar() })
      .catch((e) => showToast(mensagemPorStatus(e, "Não foi possível ativar."), "danger"))
  }

  function formatarData(iso) {
    return iso ? new Date(iso).toLocaleDateString("pt-BR") : "—"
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
          <h1 className="font-display text-xl font-bold text-neutral-900 sm:text-2xl">Gerenciamento de Produtos</h1>
          <p className="text-sm text-neutral-600 sm:text-base">Acompanhe e controle todos os produtos cadastrados em todas as lojas.</p>
        </div>
        <div className="grid w-full grid-cols-1 gap-3 sm:flex xl:w-auto">
          <div className="sm:flex-1 xl:w-56 xl:flex-none">
            <Input
              placeholder="Buscar por nome do produto"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
          </div>
          <select
            value={filtros.ativo === null ? "" : filtros.ativo ? "1" : "0"}
            onChange={(e) => setFiltros({ ...filtros, ativo: e.target.value === "" ? null : e.target.value === "1", pagina: 1 })}
            className="h-11 w-full rounded-xl border border-neutral-200 bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary sm:w-40"
            aria-label="Filtrar por status"
          >
            <option value="">Todos os status</option>
            <option value="1">Ativos</option>
            <option value="0">Inativos</option>
          </select>
        </div>
      </div>

      {produtos.length === 0 ? (
        <div aria-busy={carregando} className={`rounded-xl border border-neutral-200 bg-white p-8 text-center text-neutral-500 ${carregando ? "opacity-60" : ""}`}>
          Nenhum produto encontrado.
        </div>
      ) : (
        <>
          <div aria-busy={carregando} className={`space-y-3 transition-opacity xl:hidden ${carregando ? "opacity-60" : ""}`}>
            {produtos.map((p) => (
              <article key={p.id} className="rounded-xl border border-neutral-200 bg-white p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="font-semibold text-neutral-900">{p.nome}</h2>
                    <p className="mt-1 line-clamp-2 text-xs text-neutral-500">{p.descricao || "—"}</p>
                  </div>
                  {p.ativo ? <Badge tone="success">Ativo</Badge> : <Badge tone="danger">Inativo</Badge>}
                </div>
                <dl className="mt-3 space-y-2 text-sm">
                  <div className="flex justify-between gap-3">
                    <dt className="shrink-0 text-neutral-500">Loja</dt>
                    <dd className="break-words text-right font-medium">{p.lojaNome}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="shrink-0 text-neutral-500">Preço</dt>
                    <dd className="text-right font-semibold">{formatPreco(p.preco)}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="shrink-0 text-neutral-500">Estoque</dt>
                    <dd className="text-right">{p.quantidadeEmEstoque}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="shrink-0 text-neutral-500">Criação</dt>
                    <dd className="text-right text-neutral-600">{formatarData(p.criadoEmUtc)}</dd>
                  </div>
                </dl>
                {p.ativo ? (
                  <Button size="sm" variant="danger" onClick={() => handleDesativar(p)} className="mt-4 w-full">Desativar produto</Button>
                ) : (
                  <Button size="sm" variant="success" onClick={() => handleAtivar(p)} className="mt-4 w-full">Ativar produto</Button>
                )}
              </article>
            ))}
          </div>

          <div aria-busy={carregando} className={`hidden overflow-x-auto rounded-xl border border-neutral-200 bg-white transition-opacity xl:block ${carregando ? "opacity-60" : ""}`}>
            <table className="w-full min-w-[900px] text-sm">
              <thead>
                <tr className="border-b border-neutral-200 text-left text-neutral-600">
                  <th className="p-3">Produto</th>
                  <th className="p-3">Loja</th>
                  <th className="p-3">Preço</th>
                  <th className="p-3">Estoque</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Criação</th>
                  <th className="p-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody>
                {produtos.map((p) => (
                  <tr key={p.id} className="border-b border-neutral-100 transition-colors last:border-0 hover:bg-neutral-50">
                    <td className="p-3">
                      <div className="font-semibold">{p.nome}</div>
                      <div className="text-xs text-neutral-500">{p.descricao ? p.descricao.slice(0, 60) + (p.descricao.length > 60 ? "..." : "") : "—"}</div>
                    </td>
                    <td className="p-3">{p.lojaNome}</td>
                    <td className="whitespace-nowrap p-3">{formatPreco(p.preco)}</td>
                    <td className="p-3">{p.quantidadeEmEstoque}</td>
                    <td className="p-3">
                      {p.ativo ? <Badge tone="success">Ativo</Badge> : <Badge tone="danger">Inativo</Badge>}
                    </td>
                    <td className="whitespace-nowrap p-3 text-neutral-600">{formatarData(p.criadoEmUtc)}</td>
                    <td className="p-3">
                      <div className="flex justify-end">
                        {p.ativo ? (
                          <Button size="sm" variant="danger" onClick={() => handleDesativar(p)}>Desativar</Button>
                        ) : (
                          <Button size="sm" variant="success" onClick={() => handleAtivar(p)}>Ativar</Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {produtos.length > 0 && (
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-neutral-600">Exibindo {produtos.length} de {total} produtos</p>
          <div className="grid grid-cols-2 gap-2 sm:flex">
            <Button size="sm" disabled={filtros.pagina === 1 || carregando} onClick={() => setFiltros({ ...filtros, pagina: filtros.pagina - 1 })}>
              Anterior
            </Button>
            <Button size="sm" disabled={produtos.length < filtros.tamanho || carregando} onClick={() => setFiltros({ ...filtros, pagina: filtros.pagina + 1 })}>
              Próxima
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
