export function formatDistancia(km) {
  return `${km.toFixed(1).replace(".", ",")} km`
}

const formatadorPreco = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" })

export function formatPreco(valor) {
  return formatadorPreco.format(valor)
}

export function formatDataHora(iso) {
  return new Date(iso).toLocaleString("pt-BR")
}
