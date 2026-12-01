import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import ConfiguracoesPage from "../pages/ConfiguracoesPage"

const mocks = vi.hoisted(() => ({
  obterLoja: vi.fn(),
  atualizarLoja: vi.fn(),
  definirHorarios: vi.fn(),
  enviarImagem: vi.fn(),
  showToast: vi.fn(),
}))

vi.mock("../services/vendedor.service", () => ({
  vendedorService: {
    obterLoja: mocks.obterLoja,
    atualizarLoja: mocks.atualizarLoja,
    definirHorarios: mocks.definirHorarios,
  },
}))

vi.mock("../services/usuarios.service", () => ({ usuariosService: { enviarImagem: mocks.enviarImagem } }))

vi.mock("../context/UiContext", () => ({ useUi: () => ({ showToast: mocks.showToast }) }))

vi.mock("../components/product/ImagemUpload", () => ({ ImagemUpload: () => null }))

describe("ConfiguracoesPage - horários semanais", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.obterLoja.mockResolvedValue({
      lojaId: "loja-1",
      nome: "Cantina da Maria",
      categoriaNome: "Pizzarias",
      enderecoComercial: "Av. Paulista, 1000",
      cep: "01310-100",
      descricao: "",
      fotoUrl: null,
      horarioAbertura: "09:00",
      horarioFechamento: "18:00",
      horariosSemanais: null,
    })
    mocks.atualizarLoja.mockResolvedValue(undefined)
    mocks.definirHorarios.mockResolvedValue(undefined)
  })

  it("renderiza uma linha por dia a partir do horário único legado", async () => {
    render(<ConfiguracoesPage />)

    await waitFor(() => expect(screen.getAllByLabelText(/^Ativo /)).toHaveLength(7))
    expect(screen.getByLabelText("Abertura Segunda-feira")).toHaveValue("09:00")
    expect(screen.getByLabelText("Fechamento Domingo")).toHaveValue("18:00")
  })

  it("exibe erro inline quando abertura não é anterior ao fechamento", async () => {
    render(<ConfiguracoesPage />)
    await waitFor(() => expect(screen.getAllByLabelText(/^Ativo /)).toHaveLength(7))

    fireEvent.change(screen.getByLabelText("Abertura Segunda-feira"), { target: { value: "19:00" } })
    fireEvent.click(screen.getByRole("button", { name: "Salvar alterações" }))

    await waitFor(() => expect(screen.getByText(/Abertura deve ser anterior ao fechamento/)).toBeTruthy())
    expect(mocks.definirHorarios).not.toHaveBeenCalled()
  })

  it("permite remover e adicionar dias", async () => {
    render(<ConfiguracoesPage />)
    await waitFor(() => expect(screen.getAllByLabelText(/^Ativo /)).toHaveLength(7))

    fireEvent.click(screen.getByLabelText("Remover Domingo"))
    expect(screen.getAllByLabelText(/^Ativo /)).toHaveLength(6)

    fireEvent.click(screen.getByRole("button", { name: "Adicionar dia" }))
    expect(screen.getAllByLabelText(/^Ativo /)).toHaveLength(7)
    expect(screen.getByLabelText("Abertura Domingo")).toHaveValue("09:00")
  })

  it("salva o horário semanal no contrato da API", async () => {
    render(<ConfiguracoesPage />)
    await waitFor(() => expect(screen.getAllByLabelText(/^Ativo /)).toHaveLength(7))

    fireEvent.click(screen.getByRole("button", { name: "Salvar alterações" }))

    await waitFor(() => expect(mocks.definirHorarios).toHaveBeenCalledTimes(1))
    const [lojaId, json] = mocks.definirHorarios.mock.calls[0]
    expect(lojaId).toBe("loja-1")
    expect(JSON.parse(json)).toHaveLength(7)
    expect(JSON.parse(json)[0]).toEqual({ dia: 1, abertura: "09:00", fechamento: "18:00", ativo: true })
    expect(mocks.showToast).toHaveBeenCalledWith("Loja e horários atualizados", "success")
  })
})
