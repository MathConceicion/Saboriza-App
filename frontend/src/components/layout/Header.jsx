import { useEffect, useState } from "react"
import PropTypes from "prop-types"
import { Link, useLocation, useNavigate } from "react-router-dom"
import { useAuth } from "../../context/AuthContext"
import { useCart } from "../../context/CartContext"
import { notificacoesService } from "../../services/notificacoes.service"
import { HybridButton } from "./HybridButton"
import { StoreSearch } from "./StoreSearch"
import { Icon } from "../ui/Icon"

const rotasHome = ["/", "/buscar"]

const titulos = {
  "/meus-pedidos": "Meus pedidos",
  "/conta": "Minha conta",
  "/solicitacoes": "Solicitações",
  "/notificacoes": "Notificações",
  "/vender": "Quero vender",
  "/vender/solicitar": "Quero vender",
}

function tituloDaPagina(pathname) {
  if (pathname.startsWith("/categoria/")) return pathname.split("/")[2]?.replace(/-/g, " ") ?? "Categoria"
  if (pathname.startsWith("/loja/")) return "Cardápio"
  return titulos[pathname] ?? "Saboriza"
}

function HeaderHome({ user, naoLidas, qtdCarrinho, onSair }) {
  return (
    <>
      <div className="flex h-12 items-center justify-between gap-3 px-4 sm:px-6 lg:px-12">
        <Link to="/buscar" aria-label="Saboriza - marketplace" className="flex min-w-0 shrink-0 items-center gap-2">
          <img src="/favicon.ico" alt="Logo Saboriza" className="h-8 w-8 rounded-full object-cover" />
          <span className="hidden truncate font-display font-bold text-primary sm:inline">Saboriza</span>
        </Link>
        <nav className="flex shrink-0 items-center gap-2" aria-label="Ações da conta">
          <HybridButton />
          {user ? (
            <>
              <Link
                to="/notificacoes"
                aria-label={naoLidas > 0 ? `Notificações, ${naoLidas} não lidas` : "Notificações"}
                className="relative hidden rounded-full border border-neutral-200 p-2 text-neutral-600 hover:text-primary sm:block"
              >
                <Icon name="bell" className="h-5 w-5" />
                {naoLidas > 0 ? (
                  <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1 text-xs text-white">{naoLidas > 99 ? "99+" : naoLidas}</span>
                ) : null}
              </Link>
              <Link to="/checkout" aria-label={`Abrir carrinho com ${qtdCarrinho} itens`} className="relative rounded-full border border-neutral-200 p-2 text-neutral-600 hover:text-primary">
                <Icon name="cart" className="h-5 w-5" />
                {qtdCarrinho > 0 ? <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-xs text-white">{qtdCarrinho}</span> : null}
              </Link>
              <Link to="/conta" aria-label="Minha conta" className="rounded-full border border-neutral-200 p-2 text-neutral-600 hover:text-primary">
                <Icon name="user" className="h-5 w-5" />
              </Link>
              <button type="button" onClick={onSair} aria-label="Sair" className="rounded-full border border-neutral-200 p-2 text-danger hover:opacity-70">
                <Icon name="logout" className="h-5 w-5" />
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="text-sm font-semibold text-primary">Entrar</Link>
              <Link to="/registro" className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark">Cadastrar</Link>
            </>
          )}
        </nav>
      </div>
      <div className="px-4 pb-3 sm:px-6 lg:px-12">
        <StoreSearch />
      </div>
    </>
  )
}

HeaderHome.propTypes = {
  user: PropTypes.object,
  naoLidas: PropTypes.number.isRequired,
  qtdCarrinho: PropTypes.number.isRequired,
  onSair: PropTypes.func.isRequired,
}

function HeaderSubpagina({ titulo, onVoltar }) {
  return (
    <div className="flex h-12 items-center justify-between gap-3 px-4 sm:px-6 lg:px-12">
      <button type="button" onClick={onVoltar} aria-label="Voltar" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-neutral-600 hover:bg-neutral-100 hover:text-primary">
        <Icon name="arrowLeft" className="h-5 w-5" />
      </button>
      <span className="flex-1 truncate text-center font-display text-xs font-bold uppercase tracking-widest text-neutral-900">{titulo}</span>
      <span className="w-8 shrink-0" />
    </div>
  )
}

HeaderSubpagina.propTypes = {
  titulo: PropTypes.string.isRequired,
  onVoltar: PropTypes.func.isRequired,
}

export function Header() {
  const { user, clearSession } = useAuth()
  const { itens } = useCart()
  const navigate = useNavigate()
  const location = useLocation()
  const [naoLidas, setNaoLidas] = useState(0)
  const qtdCarrinho = itens.reduce((acc, i) => acc + i.quantidade, 0)

  useEffect(() => {
    if (!user) return undefined
    let ativo = true
    async function carregar() {
      try {
        const r = await notificacoesService.contarMinhasNaoLidas()
        if (ativo) setNaoLidas(r.naoLidas ?? 0)
      } catch {
        if (ativo) setNaoLidas(0)
      }
    }
    carregar()
    const timer = setInterval(carregar, 30000)
    return () => { ativo = false; clearInterval(timer) }
  }, [user])

  function handleVoltar() {
    if (window.history.length > 1) navigate(-1)
    else navigate("/buscar")
  }

  async function handleSair() {
    await clearSession()
    navigate("/buscar")
  }

  if (rotasHome.includes(location.pathname)) {
    return (
      <header className="sticky top-0 z-40 border-b border-neutral-200 bg-white">
        <HeaderHome user={user} naoLidas={naoLidas} qtdCarrinho={qtdCarrinho} onSair={handleSair} />
      </header>
    )
  }

  return (
    <header className="sticky top-0 z-40 border-b border-neutral-200 bg-white">
      <HeaderSubpagina titulo={tituloDaPagina(location.pathname)} onVoltar={handleVoltar} />
    </header>
  )
}
