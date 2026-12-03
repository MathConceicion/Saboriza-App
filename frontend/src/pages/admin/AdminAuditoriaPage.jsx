import { useEffect, useState } from "react"
import { useUi } from "../../context/UiContext"
import { adminService } from "../../services/admin.service"
import { Button } from "../../components/ui/Button"
import { Input } from "../../components/ui/Input"
import { Badge } from "../../components/ui/Badge"
import { formatDataHora } from "../../lib/formatters"
import { mensagemPorStatus } from "../../lib/apiErrors"

export default function AdminAuditoriaPage() {
  const { showToast } = useUi()
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [buscou, setBuscou] = useState(false)
  const [filtros, setFiltros] = useState({ entidade: "", entidadeId: "", usuarioId: "" })

  async function handleBuscar(e) {
    if (e) e.preventDefault()
    setLoading(true)
    try {
      const r = await adminService.listarAuditLogs({
        entidade: filtros.entidade || undefined,
        entidadeId: filtros.entidadeId || undefined,
        usuarioId: filtros.usuarioId || undefined,
      })
      setLogs(r.items ?? r ?? [])
      setBuscou(true)
    } catch (err) {
      showToast(mensagemPorStatus(err, "Não foi possível listar logs."), "danger")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { handleBuscar() }, [])

  if (loading && !buscou) return (
    <div className="flex min-h-[320px] items-center justify-center">
      <div className="h-8 w-48 rounded bg-neutral-200 animate-pulse" />
    </div>
  )

  return (
    <div>
      <div className="mb-5 sm:mb-6">
        <h1 className="font-display text-xl font-bold text-neutral-900 sm:text-2xl">Auditoria e Logs</h1>
        <p className="text-sm text-neutral-600 sm:text-base">Registros imutáveis de ações administrativas na plataforma.</p>
      </div>

      <form onSubmit={handleBuscar} className="mb-5 grid grid-cols-1 gap-2 rounded-xl border border-neutral-200 bg-white p-4 sm:mb-6 sm:grid-cols-[repeat(3,minmax(0,1fr))_auto] sm:items-end">
        <Input placeholder="Entidade (ex: Usuario, Loja, Produto)" value={filtros.entidade} onChange={(e) => setFiltros({ ...filtros, entidade: e.target.value })} />
        <Input placeholder="Entidade ID" value={filtros.entidadeId} onChange={(e) => setFiltros({ ...filtros, entidadeId: e.target.value })} />
        <Input placeholder="Usuário ID" value={filtros.usuarioId} onChange={(e) => setFiltros({ ...filtros, usuarioId: e.target.value })} />
        <Button type="submit" loading={loading} className="w-full sm:w-auto">Buscar</Button>
      </form>

      {buscou && logs.length === 0 ? (
        <div className="rounded-xl border border-neutral-200 bg-white p-8 text-center">
          <span className="text-neutral-400">Nenhum registro encontrado para estes filtros.</span>
        </div>
      ) : null}

      {logs.length > 0 ? (
        <>
          <div className="space-y-3 xl:hidden">
            {logs.map((l, i) => (
              <article key={l.id ?? i} className="rounded-xl border border-neutral-200 bg-white p-4">
                <div className="flex items-start justify-between gap-3">
                  <Badge tone="neutral">{l.acao}</Badge>
                  <span className="text-xs text-neutral-500">{formatDataHora(l.dataUtc)}</span>
                </div>
                <dl className="mt-3 space-y-2 text-sm">
                  <div className="flex justify-between gap-3">
                    <dt className="shrink-0 text-neutral-500">Entidade</dt>
                    <dd className="text-right">{l.entidade}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="shrink-0 text-neutral-500">ID da entidade</dt>
                    <dd className="break-all text-right font-mono text-xs text-neutral-600">{String(l.entidadeId ?? "").slice(0, 8)}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="shrink-0 text-neutral-500">Usuário</dt>
                    <dd className="break-all text-right text-xs text-neutral-600">{l.usuarioId ?? "Sistema"}</dd>
                  </div>
                </dl>
              </article>
            ))}
          </div>

          <div className="hidden overflow-x-auto rounded-xl border border-neutral-200 bg-white xl:block">
            <table className="w-full min-w-[760px] text-sm">
              <thead>
                <tr className="border-b border-neutral-200 text-left text-neutral-600">
                  <th className="p-3">Data/Hora</th>
                  <th className="p-3">Usuário</th>
                  <th className="p-3">Ação</th>
                  <th className="p-3">Entidade</th>
                  <th className="p-3">ID da Entidade</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((l, i) => (
                  <tr key={l.id ?? i} className="border-b border-neutral-100 last:border-0">
                    <td className="whitespace-nowrap p-3 text-neutral-600">{formatDataHora(l.dataUtc)}</td>
                    <td className="p-3">{l.usuarioId ?? "Sistema"}</td>
                    <td className="p-3"><span className="text-xs font-medium text-primary">{l.acao}</span></td>
                    <td className="p-3 text-neutral-600">{l.entidade}</td>
                    <td className="p-3 font-mono text-xs text-neutral-600">{String(l.entidadeId ?? "").slice(0, 8)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : null}
    </div>
  )
}
