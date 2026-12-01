import { apiClient } from "../lib/apiClient"

export const notificacoesService = {
  listar({ apenasNaoLidas, pagina = 1, tamanho = 20 } = {}) {
    return apiClient.get("/api/admin/notificacoes", { params: { apenasNaoLidas, pagina, tamanho } }).then((r) => r.data)
  },
  contarNaoLidas() {
    return apiClient.get("/api/admin/notificacoes/contar-nao-lidas").then((r) => r.data)
  },
  marcarLida(notificacaoId) {
    return apiClient.patch(`/api/admin/notificacoes/${notificacaoId}/ler`).then((r) => r.data)
  },
  enviarComunicadoGeral({ titulo, mensagem, url } = {}) {
    return apiClient.post("/api/admin/notificacoes/comunicado-geral", { titulo, mensagem, url }).then((r) => r.data)
  },
  enviarParaLoja(lojaId, { titulo, mensagem, url } = {}) {
    return apiClient.post(`/api/admin/notificacoes/loja/${lojaId}`, { titulo, mensagem, url }).then((r) => r.data)
  },
  listarMinhas({ apenasNaoLidas, pagina = 1, tamanho = 20 } = {}) {
    return apiClient.get("/api/notificacoes", { params: { apenasNaoLidas, pagina, tamanho } }).then((r) => r.data)
  },
  contarMinhasNaoLidas() {
    return apiClient.get("/api/notificacoes/contar-nao-lidas").then((r) => r.data)
  },
  marcarMinhaLida(notificacaoId) {
    return apiClient.patch(`/api/notificacoes/${notificacaoId}/ler`).then((r) => r.data)
  },
  marcarTodasLidas() {
    return apiClient.patch("/api/notificacoes/ler-todas").then((r) => r.data)
  },
}
