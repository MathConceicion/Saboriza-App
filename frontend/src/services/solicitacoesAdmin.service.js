import { apiClient } from "../lib/apiClient"

export const solicitacoesAdminService = {
  listar({ status, tipo, busca, pagina = 1, tamanho = 20 } = {}) {
    return apiClient.get("/api/admin/solicitacoes", { params: { status, tipo, busca, pagina, tamanho } }).then((r) => r.data)
  },
  aprovar(solicitacaoId) {
    return apiClient.patch(`/api/admin/solicitacoes/${solicitacaoId}/aprovar`).then((r) => r.data)
  },
  recusar(solicitacaoId, motivo) {
    return apiClient.patch(`/api/admin/solicitacoes/${solicitacaoId}/recusar`, { motivo }).then((r) => r.data)
  },
}
