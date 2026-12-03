import { useEffect, useState } from "react"
import { agendaService } from "../services/agenda.service"
import { entregasService } from "../services/entregas.service"
import { useUi } from "../context/UiContext"
import { AgendaKanban } from "../components/dashboard/AgendaKanban"
import { Skeleton } from "../components/ui/Skeleton"
import { EmptyState } from "../components/ui/EmptyState"
import { Button } from "../components/ui/Button"
import { mensagemPorStatus } from "../lib/apiErrors"

export default function AgendaPage() {
  const { showToast } = useUi()
  const [itens, setItens] = useState([])
  const [entregas, setEntregas] = useState([])
  const [loading, setLoading] = useState(true)
  const [erro, setErro] = useState(null)
  const [avancandoId, setAvancandoId] = useState(null)

  function carregar() {
    setLoading(true)
    setErro(null)
    agendaService
      .listarDoDia()
      .then((r) => setItens(r.items ?? r ?? []))
      .catch((e) => {
        setItens([])
        setErro(mensagemPorStatus(e, "Não foi possível carregar a agenda."))
      })
      .finally(() => setLoading(false))
    entregasService
      .listarDaLoja()
      .then((r) => setEntregas(r.items ?? r ?? []))
      .catch(() => setEntregas([]))
  }

  useEffect(() => {
    carregar()
  }, [])

  async function handleAvancar(agendaId, novoStatus) {
    setAvancandoId(agendaId)
    try {
      await agendaService.avancar(agendaId, novoStatus)
      showToast("Status atualizado", "success")
      carregar()
    } catch (e) {
      showToast(mensagemPorStatus(e, "Não foi possível avançar."), "danger")
    } finally {
      setAvancandoId(null)
    }
  }

  return (
    <div>
      <h2 className="text-xl font-semibold mb-2">Agenda de Produção</h2>
      <p className="text-neutral-600 mb-6">Pedidos de hoje ordenados por horário de aprovação</p>
      {loading ? <Skeleton variant="card" /> : null}
      {!loading && erro ? (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-danger bg-danger/10 p-3 text-sm">
          <span className="min-w-0 flex-1">{erro}</span>
          <Button size="sm" variant="ghost" onClick={carregar}>Tentar novamente</Button>
        </div>
      ) : null}
      {!loading && !erro && itens.length === 0 ? <EmptyState titulo="Agenda vazia" descricao="Nenhum pedido aprovado hoje ainda." /> : null}
      {!loading && !erro && itens.length > 0 ? <AgendaKanban itens={itens} entregas={entregas} avancandoId={avancandoId} onAvancar={handleAvancar} /> : null}
    </div>
  )
}
