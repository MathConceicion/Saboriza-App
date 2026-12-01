import { apiClient } from "../lib/apiClient"

export const adminDashboardService = {
  estatisticas() {
    return apiClient.get("/api/admin/dashboard/estatisticas").then((r) => r.data)
  },
  crescimento(meses = 6) {
    return apiClient.get("/api/admin/dashboard/crescimento", { params: { meses } }).then((r) => r.data)
  },
  lojasMaisUtilizadas({ quantidade = 5, de, ate } = {}) {
    return apiClient.get("/api/admin/dashboard/lojas-mais-utilizadas", { params: { quantidade, de, ate } }).then((r) => r.data)
  },
  taxaAprovacaoLojas() {
    return apiClient.get("/api/admin/dashboard/taxa-aprovacao-lojas").then((r) => r.data)
  },
}
