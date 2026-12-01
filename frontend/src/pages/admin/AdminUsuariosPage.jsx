import { useEffect, useRef, useState } from "react"
import { useUi } from "../../context/UiContext"
import { useAuth } from "../../context/AuthContext"
import { usuariosAdminService } from "../../services/usuariosAdmin.service"
import { Button } from "../../components/ui/Button"
import { Input } from "../../components/ui/Input"
import { Badge } from "../../components/ui/Badge"
import { Modal } from "../../components/ui/Modal"
import { formatDataHora } from "../../lib/formatters"
import { mensagemPorStatus } from "../../lib/apiErrors"
import { useDebouncedValue } from "../../hooks/useDebouncedValue"

const PAPEL_OPCOES = [
  { valor: "", rotulo: "Todos os papéis" },
  { valor: "1", rotulo: "Cliente" },
  { valor: "2", rotulo: "Vendedor" },
  { valor: "3", rotulo: "Admin" },
]

function papelPermitido(usuario, usuarioAtualId) {
  const papel = String(usuario.papel).toLowerCase()
  return (papel === "cliente" || papel === "admin" || papel === "1" || papel === "3") && usuario.id !== usuarioAtualId
}

function proximoPapel(usuario) {
  const papel = String(usuario.papel).toLowerCase()
  return papel === "admin" || papel === "3" ? 1 : 3
}

function badgeParaPapel(papel) {
  const map = {
    1: { tone: "neutral", rotulo: "Cliente" },
    2: { tone: "info", rotulo: "Vendedor" },
    3: { tone: "danger", rotulo: "Admin" },
  }
  const porNome = {
    cliente: map[1],
    vendedor: map[2],
    admin: map[3],
  }
  return map[Number(papel)] ?? porNome[String(papel).toLowerCase()] ?? { tone: "neutral", rotulo: "—" }
}

export default function AdminUsuariosPage() {
  const { showToast } = useUi()
  const { user } = useAuth()
  const pedidoRef = useRef(0)
  const [usuarios, setUsuarios] = useState([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [carregando, setCarregando] = useState(false)
  const [busca, setBusca] = useState("")
  const [filtros, setFiltros] = useState({ busca: "", papel: "", bloqueado: null, pagina: 1, tamanho: 20 })
  const buscaDebounced = useDebouncedValue(busca)
  const [modalAberta, setModalAberta] = useState(false)
  const [selecionado, setSelecionado] = useState(null)
  const [acaoModal, setAcaoModal] = useState(null)
  const [motivoBloqueio, setMotivoBloqueio] = useState("")
  const [usuarioLojas, setUsuarioLojas] = useState(null)
  const [lojasModalAberta, setLojasModalAberta] = useState(false)
  const [lojasDoUsuario, setLojasDoUsuario] = useState(null)
  const [carregandoLojas, setCarregandoLojas] = useState(false)
  const [papelAlteracao, setPapelAlteracao] = useState(null)
  const [papelModalAberta, setPapelModalAberta] = useState(false)
  const [alterandoPapel, setAlterandoPapel] = useState(false)

  useEffect(() => {
    setFiltros((atual) => (atual.busca === buscaDebounced ? atual : { ...atual, busca: buscaDebounced, pagina: 1 }))
  }, [buscaDebounced])

  async function carregar() {
    const pedido = ++pedidoRef.current
    setCarregando(true)
    try {
      const r = await usuariosAdminService.listar({
        busca: filtros.busca || undefined,
        papel: filtros.papel || undefined,
        bloqueado: filtros.bloqueado,
        pagina: filtros.pagina,
        tamanho: filtros.tamanho,
      })
      if (pedido !== pedidoRef.current) return
      setUsuarios(r.items ?? r ?? [])
      setTotal(r.totalCount ?? r.total ?? 0)
    } catch (e) {
      if (pedido === pedidoRef.current) showToast(mensagemPorStatus(e, "Não foi possível listar usuários."), "danger")
    } finally {
      if (pedido === pedidoRef.current) {
        setCarregando(false)
        setLoading(false)
      }
    }
  }

  useEffect(() => { carregar() }, [filtros.busca, filtros.papel, filtros.bloqueado, filtros.pagina])

  function handleBloquear(usuario) {
    setSelecionado(usuario)
    setAcaoModal("bloquear")
    setMotivoBloqueio("")
    setModalAberta(true)
  }

  function handleDesbloquear(usuario) {
    setSelecionado(usuario)
    setAcaoModal("desbloquear")
    setModalAberta(true)
  }

  async function executarAcao() {
    if (!selecionado) return
    try {
      if (acaoModal === "bloquear") {
        if (!motivoBloqueio.trim()) {
          showToast("Informe o motivo do bloqueio.", "danger")
          return
        }
        await usuariosAdminService.bloquear(selecionado.id, motivoBloqueio.trim())
        showToast("Usuário bloqueado com sucesso.", "success")
      } else if (acaoModal === "desbloquear") {
        await usuariosAdminService.desbloquear(selecionado.id)
        showToast("Usuário desbloqueado com sucesso.", "success")
      }
      setModalAberta(false)
      carregar()
    } catch (e) {
      showToast(mensagemPorStatus(e, "Não foi possível concluir a ação."), "danger")
    }
  }

  function handleAlterarPapel(usuario) {
    setPapelAlteracao(usuario)
    setPapelModalAberta(true)
  }

  async function confirmarAlteracaoPapel() {
    if (!papelAlteracao) return
    setAlterandoPapel(true)
    try {
      await usuariosAdminService.alterarPapel(papelAlteracao.id, proximoPapel(papelAlteracao))
      showToast("Permissão alterada com sucesso.", "success")
      setPapelModalAberta(false)
      setPapelAlteracao(null)
      carregar()
    } catch (e) {
      showToast(mensagemPorStatus(e, "Não foi possível alterar a permissão."), "danger")
    } finally {
      setAlterandoPapel(false)
    }
  }

  async function handleVerLojas(usuario) {
    setUsuarioLojas(usuario)
    setLojasModalAberta(true)
    setLojasDoUsuario(null)
    setCarregandoLojas(true)
    try {
      const r = await usuariosAdminService.listarLojas(usuario.id)
      setLojasDoUsuario(r.items ?? r ?? [])
    } catch (e) {
      setLojasModalAberta(false)
      showToast(mensagemPorStatus(e, "Não foi possível carregar as lojas do usuário."), "danger")
    } finally {
      setCarregandoLojas(false)
    }
  }

  if (loading) return (
    <div className="flex min-h-[320px] items-center justify-center">
      <div className="h-8 w-48 rounded bg-neutral-200 animate-pulse" />
    </div>
  )

  return (
    <div>
      <div className="mb-5 flex flex-col gap-4 sm:mb-6 xl:flex-row xl:items-start xl:justify-between">
        <div>
          <h1 className="font-display text-xl font-bold text-neutral-900 sm:text-2xl">Gerenciamento de Usuários</h1>
          <p className="text-sm text-neutral-600 sm:text-base">Bloqueie, desbloqueie e acompanhe todos os usuários da plataforma.</p>
        </div>
        <div className="grid w-full grid-cols-1 gap-3 sm:flex xl:w-auto">
          <div className="sm:flex-1 xl:w-56 xl:flex-none">
            <Input
              placeholder="Buscar por nome ou e-mail"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
          </div>
          <select
            value={filtros.papel}
            onChange={(e) => setFiltros({ ...filtros, papel: e.target.value, pagina: 1 })}
            className="h-11 w-full rounded-xl border border-neutral-200 bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary sm:w-40"
            aria-label="Filtrar por papel"
          >
            {PAPEL_OPCOES.map((o) => (
              <option key={o.valor} value={o.valor}>{o.rotulo}</option>
            ))}
          </select>
          <select
            value={filtros.bloqueado === null ? "" : filtros.bloqueado ? "1" : "0"}
            onChange={(e) => setFiltros({ ...filtros, bloqueado: e.target.value === "" ? null : e.target.value === "1", pagina: 1 })}
            className="h-11 w-full rounded-xl border border-neutral-200 bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary sm:w-40"
            aria-label="Filtrar por status"
          >
            <option value="">Todos os status</option>
            <option value="1">Bloqueados</option>
            <option value="0">Ativos</option>
          </select>
        </div>
      </div>

      {usuarios.length === 0 ? (
        <div aria-busy={carregando} className={`rounded-xl border border-neutral-200 bg-white p-8 text-center text-neutral-500 ${carregando ? "opacity-60" : ""}`}>
          Nenhum usuário encontrado.
        </div>
      ) : (
        <>
          <div aria-busy={carregando} className={`space-y-3 transition-opacity xl:hidden ${carregando ? "opacity-60" : ""}`}>
            {usuarios.map((u) => {
              const papel = badgeParaPapel(u.papel)
              return (
                <article key={u.id} className="rounded-xl border border-neutral-200 bg-white p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="font-semibold text-neutral-900">{u.nomeCompleto}</h2>
                      {u.cpf ? <p className="mt-1 text-xs text-neutral-500">CPF: {u.cpf}</p> : null}
                    </div>
                    <Badge tone={papel.tone}>{papel.rotulo}</Badge>
                  </div>
                  <dl className="mt-3 space-y-2 text-sm">
                    <div className="flex justify-between gap-3">
                      <dt className="shrink-0 text-neutral-500">E-mail</dt>
                      <dd className="break-all text-right">{u.email}</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="shrink-0 text-neutral-500">Status</dt>
                      <dd>{u.isBloqueado ? <Badge tone="danger">Bloqueado</Badge> : <Badge tone="success">Ativo</Badge>}</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="shrink-0 text-neutral-500">Cadastro</dt>
                      <dd className="text-right text-neutral-600">{formatDataHora(u.criadoEmUtc)}</dd>
                    </div>
                  </dl>
                  <div className="mt-4 grid grid-cols-1 gap-2">
                    <Button size="sm" variant="secondary" onClick={() => handleVerLojas(u)}>Lojas ({u.totalLojas})</Button>
                    {papelPermitido(u, user?.id) ? (
                      <Button size="sm" variant="primary" onClick={() => handleAlterarPapel(u)}>
                        {proximoPapel(u) === 3 ? "Promover a Admin" : "Rebaixar a Cliente"}
                      </Button>
                    ) : null}
                    {u.isBloqueado ? (
                      <Button size="sm" variant="success" onClick={() => handleDesbloquear(u)}>Desbloquear</Button>
                    ) : (
                      <Button size="sm" variant="danger" onClick={() => handleBloquear(u)}>Bloquear</Button>
                    )}
                  </div>
                </article>
              )
            })}
          </div>

          <div aria-busy={carregando} className={`hidden overflow-x-auto rounded-xl border border-neutral-200 bg-white transition-opacity xl:block ${carregando ? "opacity-60" : ""}`}>
            <table className="w-full min-w-[800px] text-sm">
              <thead>
                <tr className="border-b border-neutral-200 text-left text-neutral-600">
                  <th className="p-3">Usuário</th>
                  <th className="p-3">E-mail</th>
                  <th className="p-3">Papel</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Cadastro</th>
                  <th className="p-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody>
                {usuarios.map((u) => {
                  const papel = badgeParaPapel(u.papel)
                  return (
                    <tr key={u.id} className="border-b border-neutral-100 transition-colors last:border-0 hover:bg-neutral-50">
                      <td className="p-3">
                        <div className="font-semibold">{u.nomeCompleto}</div>
                        {u.cpf && <div className="text-xs text-neutral-500">CPF: {u.cpf}</div>}
                      </td>
                      <td className="p-3">{u.email}</td>
                      <td className="p-3"><Badge tone={papel.tone}>{papel.rotulo}</Badge></td>
                      <td className="p-3">
                        {u.isBloqueado ? <Badge tone="danger">Bloqueado</Badge> : <Badge tone="success">Ativo</Badge>}
                      </td>
                      <td className="whitespace-nowrap p-3 text-neutral-600">{formatDataHora(u.criadoEmUtc)}</td>
                      <td className="p-3">
                        <div className="flex flex-wrap justify-end gap-2">
                          <Button size="sm" variant="secondary" onClick={() => handleVerLojas(u)}>Lojas ({u.totalLojas})</Button>
                          {papelPermitido(u, user?.id) ? (
                            <Button size="sm" variant="primary" onClick={() => handleAlterarPapel(u)}>
                              {proximoPapel(u) === 3 ? "Promover a Admin" : "Rebaixar a Cliente"}
                            </Button>
                          ) : null}
                          {u.isBloqueado ? (
                            <Button size="sm" variant="success" onClick={() => handleDesbloquear(u)}>Desbloquear</Button>
                          ) : (
                            <Button size="sm" variant="danger" onClick={() => handleBloquear(u)}>Bloquear</Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {usuarios.length > 0 && (
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-neutral-600">Exibindo {usuarios.length} de {total} usuários</p>
          <div className="grid grid-cols-2 gap-2 sm:flex">
            <Button size="sm" disabled={filtros.pagina === 1 || carregando} onClick={() => setFiltros({ ...filtros, pagina: filtros.pagina - 1 })}>
              Anterior
            </Button>
            <Button size="sm" disabled={usuarios.length < filtros.tamanho || carregando} onClick={() => setFiltros({ ...filtros, pagina: filtros.pagina + 1 })}>
              Próxima
            </Button>
          </div>
        </div>
      )}

      <Modal open={modalAberta} onClose={() => setModalAberta(false)} title={acaoModal === "bloquear" ? "Bloquear Usuário" : "Desbloquear Usuário"}>
        {acaoModal === "bloquear" && (
          <>
            <p className="mb-4">Tem certeza que deseja bloquear o usuário <strong>{selecionado?.nomeCompleto}</strong>?</p>
            <Input label="Motivo do bloqueio" value={motivoBloqueio} onChange={(e) => setMotivoBloqueio(e.target.value)} required />
            <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button variant="ghost" onClick={() => setModalAberta(false)}>Cancelar</Button>
              <Button variant="danger" disabled={!motivoBloqueio.trim()} onClick={executarAcao}>Confirmar Bloqueio</Button>
            </div>
          </>
        )}
        {acaoModal === "desbloquear" && (
          <>
            <p className="mb-4">Tem certeza que deseja desbloquear o usuário <strong>{selecionado?.nomeCompleto}</strong>?</p>
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button variant="ghost" onClick={() => setModalAberta(false)}>Cancelar</Button>
              <Button variant="success" onClick={executarAcao}>Confirmar Desbloqueio</Button>
            </div>
          </>
        )}
      </Modal>

      <Modal open={lojasModalAberta} onClose={() => setLojasModalAberta(false)} title={`Lojas de ${usuarioLojas?.nomeCompleto ?? ""}`}>
        {carregandoLojas ? (
          <div className="flex min-h-[160px] items-center justify-center">
            <div className="h-8 w-40 rounded bg-neutral-200 animate-pulse" />
          </div>
        ) : lojasDoUsuario && lojasDoUsuario.length > 0 ? (
          <div className="space-y-2">
            {lojasDoUsuario.map((loja) => (
              <div key={loja.id} className="rounded-xl border border-neutral-200 p-3 text-sm">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-neutral-900">{loja.nome}</p>
                    <p className="mt-1 break-words text-xs text-neutral-500">{loja.enderecoComercial} — {loja.categoria}</p>
                  </div>
                  <div className="flex shrink-0 flex-wrap justify-end gap-1">
                    <Badge tone={loja.ativo ? "success" : "danger"}>{loja.ativo ? "Ativa" : "Suspensa"}</Badge>
                    <Badge tone={loja.aprovado ? "info" : "warning"}>{loja.aprovado ? "Aprovada" : "Não aprovada"}</Badge>
                  </div>
                </div>
                <div className="mt-2 flex flex-wrap justify-between gap-2 text-xs text-neutral-500">
                  <span>CEP: {loja.cep}</span>
                  <span>{loja.totalProdutos} produto(s)</span>
                  <span>Criada em {formatDataHora(loja.criadoEmUtc)}</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-neutral-500">Este usuário não possui lojas cadastradas.</p>
        )}
      </Modal>

      <Modal
        open={papelModalAberta}
        onClose={() => { if (!alterandoPapel) setPapelModalAberta(false) }}
        title="Alterar permissão"
      >
        <p className="mb-4">
          Confirmar a alteração da permissão de <strong>{papelAlteracao?.nomeCompleto}</strong> para {" "}
          <strong>{papelAlteracao && proximoPapel(papelAlteracao) === 3 ? "Admin" : "Cliente"}</strong>?
        </p>
        <p className="mb-4 text-sm text-neutral-600">O usuário receberá uma notificação e precisará atualizar a sessão.</p>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={() => setPapelModalAberta(false)} disabled={alterandoPapel}>Cancelar</Button>
          <Button loading={alterandoPapel} onClick={confirmarAlteracaoPapel}>Confirmar</Button>
        </div>
      </Modal>
    </div>
  )
}
