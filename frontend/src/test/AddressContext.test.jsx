import { act, renderHook } from "@testing-library/react"
import { beforeEach, describe, expect, it } from "vitest"
import { AddressProvider, comporEndereco, useAddress } from "../context/AddressContext"

describe("comporEndereco", () => {
  it("concatena logradouro e número", () => {
    expect(comporEndereco("Av. Paulista, 1000", "456")).toBe("Av. Paulista, 1000, 456")
  })

  it("mantém apenas o logradouro quando número está vazio", () => {
    expect(comporEndereco("Av. Paulista, 1000", "")).toBe("Av. Paulista, 1000")
  })

  it("retorna nulo quando não há endereço", () => {
    expect(comporEndereco(null, null)).toBeNull()
  })
})

describe("AddressProvider", () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it("persiste endereço com número concatenado", () => {
    const { result } = renderHook(() => useAddress(), { wrapper: AddressProvider })

    act(() => {
      result.current.definirEndereco("01310-100", "Av. Paulista", -23.5, -46.6, "456")
    })

    expect(result.current.numero).toBe("456")
    expect(result.current.logradouro).toBe("Av. Paulista")
    expect(result.current.endereco).toBe("Av. Paulista, 456")
    expect(JSON.parse(localStorage.getItem("saboriza:address")).endereco).toBe("Av. Paulista, 456")
  })

  it("altera número sem duplicar o logradouro", () => {
    const { result } = renderHook(() => useAddress(), { wrapper: AddressProvider })

    act(() => {
      result.current.definirEndereco("01310-100", "Av. Paulista", -23.5, -46.6, "100")
    })
    act(() => {
      result.current.definirNumero("789")
    })

    expect(result.current.numero).toBe("789")
    expect(result.current.endereco).toBe("Av. Paulista, 789")
  })

  it("carrega endereço salvo sem número", () => {
    localStorage.setItem("saboriza:address", JSON.stringify({
      cep: "01310-100",
      endereco: "Av. Paulista",
      latitude: -23.5,
      longitude: -46.6,
    }))

    const { result } = renderHook(() => useAddress(), { wrapper: AddressProvider })

    expect(result.current.logradouro).toBe("Av. Paulista")
    expect(result.current.endereco).toBe("Av. Paulista")
    expect(result.current.numero).toBeNull()
  })
})
