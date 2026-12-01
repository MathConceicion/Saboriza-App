import { useEffect, useState } from "react"
import { useUi } from "../../context/UiContext"
import { adminService } from "../../services/admin.service"
import { Button } from "../../components/ui/Button"
import { Input } from "../../components/ui/Input"
import { formatPreco } from "../../lib/formatters"
import { mensagemPorStatus } from "../../lib/apiErrors"

function formatoDia(data) {
  const ano = data.getFullYear()
  const mes = String(data.getMonth() + 1).padStart(2, "0")
  const dia = String(data.getDate()).padStart(2, "0")
  return `${ano}-${mes}-${dia}`
}

function periodoIso(de, ate) {
  return {
    de: new Date(`${de}T00:00:00`).toISOString(),
    ate: new Date(`${ate}T23:59:59`).toISOString(),
  }
}

export default function AdminRelatoriosPage() {
  const { showToast } = useUi()
  const [de, setDe] = useState(() => formatoDia(new Date(Date.now() - 30 * 86400000)))
  const [ate, setAte] = useState(() => formatoDia(new Date()))
  const [dados, setDados] = useState(null)
  const [loading, setLoading] = useState(false)
  const [exportando, setExportando] = useState(false)

  async function carregar() {
    setLoading(true)
    try {
      setDados(await adminService.faturamento(periodoIso(de, ate)))
    } catch (e) {
      showToast(mensagemPorStatus(e, "Não foi possível carregar o relatório."), "danger")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { carregar() }, [])

  async function exportar() {
    if (!dados) return
    setExportando(true)
    try {
      const blob = await adminService.exportarFaturamento(periodoIso(de, ate))
      const url = URL.createObjectURL(blob)
      const link = document.createElement("a")
      link.href = url
      link.download = `faturamento-${de}-${ate}.csv`
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
      showToast("Relatório exportado em CSV.", "success")
    } catch (e) {
      showToast(mensagemPorStatus(e, "Não foi possível exportar o relatório."), "danger")
    } finally {
      setExportando(false)
    }
  }

  const resumo = [
    { titulo: "Faturamento bruto", valor: formatPreco(dados?.faturamentoBrutoTotal ?? 0) },
    { titulo: "Comissão retida", valor: formatPreco(dados?.comissaoTotalRetida ?? 0) },
    { titulo: "Repasse aos vendedores", valor: formatPreco(dados?.repasseTotalVendedores ?? 0) },
    { titulo: "Pedidos finalizados", valor: String(dados?.totalPedidos ?? 0) },
  ]

  return (
    <div>
      <div className="mb-5 flex flex-col gap-3 sm:mb-6 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="font-display text-xl font-bold text-neutral-900 sm:text-2xl">Relatórios Financeiros</h1>
          <p className="text-sm text-neutral-600 sm:text-base">Faturamento e repasses calculados sobre pedidos finalizados com PIX simulado.</p>
        </div>
        <Button variant="secondary" size="sm" loading={exportando} disabled={!dados} onClick={exportar} className="w-full shrink-0 sm:w-auto">
          Exportar CSV
        </Button>
      </div>

      <form
        onSubmit={(event) => { event.preventDefault(); carregar() }}
        className="mb-6 flex flex-col gap-3 rounded-xl border border-neutral-200 bg-white p-4 sm:flex-row sm:items-end"
      >
        <div className="sm:w-48">
          <Input type="date" label="De" value={de} onChange={(event) => setDe(event.target.value)} />
        </div>
        <div className="sm:w-48">
          <Input type="date" label="Até" value={ate} onChange={(event) => setAte(event.target.value)} />
        </div>
        <Button type="submit" loading={loading}>Carregar</Button>
      </form>

      {dados ? (
        <>
          <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {resumo.map((item) => (
              <div key={item.titulo} className="rounded-xl border border-neutral-200 bg-white p-4">
                <p className="text-xs font-medium text-neutral-600">{item.titulo}</p>
                <p className="mt-2 text-lg font-bold tabular-nums text-neutral-900">{item.valor}</p>
              </div>
            ))}
          </div>

          <div className="space-y-3 xl:hidden">
            {(dados.porLoja ?? []).map((loja) => (
              <article key={`card-${loja.lojaId}`} className="rounded-xl border border-neutral-200 bg-white p-4">
                <h2 className="break-words font-semibold text-neutral-900">{loja.lojaNome}</h2>
                <dl className="mt-3 space-y-2 text-sm">
                  <div className="flex justify-between gap-3">
                    <dt className="shrink-0 text-neutral-500">Pedidos</dt>
                    <dd>{loja.qtdPedidos}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="shrink-0 text-neutral-500">Bruto</dt>
                    <dd className="font-semibold">{formatPreco(loja.bruto)}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="shrink-0 text-neutral-500">Comissão</dt>
                    <dd>{formatPreco(loja.comissao)}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="shrink-0 text-neutral-500">Líquido</dt>
                    <dd>{formatPreco(loja.liquido)}</dd>
                  </div>
                </dl>
              </article>
            ))}
            {(dados.porLoja ?? []).length === 0 ? <p className="rounded-xl border border-neutral-200 bg-white p-8 text-center text-sm text-neutral-500">Nenhum pedido finalizado no período.</p> : null}
          </div>

          <div className="hidden overflow-x-auto rounded-xl border border-neutral-200 bg-white xl:block">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="border-b border-neutral-200 text-left text-neutral-600">
                  <th className="p-3">Loja</th>
                  <th className="p-3 text-right">Pedidos</th>
                  <th className="p-3 text-right">Bruto</th>
                  <th className="p-3 text-right">Comissão</th>
                  <th className="p-3 text-right">Líquido</th>
                </tr>
              </thead>
              <tbody>
                {(dados.porLoja ?? []).map((loja) => (
                  <tr key={loja.lojaId} className="border-b border-neutral-100 last:border-0">
                    <td className="p-3 font-medium">{loja.lojaNome}</td>
                    <td className="p-3 text-right">{loja.qtdPedidos}</td>
                    <td className="p-3 text-right font-semibold">{formatPreco(loja.bruto)}</td>
                    <td className="p-3 text-right">{formatPreco(loja.comissao)}</td>
                    <td className="p-3 text-right">{formatPreco(loja.liquido)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {(dados.porLoja ?? []).length === 0 ? (
              <p className="p-8 text-center text-sm text-neutral-500">Nenhum pedido finalizado no período.</p>
            ) : null}
          </div>
        </>
      ) : (
        <div className="rounded-xl border border-neutral-200 bg-white p-8 text-center text-neutral-500">
          {loading ? "Carregando relatório..." : "Não foi possível carregar o relatório."}
        </div>
      )}
    </div>
  )
}
