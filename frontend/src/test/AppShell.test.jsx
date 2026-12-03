import { render, screen } from "@testing-library/react"
import { MemoryRouter } from "react-router-dom"
import { describe, expect, it, vi } from "vitest"
import AppShell from "../components/layout/AppShell"

vi.mock("../components/layout/Header", () => ({ Header: () => <div data-testid="header" /> }))
vi.mock("../components/layout/Footer", () => ({ Footer: () => null }))
vi.mock("../components/ui/Toast", () => ({ Toast: () => null }))
vi.mock("../context/CartContext", () => ({ useCart: () => ({ itens: [] }) }))

function renderShell(caminho) {
  return render(
    <MemoryRouter initialEntries={[caminho]}>
      <AppShell />
    </MemoryRouter>,
  )
}

describe("AppShell", () => {
  it("mantém as quatro abas no shell público", () => {
    renderShell("/buscar")

    const navegacao = screen.getByRole("navigation", { name: "Navegação principal" })
    expect(navegacao).toBeTruthy()
    expect(screen.getByRole("link", { name: "Início" })).toHaveAttribute("aria-current", "page")
    expect(screen.getByRole("link", { name: "Pedidos" })).toBeTruthy()
    expect(screen.getByRole("link", { name: "Sacola" })).toBeTruthy()
    expect(screen.getByRole("link", { name: "Perfil" })).toBeTruthy()
  })

  it("marca a aba Início como ativa na raiz", () => {
    renderShell("/")

    expect(screen.getByRole("link", { name: "Início" })).toHaveAttribute("aria-current", "page")
  })

  it("mantém as abas no checkout com a Sacola ativa", () => {
    renderShell("/checkout")

    expect(screen.getByRole("navigation", { name: "Navegação principal" })).toBeTruthy()
    expect(screen.getByRole("link", { name: "Sacola" })).toHaveAttribute("aria-current", "page")
  })

  it("não mostra abas no painel do vendedor", () => {
    renderShell("/vendedor/dashboard")

    expect(screen.queryByRole("navigation", { name: "Navegação principal" })).toBeNull()
  })
})
