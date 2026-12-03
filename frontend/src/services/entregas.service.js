import { apiClient } from "../lib/apiClient"

export const entregasService = {
  listarDaLoja() {
    return apiClient.get("/api/vendedor/entregas").then((r) => r.data)
  },
  listarEmAndamento() {
    return apiClient.get("/api/admin/entregas").then((r) => r.data)
  },
}
