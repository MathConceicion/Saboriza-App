export const TIPO_OPCOES = [
  { valor: 1, rotulo: "Solicitação de Loja" },
  { valor: 2, rotulo: "Novo Usuário" },
  { valor: 3, rotulo: "Loja Aprovada" },
  { valor: 4, rotulo: "Loja Recusada" },
  { valor: 5, rotulo: "Loja Suspensa" },
  { valor: 6, rotulo: "Usuário Bloqueado" },
  { valor: 7, rotulo: "Sistema" },
  { valor: 8, rotulo: "Solicitação" },
]

export function tipoLabel(tipo) {
  const opcao = TIPO_OPCOES.find((item) => item.valor === tipo)
  return opcao ? opcao.rotulo : "—"
}
