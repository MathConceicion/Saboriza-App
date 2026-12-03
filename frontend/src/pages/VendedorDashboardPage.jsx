import { useEffect, useState } from "react"
import { agendaService } from "../services/agenda.service"
import { entregasService } from "../services/entregas.service"
import { KpiCard } from "../components/dashboard/KpiCard"
import { AgendaKanban } from "../components/dashboard/AgendaKanban"
import { Skeleton } from "../components/ui/Skeleton"
import { formatPreco } from "../lib/formatters"

export default function VendedorDashboardPage() {
  const [itens, setItens] = useState([])
  const [entregas, setEntregas] = useState([])
  const [loading, setLoading] = useState(true)
  const [avancandoId, setAvancandoId] = useState(null)

  async function carregar() {
    setLoading(true)
    const [agenda, listaEntregas] = await Promise.all([
      agendaService.listarDoDia().catch(() => []),
      entregasService.listarDaLoja().catch(() => []),
    ])
    setItens(agenda.items ?? agenda ?? [])
    setEntregas(listaEntregas ?? [])
    setLoading(false)
  }

  useEffect(() => {
    carregar()
  }, [])

  async function avancar(agendaId, novoStatus) {
    setAvancandoId(agendaId)
    try {
      await agendaService.avancar(agendaId, novoStatus)
      await carregar()
    } finally {
      setAvancandoId(null)
    }
  }

  const emPreparo = itens.filter((i) => i.status === 2)
  const prontos = itens.filter((i) => i.status === 3)
  const finalizados = itens.filter((i) => i.status === 4)
  const brutoHoje = itens.reduce((acc, i) => acc + (i.valorBruto ?? 0), 0)

  if (loading) return <Skeleton variant="card" />

  return (
    <div>
      <h2 className="text-xl font-semibold mb-4">Hoje na sua loja</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <KpiCard titulo="Em preparo" valor={String(emPreparo.length)} tone="orange" />
        <KpiCard titulo="Prontos p/ retirada" valor={String(prontos.length)} tone="blue" />
        <KpiCard titulo="Finalizados hoje" valor={String(finalizados.length)} tone="green" />
        <KpiCard titulo="Bruto hoje" valor={formatPreco(brutoHoje)} tone="red" />
      </div>
      <h3 className="mt-8 mb-4 text-lg font-semibold">Agenda de produção</h3>
      <AgendaKanban itens={itens} entregas={entregas} avancandoId={avancandoId} onAvancar={avancar} />
    </div>
  )
}
