import { apiClient } from "../lib/apiClient"

export const pedidosService = {
  estimarEntrega({ lojaId, cep, latitude, longitude }) {
    return apiClient
      .get("/api/entregas/estimar", { params: { lojaId, cep, lat: latitude, lng: longitude } })
      .then((r) => r.data)
  },
  criar({ lojaId, itens, modalidade, taxaEntrega, etaMinutos, distanciaKm, cep, latitude, longitude }) {
    return apiClient
      .post("/api/pedidos", { lojaId, itens, modalidade, taxaEntrega, etaMinutos, distanciaKm, cep, latitude, longitude })
      .then((r) => r.data)
  },
  listarPendentes() {
    return apiClient.get("/api/vendedor/pedidos-pendentes").then((r) => r.data)
  },
  listarMeus() {
    return apiClient.get("/api/pedidos/meus").then((r) => r.data)
  },
  acompanhar(pedidoId) {
    return apiClient.get(`/api/pedidos/${pedidoId}/acompanhamento`).then((r) => r.data)
  },
  saiuParaEntrega(pedidoId) {
    return apiClient.post(`/api/pedidos/${pedidoId}/saiu-para-entrega`).then((r) => r.data)
  },
  confirmarEntrega(pedidoId, codigo) {
    return apiClient.post(`/api/pedidos/${pedidoId}/confirmar-entrega`, { codigo }).then((r) => r.data)
  },
  cancelar(pedidoId, motivo) {
    return apiClient.post(`/api/pedidos/${pedidoId}/cancelar`, { motivo }).then((r) => r.data)
  },
  aprovar(pedidoId) {
    return apiClient.post(`/api/pedidos/${pedidoId}/aprovar`).then((r) => r.data)
  },
  recusar(pedidoId, motivo) {
    return apiClient.post(`/api/pedidos/${pedidoId}/recusar`, { motivo: motivo || null }).then((r) => r.data)
  },
  simularPix(pedidoId) {
    return apiClient.post(`/api/pedidos/${pedidoId}/simular-pix`).then((r) => r.data)
  },
}
