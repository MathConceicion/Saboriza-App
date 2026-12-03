import { useCallback, useEffect, useRef, useState } from "react"
import PropTypes from "prop-types"
import { useParams } from "react-router-dom"
import { pedidosService } from "../services/pedidos.service"
import { useAuth } from "../context/AuthContext"
import { useUi } from "../context/UiContext"
import { Button } from "../components/ui/Button"
import { Badge } from "../components/ui/Badge"
import { Skeleton } from "../components/ui/Skeleton"
import { EmptyState } from "../components/ui/EmptyState"
import { formatPreco, formatDataHora } from "../lib/formatters"
import { mensagemPorStatus } from "../lib/apiErrors"

const rotulosStatus = {
  Pendente: { label: "Pedido confirmado", tone: "warning" },
  EmPreparo: { label: "Em preparo", tone: "warning" },
  ProntoParaRetirada: { label: "Pronto para retirada", tone: "info" },
  EmEntrega: { label: "Saiu para entrega", tone: "info" },
  Entregue: { label: "Entregue", tone: "success" },
  Finalizado: { label: "Finalizado", tone: "success" },
  Cancelado: { label: "Cancelado", tone: "danger" },
}

export default function AcompanharPedidoPage() {
  const { id } = useParams()
  const { user, isVendorAprovado } = useAuth()
  const { showToast } = useUi()
  const [dados, setDados] = useState(null)
  const [erro, setErro] = useState(null)
  const [carregando, setCarregando] = useState(true)
  const [codigo, setCodigo] = useState("")
  const [acao, setAcao] = useState(null)
  const ativoRef = useRef(true)

  const carregar = useCallback(() => {
    if (!id) return
    pedidosService
      .acompanhar(id)
      .then((r) => { if (ativoRef.current) { setDados(r); setErro(null) } })
      .catch((e) => { if (ativoRef.current) setErro(mensagemPorStatus(e, "Não foi possível acompanhar o pedido.")) })
      .finally(() => { if (ativoRef.current) setCarregando(false) })
  }, [id])

  useEffect(() => {
    ativoRef.current = true
    carregar()
    const timer = setInterval(carregar, 15000)
    return () => { ativoRef.current = false; clearInterval(timer) }
  }, [carregar])

  async function executarAcao(tipo) {
    setAcao(tipo)
    try {
      if (tipo === "saiu") await pedidosService.saiuParaEntrega(id)
      else await pedidosService.confirmarEntrega(id, codigo)
      showToast(tipo === "saiu" ? "Pedido a caminho" : "Entrega confirmada", "success")
      setCodigo("")
      carregar()
    } catch (e) {
      showToast(mensagemPorStatus(e, "Não foi possível atualizar a entrega."), "danger")
    } finally {
      setAcao(null)
    }
  }

  if (carregando) return <div className="mx-auto max-w-2xl px-4 py-8"><Skeleton variant="card" /></div>
  if (erro || !dados) return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <EmptyState titulo="Não foi possível acompanhar" descricao={erro} actionLabel="Tentar novamente" onAction={carregar} />
    </div>
  )

  const status = rotulosStatus[dados.status] ?? { label: dados.status, tone: "neutral" }
  const ehCliente = user?.id === dados.clienteId
  const podeGerenciar = Boolean(user?.isAdmin || isVendorAprovado)
  const progresso = Math.max(0, Math.min(1, dados.progresso ?? 0))

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="font-mono text-xs text-neutral-500">#{String(dados.pedidoId).slice(0, 8).toUpperCase()}</p>
          <h1 className="font-display text-2xl font-bold text-neutral-900">Acompanhar pedido</h1>
          <p className="break-words text-sm text-neutral-600">{dados.lojaNome} • {dados.lojaEndereco}</p>
        </div>
        <Badge tone={status.tone}>{status.label}</Badge>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="rounded-2xl border border-neutral-200 bg-white p-5">
          <h2 className="mb-3 text-base font-bold">Resumo</h2>
          <dl className="space-y-2 text-sm">
            <Linha rotulo="Subtotal" valor={formatPreco(dados.valorBruto)} />
            <Linha rotulo="Taxa de entrega" valor={formatPreco(dados.taxaEntrega)} />
            <Linha rotulo="Total" valor={formatPreco(dados.valorTotal)} destaque />
            {dados.modalidade === "Entrega" ? (
              <>
                <Linha rotulo="Distância" valor={`${String(dados.distanciaKm).replace(".", ",")} km`} />
                <Linha rotulo="Prazo estimado" valor={`${dados.etaMinutos} min`} />
              </>
            ) : null}
          </dl>
        </section>

        {dados.modalidade === "Entrega" && dados.entregador ? (
          <section className="rounded-2xl border border-primary bg-primary/5 p-5">
            <h2 className="mb-3 text-base font-bold text-neutral-900">Seu entregador</h2>
            <p className="break-words font-semibold text-neutral-900">{dados.entregador.nome} ★ {String(dados.entregador.nota).replace(".", ",")}</p>
            <p className="break-words text-sm text-neutral-600">{dados.entregador.veiculo} • {dados.entregador.placa}</p>
            {ehCliente && dados.entregador.codigoEntrega ? (
              <>
                <p className="mt-3 text-xs text-neutral-600">Código de entrega</p>
                <p className="font-mono text-2xl font-bold tracking-widest text-primary">{dados.entregador.codigoEntrega}</p>
                <p className="mt-1 text-xs text-neutral-600">Informe este código apenas ao entregador, no momento da entrega.</p>
              </>
            ) : null}
          </section>
        ) : null}
      </div>

      {dados.modalidade === "Entrega" ? (
        <section className="mt-4 rounded-2xl border border-neutral-200 bg-white p-5">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h2 className="text-base font-bold">Rota da entrega</h2>
            <span className="text-xs text-neutral-500">{Math.round(progresso * 100)}% do trajeto</span>
          </div>
          <div className="relative h-24 overflow-hidden rounded-xl border border-neutral-200 bg-neutral-100">
            <svg viewBox="0 0 100 30" preserveAspectRatio="none" className="h-full w-full" aria-hidden="true">
              <path d="M5 25 C 30 5, 70 5, 95 15" fill="none" stroke="#E5E7EB" strokeWidth="1.5" />
              <circle cx={5 + progresso * 90} cy={25 - progresso * 10} r="2.5" fill="#C1272D" />
            </svg>
            <span className="absolute bottom-1 left-2 text-[10px] text-neutral-500">Loja</span>
            <span className="absolute bottom-1 right-2 text-[10px] text-neutral-500">Você</span>
          </div>
          <div
            className="mt-2 h-2 w-full overflow-hidden rounded-full bg-neutral-200"
            role="progressbar"
            aria-label="Progresso da entrega"
            aria-valuenow={Math.round(progresso * 100)}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${Math.round(progresso * 100)}%` }} />
          </div>
          <p className="mt-2 text-xs text-neutral-600">O progresso acompanha o prazo restante e atualiza automaticamente.</p>
        </section>
      ) : null}

      <section className="mt-4 rounded-2xl border border-neutral-200 bg-white p-5">
        <h2 className="mb-4 text-base font-bold">Linha do tempo</h2>
        <ol className="space-y-4">
          {(dados.passos ?? []).map((passo) => (
            <li key={passo.titulo} className="flex items-start gap-3">
              <span className={["mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-full", passo.concluido ? "bg-primary text-white" : "border border-neutral-300 bg-white"].join(" ")}>
                {passo.concluido ? "✓" : ""}
              </span>
              <div className="min-w-0 flex-1">
                <p className={["text-sm font-semibold", passo.concluido ? "text-neutral-900" : "text-neutral-500"].join(" ")}>{passo.titulo}</p>
                {passo.dataUtc ? <p className="text-xs text-neutral-500">{formatDataHora(passo.dataUtc)}</p> : null}
              </div>
            </li>
          ))}
        </ol>
      </section>

      {podeGerenciar && dados.modalidade === "Entrega" ? (
        <section className="mt-4 rounded-2xl border border-neutral-200 bg-white p-5">
          <h2 className="mb-3 text-base font-bold">Ações de entrega</h2>
          <p className="mb-3 text-sm text-neutral-600">Peça o código ao cliente no momento da entrega e digite-o abaixo para confirmar.</p>
          <div className="flex flex-wrap items-end gap-3">
            {dados.status === "ProntoParaRetirada" ? (
              <Button loading={acao === "saiu"} onClick={() => executarAcao("saiu")}>Saiu para entrega</Button>
            ) : null}
            {dados.status === "EmEntrega" ? (
              <>
                <label className="flex flex-col gap-1 text-sm">
                  <span className="font-medium">Código informado pelo cliente</span>
                  <input
                    value={codigo}
                    onChange={(e) => setCodigo(e.target.value.replace(/\D/g, "").slice(0, 4))}
                    inputMode="numeric"
                    maxLength={4}
                    className="h-11 w-32 rounded-xl border border-neutral-200 px-3 font-mono text-lg tracking-widest"
                  />
                </label>
                <Button loading={acao === "confirmar"} onClick={() => executarAcao("confirmar")}>Confirmar entrega</Button>
              </>
            ) : null}
            {dados.status !== "ProntoParaRetirada" && dados.status !== "EmEntrega" ? (
              <p className="text-sm text-neutral-600">Nenhuma ação de entrega disponível para este status.</p>
            ) : null}
          </div>
        </section>
      ) : null}

      <Button variant="ghost" className="mt-6" onClick={carregar}>Atualizar agora</Button>
    </div>
  )
}

function Linha({ rotulo, valor, destaque = false }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <dt className="text-neutral-600">{rotulo}</dt>
      <dd className={destaque ? "font-bold text-primary" : "font-medium text-neutral-900"}>{valor}</dd>
    </div>
  )
}

Linha.propTypes = {
  rotulo: PropTypes.string.isRequired,
  valor: PropTypes.string.isRequired,
  destaque: PropTypes.bool,
}
