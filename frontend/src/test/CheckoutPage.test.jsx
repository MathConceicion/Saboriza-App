import { fireEvent, render, screen } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import CheckoutPage from "../pages/CheckoutPage"

const mocks = vi.hoisted(() => ({
  definirEndereco: vi.fn(),
  definirNumero: vi.fn(),
  remover: vi.fn(),
  alterarQuantidade: vi.fn(),
  limpar: vi.fn(),
  showToast: vi.fn(),
  navigate: vi.fn(),
  criarPedido: vi.fn(),
  simularPix: vi.fn(),
  obterLoja: vi.fn(),
}))

vi.mock("../context/CartContext", () => ({
  useCart: () => ({
    lojaId: "loja-1",
    itens: [{ produtoId: "p1", nome: "Pizza", preco: 59.9, quantidade: 1 }],
    total: 59.9,
    remover: mocks.remover,
    alterarQuantidade: mocks.alterarQuantidade,
    limpar: mocks.limpar,
  }),
}))

vi.mock("../context/AddressContext", () => ({
  useAddress: () => ({
    cep: "01310-100",
    endereco: "Av. Paulista, 1000, 123",
    logradouro: "Av. Paulista, 1000",
    numero: "123",
    latitude: -23.5,
    longitude: -46.6,
    definirEndereco: mocks.definirEndereco,
    definirNumero: mocks.definirNumero,
  }),
}))

vi.mock("../context/UiContext", () => ({ useUi: () => ({ showToast: mocks.showToast }) }))

vi.mock("../services/pedidos.service", () => ({
  pedidosService: { criar: mocks.criarPedido, simularPix: mocks.simularPix },
}))

vi.mock("../services/lojas.service", () => ({
  lojasService: { obter: mocks.obterLoja },
}))

vi.mock("../services/cep.service", () => ({
  cepService: {
    consultar: vi.fn(() => Promise.resolve({
      cep: "01310-100",
      endereco: "Av. Paulista",
      latitude: -23.5,
      longitude: -46.6,
    })),
  },
}))

vi.mock("../hooks/useDebouncedValue", () => ({ useDebouncedValue: (valor) => valor }))

vi.mock("react-router-dom", () => ({ useNavigate: () => mocks.navigate }))

describe("CheckoutPage", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.obterLoja.mockResolvedValue({ nome: "Pizzaria Teste" })
  })

  it("mantém CEP, número e rua e propaga a edição do número", () => {
    render(<CheckoutPage />)

    expect(screen.getByLabelText("CEP")).toHaveValue("01310-100")
    expect(screen.getByLabelText("Endereço")).toHaveValue("Av. Paulista, 1000")

    const numero = screen.getByLabelText("Número")
    expect(numero).toHaveValue("123")

    fireEvent.change(numero, { target: { value: "456" } })

    expect(mocks.definirNumero).toHaveBeenCalledWith("456")
  })

  it("bloqueia o pedido quando a loja está fechada", async () => {
    mocks.obterLoja.mockResolvedValue({
      nome: "Pizzaria Teste",
      abertoAgora: false,
      horariosSemanais: [{ dia: 1, abertura: "09:00", fechamento: "18:00", ativo: true }],
    })

    render(<CheckoutPage />)

    const botao = await screen.findByRole("button", { name: "Loja fechada" })
    expect(botao).toBeDisabled()
    fireEvent.click(botao)

    expect(screen.getByText(/está fechada no momento/)).toBeTruthy()
    expect(mocks.criarPedido).not.toHaveBeenCalled()
  })
})
