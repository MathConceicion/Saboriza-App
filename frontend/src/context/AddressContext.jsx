import { createContext, useCallback, useContext, useState, useEffect } from "react"
import PropTypes from "prop-types"

const AddressContext = createContext(null)

export function comporEndereco(logradouro, numero) {
  const base = (logradouro ?? "").trim()
  const complemento = (numero ?? "").trim()
  if (!base) return complemento || null
  if (!complemento) return base
  return `${base}, ${complemento}`
}

function carregarEnderecoSalvo() {
  const vazio = { cep: null, endereco: null, logradouro: null, numero: null, latitude: null, longitude: null }
  const raw = localStorage.getItem("saboriza:address")
  if (!raw) return vazio
  try {
    const salvo = JSON.parse(raw)
    const logradouro = salvo.logradouro ?? salvo.endereco ?? null
    return {
      cep: salvo.cep ?? null,
      endereco: comporEndereco(logradouro, salvo.numero),
      logradouro,
      numero: salvo.numero ?? null,
      latitude: salvo.latitude ?? null,
      longitude: salvo.longitude ?? null,
    }
  } catch {
    return vazio
  }
}

export function AddressProvider({ children }) {
  const [address, setAddress] = useState(carregarEnderecoSalvo)

  useEffect(() => {
    localStorage.setItem("saboriza:address", JSON.stringify(address))
  }, [address])

  const definirEndereco = useCallback((cep, logradouro, latitude, longitude, numero = null) => {
    setAddress({
      cep,
      logradouro: logradouro ?? null,
      numero: numero || null,
      endereco: comporEndereco(logradouro, numero),
      latitude,
      longitude,
    })
  }, [])

  const definirNumero = useCallback((numero) => {
    setAddress((atual) => ({
      ...atual,
      numero: numero || null,
      endereco: comporEndereco(atual.logradouro ?? atual.endereco, numero),
    }))
  }, [])

  const limpar = useCallback(() => {
    setAddress({ cep: null, endereco: null, logradouro: null, numero: null, latitude: null, longitude: null })
  }, [])

  return <AddressContext.Provider value={{ ...address, definirEndereco, definirNumero, limpar }}>{children}</AddressContext.Provider>
}

AddressProvider.propTypes = {
  children: PropTypes.node.isRequired,
}

export function useAddress() {
  const ctx = useContext(AddressContext)
  if (!ctx) throw new Error("useAddress deve estar dentro de AddressProvider")
  return ctx
}
