import { apiClient } from "../lib/apiClient"

export const cepService = {
  consultar(cep) {
    return apiClient.get("/api/cep", { params: { cep } }).then((r) => r.data)
  },
}
