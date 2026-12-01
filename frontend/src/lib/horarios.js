import { validarHora } from "./validators"

export const DIAS_SEMANA = [
  { dia: 1, curto: "Seg", longo: "Segunda-feira" },
  { dia: 2, curto: "Ter", longo: "Terça-feira" },
  { dia: 3, curto: "Qua", longo: "Quarta-feira" },
  { dia: 4, curto: "Qui", longo: "Quinta-feira" },
  { dia: 5, curto: "Sex", longo: "Sexta-feira" },
  { dia: 6, curto: "Sáb", longo: "Sábado" },
  { dia: 7, curto: "Dom", longo: "Domingo" },
]

export const TAMANHO_MAXIMO_JSON = 4096

export function rotuloDia(dia) {
  return DIAS_SEMANA.find((entrada) => entrada.dia === dia)?.curto ?? "?"
}

export function rotuloDiaLongo(dia) {
  return DIAS_SEMANA.find((entrada) => entrada.dia === dia)?.longo ?? "Dia inválido"
}

export function criarDia(dia, abertura = "09:00", fechamento = "18:00", ativo = true) {
  return { dia, abertura, fechamento, ativo }
}

export function horariosPadrao() {
  return DIAS_SEMANA.map((entrada) => criarDia(entrada.dia))
}

export function horariosDeLegacy(abertura, fechamento) {
  if (!validarHora(abertura) || !validarHora(fechamento)) return horariosPadrao()
  return DIAS_SEMANA.map((entrada) => criarDia(entrada.dia, abertura, fechamento))
}

export function deHorariosSemanais(dias) {
  if (!Array.isArray(dias)) return horariosPadrao()
  const vistos = new Set()
  const existentes = dias
    .filter((entrada) => Number.isInteger(entrada?.dia) && entrada.dia >= 1 && entrada.dia <= 7 && !vistos.has(entrada.dia))
    .map((entrada) => {
      vistos.add(entrada.dia)
      return {
        dia: entrada.dia,
        abertura: typeof entrada.abertura === "string" ? entrada.abertura : "",
        fechamento: typeof entrada.fechamento === "string" ? entrada.fechamento : "",
        ativo: Boolean(entrada.ativo),
      }
    })
  const faltantes = DIAS_SEMANA.filter((entrada) => !vistos.has(entrada.dia)).map((entrada) => criarDia(entrada.dia, "09:00", "18:00", false))
  return [...existentes, ...faltantes].sort((a, b) => a.dia - b.dia)
}

export function validarHorariosSemanais(dias) {
  const erros = {}
  if (!Array.isArray(dias)) return { _global: "Lista de horários inválida." }
  if (dias.length > 7) erros._global = "Máximo de 7 dias por semana."
  if (serializarHorarios(dias).length > TAMANHO_MAXIMO_JSON) erros._global = `Payload excede ${TAMANHO_MAXIMO_JSON} caracteres.`
  const vistos = new Set()
  dias.forEach((entrada, indice) => {
    const mensagens = []
    if (!Number.isInteger(entrada?.dia) || entrada.dia < 1 || entrada.dia > 7) mensagens.push("Dia inválido.")
    else if (vistos.has(entrada.dia)) mensagens.push("Dia duplicado.")
    else vistos.add(entrada.dia)
    const aberturaValida = validarHora(entrada?.abertura)
    const fechamentoValido = validarHora(entrada?.fechamento)
    if (!aberturaValida) mensagens.push("Abertura inválida. Use HH:mm.")
    if (!fechamentoValido) mensagens.push("Fechamento inválido. Use HH:mm.")
    if (aberturaValida && fechamentoValido && entrada.abertura >= entrada.fechamento) mensagens.push("Abertura deve ser anterior ao fechamento.")
    if (mensagens.length > 0) erros[indice] = mensagens.join(" ")
  })
  return erros
}

export function serializarHorarios(dias) {
  return JSON.stringify(
    (Array.isArray(dias) ? dias : [])
      .map((entrada) => ({
        dia: entrada?.dia,
        abertura: entrada?.abertura,
        fechamento: entrada?.fechamento,
        ativo: Boolean(entrada?.ativo),
      }))
      .sort((a, b) => a.dia - b.dia)
  )
}

export function formatarHorariosSemanais(dias) {
  const ativos = (Array.isArray(dias) ? dias : [])
    .filter((entrada) => entrada?.ativo && validarHora(entrada.abertura) && validarHora(entrada.fechamento))
    .sort((a, b) => a.dia - b.dia)
  if (ativos.length === 0) return null
  const grupos = []
  ativos.forEach((entrada) => {
    const ultimo = grupos[grupos.length - 1]
    if (ultimo && ultimo.abertura === entrada.abertura && ultimo.fechamento === entrada.fechamento && entrada.dia === ultimo.fim + 1) {
      ultimo.fim = entrada.dia
      return
    }
    grupos.push({ inicio: entrada.dia, fim: entrada.dia, abertura: entrada.abertura, fechamento: entrada.fechamento })
  })
  return grupos
    .map((grupo) => `${rotuloDia(grupo.inicio)}${grupo.fim !== grupo.inicio ? `–${rotuloDia(grupo.fim)}` : ""} ${grupo.abertura}–${grupo.fechamento}`)
    .join(" • ")
}
