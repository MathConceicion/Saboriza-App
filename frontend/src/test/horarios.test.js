import { describe, expect, it } from "vitest"
import {
  TAMANHO_MAXIMO_JSON,
  criarDia,
  deHorariosSemanais,
  formatarHorariosSemanais,
  horariosDeLegacy,
  serializarHorarios,
  validarHorariosSemanais,
} from "../lib/horarios"

describe("validarHorariosSemanais", () => {
  it("aceita dias únicos com HH:mm válido e abertura anterior ao fechamento", () => {
    const dias = [criarDia(1, "09:00", "18:00"), criarDia(7, "10:00", "14:00")]

    expect(validarHorariosSemanais(dias)).toEqual({})
  })

  it("rejeita dias duplicados", () => {
    const dias = [criarDia(1, "09:00", "18:00"), criarDia(1, "10:00", "14:00")]

    expect(validarHorariosSemanais(dias)[1]).toContain("Dia duplicado.")
  })

  it("rejeita dia fora de 1..7", () => {
    expect(validarHorariosSemanais([criarDia(0, "09:00", "18:00")])[0]).toContain("Dia inválido.")
    expect(validarHorariosSemanais([criarDia(8, "09:00", "18:00")])[0]).toContain("Dia inválido.")
  })

  it("rejeita HH:mm inválido", () => {
    expect(validarHorariosSemanais([criarDia(1, "9:00", "18:00")])[0]).toContain("Abertura inválida.")
  })

  it("rejeita abertura igual ou posterior ao fechamento", () => {
    expect(validarHorariosSemanais([criarDia(1, "18:00", "18:00")])[0]).toContain("Abertura deve ser anterior ao fechamento.")
    expect(validarHorariosSemanais([criarDia(1, "19:00", "18:00")])[0]).toContain("Abertura deve ser anterior ao fechamento.")
  })

  it("rejeita mais de sete entradas", () => {
    const dias = Array.from({ length: 8 }, (_, indice) => criarDia(indice + 1, "09:00", "18:00"))

    expect(validarHorariosSemanais(dias)._global).toContain("Máximo de 7 dias")
  })

  it("rejeita payload acima do limite", () => {
    const dias = [criarDia(1, "09:00", "18:00")]
    dias[0].abertura = "0".repeat(TAMANHO_MAXIMO_JSON)

    expect(validarHorariosSemanais(dias)._global).toContain("Payload excede")
  })
})

describe("adaptadores de horário", () => {
  it("converte horário único legado para os sete dias", () => {
    const dias = horariosDeLegacy("08:30", "20:00")

    expect(dias).toHaveLength(7)
    expect(dias.every((entrada) => entrada.abertura === "08:30" && entrada.fechamento === "20:00" && entrada.ativo)).toBe(true)
  })

  it("preenche dias ausentes como fechados", () => {
    const dias = deHorariosSemanais([{ dia: 1, abertura: "09:00", fechamento: "18:00", ativo: true }])

    expect(dias).toHaveLength(7)
    expect(dias.find((entrada) => entrada.dia === 2).ativo).toBe(false)
  })

  it("serializa no contrato com dia, abertura, fechamento e ativo", () => {
    const json = JSON.parse(serializarHorarios([criarDia(7, "10:00", "14:00")]))

    expect(json).toEqual([{ dia: 7, abertura: "10:00", fechamento: "14:00", ativo: true }])
  })

  it("agrupa dias consecutivos com o mesmo horário ao formatar", () => {
    const dias = [1, 2, 3, 4, 5].map((dia) => criarDia(dia, "09:00", "18:00"))

    expect(formatarHorariosSemanais(dias)).toBe("Seg–Sex 09:00–18:00")
  })

  it("retorna nulo quando não há dias ativos", () => {
    expect(formatarHorariosSemanais([criarDia(1, "09:00", "18:00", false)])).toBeNull()
  })
})
