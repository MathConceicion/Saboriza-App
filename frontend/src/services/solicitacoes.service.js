import { apiClient } from "../lib/apiClient"

export const solicitacoesService = {
  listar({ status, pagina = 1, tamanho = 20 } = {}) {
    return apiClient.get("/api/solicitacoes", { params: { status, pagina, tamanho } }).then((r) => r.data)
  },
  criar({ tipo, titulo, descricao, dadosAlteradosJson }) {
    return apiClient.post("/api/solicitacoes", { tipo, titulo, descricao, dadosAlteradosJson }).then((r) => r.data)
  },
}
