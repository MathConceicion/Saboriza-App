import { apiClient } from "../lib/apiClient"

export const adminService = {
  atualizarTaxa(novaTaxaPercentual) {
    return apiClient.patch("/api/admin/configuracoes/taxa-comissao", { novaTaxaPercentual }).then((r) => r.data)
  },
  listarAuditLogs({ entidade, entidadeId, usuarioId } = {}) {
    return apiClient.get("/api/admin/audit-logs", { params: { entidade, entidadeId, usuarioId } }).then((r) => r.data)
  },
  faturamento({ de, ate }) {
    return apiClient.get("/api/admin/relatorios/faturamento", { params: { de, ate } }).then((r) => r.data)
  },
  exportarFaturamento({ de, ate }) {
    return apiClient
      .get("/api/admin/relatorios/faturamento/exportar", { params: { de, ate }, responseType: "blob" })
      .then((r) => r.data)
  },
}
