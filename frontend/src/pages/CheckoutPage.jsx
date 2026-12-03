import PropTypes from "prop-types"
import { useEffect, useRef, useState } from "react"
import { useNavigate } from "react-router-dom"
import { useCart } from "../context/CartContext"
import { useAddress } from "../context/AddressContext"
import { useUi } from "../context/UiContext"
import { pedidosService } from "../services/pedidos.service"
import { lojasService } from "../services/lojas.service"
import { cepService } from "../services/cep.service"
import { useDebouncedValue } from "../hooks/useDebouncedValue"
import { Button } from "../components/ui/Button"
import { Input } from "../components/ui/Input"
import { EmptyState } from "../components/ui/EmptyState"
import { Badge } from "../components/ui/Badge"
import { Modal } from "../components/ui/Modal"
import { Icon } from "../components/ui/Icon"
import { QuantityStepper } from "../components/cart/QuantityStepper"
import { imagemFallback } from "../lib/imagens"
import { buscarCepDemo, normalizarCep } from "../lib/ceps"
import { formatPreco } from "../lib/formatters"
import { formatarHorariosSemanais } from "../lib/horarios"
import { mensagemPorStatus } from "../lib/apiErrors"

const METODOS_PAGAMENTO = [
  { id: "pix", nome: "PIX", descricao: "Aprovação imediata", disponivel: true },
  { id: "credito", nome: "Cartão de crédito", descricao: "Em breve", disponivel: false },
  { id: "debito", nome: "Cartão de débito", descricao: "Em breve", disponivel: false },
]

export default function CheckoutPage() {
  const navigate = useNavigate()
  const { lojaId, itens, total, remover, alterarQuantidade, limpar } = useCart()
  const { endereco, logradouro, numero, cep, latitude, longitude, definirEndereco, definirNumero } = useAddress()
  const { showToast } = useUi()
  const [cepInput, setCepInput] = useState(cep ?? "")
  const [enderecoInput, setEnderecoInput] = useState(logradouro ?? endereco ?? "")
  const [numeroInput, setNumeroInput] = useState(numero ?? "")
  const numeroRef = useRef(numero ?? "")
  const [carregandoCep, setCarregandoCep] = useState(false)
  const [erroCep, setErroCep] = useState(null)
  const cepDebounced = useDebouncedValue(cepInput, 400)
  const [loja, setLoja] = useState(null)
  const [criando, setCriando] = useState(false)
  const [gerandoPix, setGerandoPix] = useState(false)
  const [erro, setErro] = useState(null)
  const [pedidoId, setPedidoId] = useState(null)
  const [pix, setPix] = useState(null)
  const [modalAberto, setModalAberto] = useState(false)
  const [metodoModalAberto, setMetodoModalAberto] = useState(false)
  const [metodo, setMetodo] = useState("pix")
  const [modalidade, setModalidade] = useState("retirada")
  const [entrega, setEntrega] = useState(null)
  const [calculandoEntrega, setCalculandoEntrega] = useState(false)
  const lojaFechada = loja?.abertoAgora === false
  const resumoHorarios = formatarHorariosSemanais(loja?.horariosSemanais)
  const sacolaVazia = itens.length === 0 && !pedidoId
  const enderecoPreenchido = Boolean(cep && String(logradouro ?? endereco ?? "").trim())
  const taxaEntrega = modalidade === "entrega" && enderecoPreenchido ? (entrega?.taxaEntrega ?? 0) : 0
  const totalComTaxa = total + taxaEntrega

  useEffect(() => {
    if (!lojaId) return
    lojasService
      .obter(lojaId)
      .then((r) => setLoja(r))
      .catch(() => setLoja(null))
  }, [lojaId])

  useEffect(() => {
    if (modalidade !== "entrega" || !lojaId || !enderecoPreenchido) {
      setEntrega(null)
      return undefined
    }
    let ativo = true
    setCalculandoEntrega(true)
    pedidosService
      .estimarEntrega({ lojaId, cep, latitude, longitude })
      .then((r) => { if (ativo) setEntrega(r) })
      .catch(() => { if (ativo) setEntrega(null) })
      .finally(() => { if (ativo) setCalculandoEntrega(false) })
    return () => { ativo = false }
  }, [modalidade, lojaId, cep, latitude, longitude, enderecoPreenchido])

  useEffect(() => {
    const digitos = (cepDebounced ?? "").replace(/\D/g, "")
    if (digitos.length !== 8) return undefined
    let ativo = true
    cepService
      .consultar(digitos)
      .then((dados) => {
        if (!ativo) return
        setEnderecoInput(dados.endereco)
        definirEndereco(dados.cep, dados.endereco, dados.latitude, dados.longitude, numeroRef.current)
      })
      .catch(() => {
        if (!ativo) return
        const demo = buscarCepDemo(digitos)
        if (demo) {
          setEnderecoInput(demo.endereco)
          definirEndereco(demo.cep, demo.endereco, demo.latitude, demo.longitude, numeroRef.current)
        } else {
          setErroCep("CEP não encontrado. Informe o endereço manualmente.")
        }
      })
      .finally(() => { if (ativo) setCarregandoCep(false) })
    return () => { ativo = false }
  }, [cepDebounced, definirEndereco])

  function handleCepChange(event) {
    const digitos = event.target.value.replace(/\D/g, "").slice(0, 8)
    const formatado = digitos.length > 5 ? `${digitos.slice(0, 5)}-${digitos.slice(5)}` : digitos
    setCepInput(formatado)
    setCarregandoCep(digitos.length === 8)
    setErroCep(null)
  }

  function handleEnderecoChange(event) {
    const valor = event.target.value
    setEnderecoInput(valor)
    definirEndereco(normalizarCep(cepInput), valor, latitude, longitude, numeroRef.current)
  }

  function handleNumeroChange(event) {
    const valor = event.target.value.replace(/\D/g, "").slice(0, 10)
    numeroRef.current = valor
    setNumeroInput(valor)
    definirNumero(valor)
  }

  async function handleCriarPedido() {
    setErro(null)
    if (lojaFechada) {
      const msg = "Loja fechada no momento. Confira os horários de funcionamento."
      setErro(msg)
      showToast(msg, "warning")
      return
    }
    if (modalidade === "entrega" && !enderecoPreenchido) {
      const msg = "Informe CEP e endereço de entrega."
      setErro(msg)
      showToast(msg, "warning")
      return
    }
    if (modalidade === "entrega" && calculandoEntrega) {
      const msg = "Aguarde o cálculo da taxa de entrega."
      setErro(msg)
      showToast(msg, "warning")
      return
    }
    if (modalidade === "entrega" && !entrega) {
      const msg = "Não foi possível calcular a taxa de entrega. Informe outro CEP."
      setErro(msg)
      showToast(msg, "warning")
      return
    }
    setCriando(true)
    try {
      const res = await pedidosService.criar({
        lojaId,
        itens: itens.map((i) => ({ produtoId: i.produtoId, quantidade: i.quantidade })),
        modalidade,
        taxaEntrega,
        etaMinutos: entrega?.etaMinutos ?? 0,
        distanciaKm: entrega?.distanciaKm ?? 0,
        cep: modalidade === "entrega" ? normalizarCep(cepInput) : null,
        latitude: modalidade === "entrega" ? latitude : null,
        longitude: modalidade === "entrega" ? longitude : null,
      })
      setPedidoId(res.pedidoId ?? res.id)
      setModalAberto(true)
      showToast("Pedido criado", "success")
    } catch (e) {
      const msg = mensagemPorStatus(e, "Não foi possível criar o pedido.")
      setErro(msg)
      showToast(msg, "danger")
    } finally {
      setCriando(false)
    }
  }

  async function handleGerarPix() {
    setErro(null)
    setGerandoPix(true)
    try {
      const res = await pedidosService.simularPix(pedidoId)
      setPix(res)
      showToast("PIX gerado", "success")
    } catch (e) {
      const msg = mensagemPorStatus(e, "Não foi possível gerar o PIX.")
      setErro(msg)
      showToast(msg, "danger")
    } finally {
      setGerandoPix(false)
    }
  }

  function handleLimpar() {
    limpar()
    setPedidoId(null)
    setPix(null)
    showToast("Sacola esvaziada.", "success")
    navigate("/buscar")
  }

  function handleConcluir() {
    limpar()
    navigate("/meus-pedidos")
  }

  return (
    <div className="min-h-screen bg-white">
      <div className="mx-auto flex min-h-[100dvh] w-full max-w-md flex-col bg-white">
        <header className="sticky top-0 z-30 flex h-12 items-center justify-between border-b border-neutral-200 bg-white px-4">
          <button
            type="button"
            onClick={() => navigate(-1)}
            aria-label="Voltar"
            className="flex h-8 w-8 items-center justify-center rounded-full text-primary hover:bg-primary/10"
          >
            <Icon name="arrowLeft" className="h-5 w-5" />
          </button>
          <span className="flex-1 text-center font-display text-xs font-bold uppercase tracking-widest text-neutral-900">
            {sacolaVazia ? "Sua sacola" : "Finalizar pedido"}
          </span>
          {sacolaVazia ? (
            <span className="w-12" />
          ) : (
            <button
              type="button"
              onClick={handleLimpar}
              className="text-sm font-semibold text-primary hover:text-primary-dark"
            >
              Limpar
            </button>
          )}
        </header>

        <main className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 py-2">
          {erro ? (
            <div className="rounded-lg border border-danger bg-danger/10 px-3 py-2 text-sm text-danger" role="alert">
              {erro}
            </div>
          ) : null}
          {lojaFechada ? (
            <div className="rounded-lg border border-neutral-200 bg-neutral-100 px-3 py-2 text-sm text-neutral-900" role="alert">
              <p className="font-semibold text-danger">Esta loja está fechada no momento.</p>
              <p className="mt-1 text-neutral-600">{resumoHorarios ? `Horários: ${resumoHorarios}` : "Consulte os horários da loja e tente novamente mais tarde."}</p>
            </div>
          ) : null}

          {sacolaVazia ? (
            <div className="flex flex-1 items-center justify-center">
              <div className="w-full max-w-sm">
                <EmptyState
                  titulo="Sua sacola está vazia"
                  descricao="Adicione itens de uma loja para finalizar seu pedido."
                  actionLabel="Ver lojas"
                  actionFullWidth
                  onAction={() => navigate("/buscar")}
                />
              </div>
            </div>
          ) : (
            <>
          <section className="border-b border-neutral-200 py-3">
            <div className="flex items-center gap-3">
              <img
                src={loja?.fotoUrl || imagemFallback}
                alt=""
                className="h-10 w-10 shrink-0 rounded-full border-2 border-secondary object-cover"
              />
              <p className="min-w-0 flex-1 truncate text-base font-semibold text-neutral-900">{loja?.nome ?? "Sua loja"}</p>
            </div>
            <button
              type="button"
              onClick={() => navigate(`/loja/${lojaId}`)}
              className="mt-1 text-sm font-semibold text-primary hover:underline"
            >
              Adicionar mais itens
            </button>
          </section>

          <section className="border-b border-neutral-200 py-3">
            <div className="mb-3 grid grid-cols-2 gap-2" role="radiogroup" aria-label="Modalidade de entrega">
              {[
                { id: "retirada", titulo: "Retirada na loja", descricao: "Sem taxa de entrega" },
                { id: "entrega", titulo: "Entrega", descricao: "Taxa por distância" },
              ].map((opcao) => (
                <button
                  key={opcao.id}
                  type="button"
                  role="radio"
                  aria-checked={modalidade === opcao.id}
                  onClick={() => setModalidade(opcao.id)}
                  className={[
                    "rounded-xl border p-3 text-left transition-colors",
                    modalidade === opcao.id
                      ? "border-primary bg-primary/5 shadow-sm"
                      : "border-neutral-200 hover:border-primary",
                  ].join(" ")}
                >
                  <span className="block text-sm font-semibold text-neutral-900">{opcao.titulo}</span>
                  <span className="block text-xs text-neutral-600">{opcao.descricao}</span>
                </button>
              ))}
            </div>
            <h2 className="mb-2 text-base font-bold text-neutral-900">
              {modalidade === "entrega" ? "Endereço de entrega" : "Dados do cliente"}
            </h2>
            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <Input
                  id="checkout-cep"
                  label="CEP"
                  value={cepInput}
                  onChange={handleCepChange}
                  placeholder="00000-000"
                  inputMode="numeric"
                  maxLength={9}
                  error={erroCep}
                />
              </div>
              <Input
                id="checkout-numero"
                label="Número"
                value={numeroInput}
                onChange={handleNumeroChange}
                placeholder="123"
                inputMode="numeric"
                maxLength={10}
              />
              <div className="col-span-3">
                <Input
                  id="checkout-endereco"
                  label="Endereço"
                  value={enderecoInput}
                  onChange={handleEnderecoChange}
                  placeholder="Rua e complemento"
                />
              </div>
            </div>
            {carregandoCep ? (
              <p className="mt-1 text-xs text-neutral-600" role="status">Buscando endereço…</p>
            ) : null}
            {modalidade === "entrega" && enderecoPreenchido ? (
              <div className="mt-2 rounded-xl border border-primary bg-primary/5 p-3 text-sm">
                {calculandoEntrega ? (
                  <p className="text-neutral-600">Calculando taxa e prazo…</p>
                ) : entrega ? (
                  <>
                    <p className="font-semibold text-neutral-900">
                      Entrega padrão • {formatPreco(entrega.taxaEntrega)} • {entrega.etaMinutos} min
                    </p>
                    <p className="text-xs text-neutral-600">
                      {entrega.estimado ? "Distância aproximada pelo CEP informado" : `${String(entrega.distanciaKm).replace(".", ",")} km de distância`}
                    </p>
                  </>
                ) : (
                  <p className="text-neutral-600">Não foi possível calcular a taxa. Tente novamente ou informe outro CEP.</p>
                )}
              </div>
            ) : null}
          </section>

          <section className="border-b border-neutral-200 py-3">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-base font-bold text-neutral-900">Sua sacola</h2>
              <span className="text-xs text-neutral-600">{itens.length} {itens.length === 1 ? "item" : "itens"}</span>
            </div>
            <div className="flex max-h-32 flex-col divide-y divide-neutral-100 overflow-y-auto">
              {itens.map((i) => (
                <div key={i.produtoId} className="py-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-neutral-900">{i.nome}</p>
                      <p className="text-xs text-neutral-600">{formatPreco(i.preco)} cada</p>
                    </div>
                    <span className="shrink-0 whitespace-nowrap text-sm font-bold text-primary">
                      {formatPreco(i.preco * i.quantidade)}
                    </span>
                  </div>
                  <div className="mt-2 flex items-center justify-between">
                    {pedidoId ? (
                      <span className="text-sm font-semibold text-neutral-600">x{i.quantidade}</span>
                    ) : (
                      <QuantityStepper quantidade={i.quantidade} onAlterar={(q) => alterarQuantidade(i.produtoId, q)} />
                    )}
                    {pedidoId ? null : (
                      <button
                        type="button"
                        onClick={() => remover(i.produtoId)}
                        aria-label={`Remover ${i.nome}`}
                        className="flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-neutral-500 hover:bg-danger/10 hover:text-danger"
                      >
                        <Icon name="x" className="h-4 w-4" />
                        Remover
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="mt-auto border-b border-neutral-200 py-3">
            <h2 className="mb-2 text-base font-bold text-neutral-900">Resumo de valores</h2>
            <dl className="space-y-1 text-sm">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-neutral-600">Subtotal</dt>
                <dd className="font-medium text-neutral-900">{formatPreco(total)}</dd>
              </div>
              {modalidade === "entrega" && enderecoPreenchido ? (
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-neutral-600">Taxa de entrega</dt>
                  <dd className="font-medium text-neutral-500">{entrega ? formatPreco(taxaEntrega) : "—"}</dd>
                </div>
              ) : null}
              <div className="flex items-center justify-between gap-2 border-t border-neutral-200 pt-2 text-base font-bold">
                <dt>Total</dt>
                <dd className="text-primary">{formatPreco(totalComTaxa)}</dd>
              </div>
            </dl>
          </section>

          <section className="py-3">
            <h2 className="mb-2 text-base font-bold text-neutral-900">Pagamento pelo app</h2>
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-11 shrink-0 items-center justify-center rounded-lg bg-primary text-xs font-bold text-white">
                PIX
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-neutral-900">{METODOS_PAGAMENTO[0].nome}</p>
                <p className="truncate text-xs text-neutral-600">{METODOS_PAGAMENTO[0].descricao}</p>
              </div>
              <button
                type="button"
                onClick={() => setMetodoModalAberto(true)}
                className="shrink-0 text-sm font-semibold text-primary underline underline-offset-2 hover:text-primary-dark"
              >
                Trocar
              </button>
            </div>
          </section>
            </>
          )}
        </main>

        {sacolaVazia ? null : (
          <div className="sticky bottom-[calc(env(safe-area-inset-bottom)_+_4.75rem)] z-40 shrink-0 border-t border-neutral-200 bg-white px-4 pb-3 pt-2 lg:bottom-0">
            {pedidoId ? (
              <Button fullWidth size="lg" variant="secondary" onClick={() => setModalAberto(true)}>
                Continuar pagamento
              </Button>
            ) : (
              <Button fullWidth size="lg" loading={criando} disabled={lojaFechada} onClick={handleCriarPedido}>
                {lojaFechada ? "Loja fechada" : "Fazer pedido"}
              </Button>
            )}
          </div>
        )}
      </div>

      <Modal open={metodoModalAberto} onClose={() => setMetodoModalAberto(false)} title="Forma de pagamento">
        <ListaMetodos metodo={metodo} onSelecionar={(id) => { setMetodo(id); setMetodoModalAberto(false) }} />
      </Modal>

      <Modal open={modalAberto && Boolean(pedidoId)} onClose={() => setModalAberto(false)} title={pix ? "Pagamento PIX" : "Pedido criado"}>
        <PedidoCriadoCard
          pedidoId={pedidoId}
          total={totalComTaxa}
          metodo={metodo}
          onSelecionarMetodo={setMetodo}
          gerandoPix={gerandoPix}
          onGerarPix={handleGerarPix}
          pix={pix}
          onConcluir={handleConcluir}
        />
      </Modal>
    </div>
  )
}

function ListaMetodos({ metodo, onSelecionar }) {
  return (
    <div className="flex flex-col gap-2" role="radiogroup" aria-label="Forma de pagamento">
      {METODOS_PAGAMENTO.map((m) => (
        <button
          key={m.id}
          type="button"
          role="radio"
          aria-checked={metodo === m.id}
          disabled={!m.disponivel}
          onClick={() => onSelecionar(m.id)}
          className={[
            "flex items-center gap-3 rounded-xl border p-3 text-left transition-colors",
            !m.disponivel
              ? "cursor-not-allowed border-neutral-200 bg-neutral-100 opacity-70"
              : metodo === m.id
                ? "border-primary bg-primary/5 shadow-sm"
                : "border-neutral-200 hover:border-primary",
          ].join(" ")}
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary text-xs font-bold text-white">
            {m.id === "pix" ? "PIX" : m.nome.slice(0, 2).toUpperCase()}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold text-neutral-900">{m.nome}</span>
            <span className="block text-xs text-neutral-600">{m.descricao}</span>
          </span>
          {!m.disponivel ? <Badge tone="neutral">Em breve</Badge> : <Badge tone="success">Disponível</Badge>}
        </button>
      ))}
    </div>
  )
}

ListaMetodos.propTypes = {
  metodo: PropTypes.string.isRequired,
  onSelecionar: PropTypes.func.isRequired,
}

function PedidoCriadoCard({ pedidoId, total, metodo, onSelecionarMetodo, gerandoPix, onGerarPix, pix, onConcluir }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3 rounded-xl border border-success bg-success/10 p-4">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-success text-white">
          <Icon name="check" className="h-6 w-6" />
        </span>
        <div className="min-w-0">
          <p className="font-bold">Pedido #{String(pedidoId).slice(0, 8).toUpperCase()}</p>
          <div className="mt-1"><Badge tone="info">Aguardando pagamento</Badge></div>
        </div>
        <span className="ml-auto shrink-0 font-bold text-primary">{formatPreco(total)}</span>
      </div>
      {pix ? (
        <PixResultado pix={pix} onConcluir={onConcluir} />
      ) : (
        <>
          <div>
            <p className="mb-2 text-sm font-semibold">Como quer pagar?</p>
            <ListaMetodos metodo={metodo} onSelecionar={onSelecionarMetodo} />
          </div>
          {metodo !== "pix" ? null : (
            <Button fullWidth loading={gerandoPix} onClick={onGerarPix}>Gerar PIX</Button>
          )}
        </>
      )}
    </div>
  )
}

PedidoCriadoCard.propTypes = {
  pedidoId: PropTypes.string.isRequired,
  total: PropTypes.number.isRequired,
  metodo: PropTypes.string.isRequired,
  onSelecionarMetodo: PropTypes.func.isRequired,
  gerandoPix: PropTypes.bool.isRequired,
  onGerarPix: PropTypes.func.isRequired,
  pix: PropTypes.shape({
    pixCopiaECola: PropTypes.string.isRequired,
    valorBruto: PropTypes.number.isRequired,
    valorTotal: PropTypes.number,
  }),
  onConcluir: PropTypes.func.isRequired,
}

function PixResultado({ pix, onConcluir }) {
  const [copiado, setCopiado] = useState(false)

  async function handleCopiar() {
    try {
      await navigator.clipboard.writeText(pix.pixCopiaECola)
      setCopiado(true)
    } catch {
      setCopiado(false)
    }
  }

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-success bg-success/5 p-4">
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-14 shrink-0 items-center justify-center rounded-lg bg-primary text-sm font-bold text-white">
          PIX
        </span>
        <div className="min-w-0">
          <p className="font-bold text-neutral-900">PIX gerado com sucesso</p>
          <p className="text-xs text-neutral-600">Pague pelo app do seu banco para continuar.</p>
        </div>
      </div>

      <div className="flex items-center justify-between rounded-xl bg-white px-4 py-3 shadow-sm">
        <span className="text-sm text-neutral-600">Valor do pedido</span>
        <span className="text-lg font-bold text-primary">{formatPreco(pix.valorTotal ?? pix.valorBruto)}</span>
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="text-sm font-semibold text-neutral-900">Código copia e cola</span>
          <Button type="button" size="sm" variant="secondary" onClick={handleCopiar}>
            {copiado ? "Copiado!" : "Copiar"}
          </Button>
        </div>
        <div className="max-h-24 overflow-y-auto break-all rounded-xl border border-neutral-200 bg-white p-3 font-mono text-xs text-neutral-600">
          {pix.pixCopiaECola}
        </div>
      </div>

      <Button fullWidth onClick={onConcluir}>Concluir</Button>
    </div>
  )
}

PixResultado.propTypes = {
  pix: PropTypes.shape({
    pixCopiaECola: PropTypes.string.isRequired,
    valorBruto: PropTypes.number.isRequired,
    valorTotal: PropTypes.number,
  }).isRequired,
  onConcluir: PropTypes.func.isRequired,
}
