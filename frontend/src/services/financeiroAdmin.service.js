import { apiClient } from "../lib/apiClient"

export const financeiroAdminService = {
  metricas() {
    return apiClient.get("/api/admin/financeiro/metricas").then((r) => r.data)
  },
  transacoes({ status, busca, pagina = 1, tamanho = 20 } = {}) {
    return apiClient.get("/api/admin/financeiro/transacoes", { params: { status, busca, pagina, tamanho } }).then((r) => r.data)
  },
  recusar(pagamentoId, motivo) {
    return apiClient.patch(`/api/admin/financeiro/pagamentos/${pagamentoId}/recusar`, { motivo }).then((r) => r.data)
  },
  reembolsar(pagamentoId, motivo) {
    return apiClient.post(`/api/admin/financeiro/pagamentos/${pagamentoId}/reembolso`, { motivo }).then((r) => r.data)
  },
  taxaCancelamento({ de, ate } = {}) {
    return apiClient.get("/api/admin/financeiro/taxa-cancelamento", { params: { de, ate } }).then((r) => r.data)
  },
}
