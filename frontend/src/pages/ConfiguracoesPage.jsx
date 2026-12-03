import { useEffect, useState } from "react"
import { vendedorService } from "../services/vendedor.service"
import { usuariosService } from "../services/usuarios.service"
import { useUi } from "../context/UiContext"
import { Button } from "../components/ui/Button"
import { Input } from "../components/ui/Input"
import { ImagemUpload } from "../components/product/ImagemUpload"
import { Skeleton } from "../components/ui/Skeleton"
import { HorariosSemanaisEditor } from "../components/store/HorariosSemanaisEditor"
import { parseValidationErrors, getFieldError, validarNome } from "../lib/validators"
import { mensagemPorStatus } from "../lib/apiErrors"
import { deHorariosSemanais, horariosDeLegacy, serializarHorarios, validarHorariosSemanais } from "../lib/horarios"

export default function ConfiguracoesPage() {
  const { showToast } = useUi()
  const [loja, setLoja] = useState(null)
  const [loading, setLoading] = useState(true)
  const [erro, setErro] = useState(null)
  const [errors, setErrors] = useState(null)
  const [errosHorarios, setErrosHorarios] = useState({})
  const [dias, setDias] = useState([])
  const [salvando, setSalvando] = useState(false)
  const [fotoArquivo, setFotoArquivo] = useState(null)
  const [fotoKey, setFotoKey] = useState(0)

  function carregar() {
    setLoading(true)
    setErro(null)
    vendedorService
      .obterLoja()
      .then((r) => {
        setLoja(r)
        const semanais = Array.isArray(r.horariosSemanais) && r.horariosSemanais.length > 0
          ? deHorariosSemanais(r.horariosSemanais)
          : horariosDeLegacy(r.horarioAbertura, r.horarioFechamento)
        setDias(semanais)
        setErrosHorarios({})
      })
      .catch((e) => {
        setLoja(null)
        setErro(mensagemPorStatus(e, "Não foi possível carregar os dados da loja."))
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    carregar()
  }, [])

  async function handleSubmit(event) {
    event.preventDefault()
    setErrors(null)
    setErrosHorarios({})
    const form = new FormData(event.currentTarget)
    const payload = {
      nome: String(form.get("nome") ?? "").trim(),
      descricao: String(form.get("descricao") ?? "").trim() || null,
      fotoUrl: loja?.fotoUrl ?? null,
    }
    if (!validarNome(payload.nome)) {
      setErrors({ Nome: ["Nome da loja precisa de 3 a 150 caracteres."] })
      return
    }
    const validacaoHorarios = validarHorariosSemanais(dias)
    if (Object.keys(validacaoHorarios).length > 0) {
      setErrosHorarios(validacaoHorarios)
      return
    }
    setSalvando(true)
    try {
      if (fotoArquivo) {
        const up = await usuariosService.enviarImagem(fotoArquivo)
        payload.fotoUrl = up.imagemUrl
      }
      await vendedorService.atualizarLoja(payload)
      await vendedorService.definirHorarios(loja.lojaId, serializarHorarios(dias))
      setFotoArquivo(null)
      setFotoKey((k) => k + 1)
      showToast("Loja e horários atualizados", "success")
      carregar()
    } catch (err) {
      const ve = parseValidationErrors(err)
      if (ve) {
        setErrors(ve)
        const erroHorario = getFieldError(ve, "HorariosJson")
        if (erroHorario) setErrosHorarios({ _global: erroHorario })
        return
      }
      showToast(mensagemPorStatus(err, "Não foi possível salvar."), "danger")
    } finally {
      setSalvando(false)
    }
  }

  if (loading) return <Skeleton lines={5} />
  if (erro || !loja) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-danger bg-danger/10 p-3 text-sm">
        <span className="min-w-0 flex-1">{erro ?? "Loja não encontrada."}</span>
        <Button size="sm" variant="ghost" onClick={carregar}>Tentar novamente</Button>
      </div>
    )
  }

  return (
    <div className="max-w-xl">
      <h2 className="text-xl font-semibold mb-2">Configurações da loja</h2>
      <p className="text-sm text-neutral-600 mb-4">{loja.categoriaNome} • {loja.enderecoComercial} — {loja.cep}</p>
      <form onSubmit={handleSubmit} className="space-y-4 rounded-xl border border-neutral-200 bg-white p-4 sm:p-6">
        <Input name="nome" label="Nome da loja" required defaultValue={loja.nome} error={getFieldError(errors, "Nome")} />
        <Input name="descricao" label="Descrição" defaultValue={loja.descricao ?? ""} error={getFieldError(errors, "Descricao")} />
        <HorariosSemanaisEditor dias={dias} onChange={setDias} erros={errosHorarios} />
        <ImagemUpload key={`${loja.lojaId}-${fotoKey}`} rotulo="Foto da loja" imagemAtual={loja.fotoUrl} onArquivo={setFotoArquivo} error={getFieldError(errors, "FotoUrl")} />
        <Button type="submit" loading={salvando} fullWidth>Salvar alterações</Button>
      </form>
    </div>
  )
}
