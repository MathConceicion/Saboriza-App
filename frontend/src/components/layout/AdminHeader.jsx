import { useEffect, useRef, useState } from "react"
import PropTypes from "prop-types"
import { Link } from "react-router-dom"
import { useAuth } from "../../context/AuthContext"
import { notificacoesService } from "../../services/notificacoes.service.js"
import { Icon } from "../ui/Icon"

export function AdminHeader({ menuAberto, onToggleMenu }) {
  const { user, clearSession } = useAuth()
  const menuUsuarioRef = useRef(null)
  const [naoLidas, setNaoLidas] = useState(0)
  const [menuUsuarioAberto, setMenuUsuarioAberto] = useState(false)

  async function carregarNaoLidas() {
    try {
      const r = await notificacoesService.contarNaoLidas()
      setNaoLidas(r.naoLidas ?? 0)
    } catch {}
  }

  useEffect(() => {
    carregarNaoLidas()
    const timer = setInterval(carregarNaoLidas, 30000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    if (!menuUsuarioAberto) return

    function fecharAoClicarFora(event) {
      if (menuUsuarioRef.current && !menuUsuarioRef.current.contains(event.target)) {
        setMenuUsuarioAberto(false)
      }
    }

    function fecharComEscape(event) {
      if (event.key === "Escape") setMenuUsuarioAberto(false)
    }

    document.addEventListener("mousedown", fecharAoClicarFora)
    document.addEventListener("keydown", fecharComEscape)

    return () => {
      document.removeEventListener("mousedown", fecharAoClicarFora)
      document.removeEventListener("keydown", fecharComEscape)
    }
  }, [menuUsuarioAberto])

  async function handleSair() {
    await clearSession()
    window.location.href = "/"
  }

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-neutral-200">
      <div className="px-3 sm:px-6 lg:px-12 h-16 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={onToggleMenu}
            className="lg:hidden flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-neutral-600 transition-colors hover:bg-neutral-100 hover:text-primary"
            aria-label={menuAberto ? "Fechar menu" : "Abrir menu"}
            aria-expanded={menuAberto}
            aria-controls="admin-sidebar-mobile"
          >
            <Icon name={menuAberto ? "x" : "menu"} className="h-6 w-6" />
          </button>
          <Link to="/admin/dashboard" className="flex min-w-0 items-center gap-2 rounded-xl" aria-label="Ir para o dashboard">
            <div className="h-8 w-8 shrink-0 rounded-xl bg-primary flex items-center justify-center text-white">
              <Icon name="store" className="h-5 w-5" />
            </div>
            <span className="font-display font-bold text-primary text-base sm:text-lg whitespace-nowrap">
              Saboriza<span className="hidden sm:inline"> Admin</span>
            </span>
          </Link>
        </div>

        <div className="flex items-center gap-1 sm:gap-3">
          <Link
            to="/admin/notificacoes"
            onClick={() => setMenuUsuarioAberto(false)}
            className="relative flex h-10 w-10 items-center justify-center rounded-xl text-neutral-600 transition-colors hover:bg-neutral-100 hover:text-primary"
            aria-label={naoLidas > 0 ? `Notificações, ${naoLidas} não lidas` : "Notificações"}
          >
            <Icon name="bell" className="h-5 w-5" />
            {naoLidas > 0 ? (
              <span className="absolute -top-0.5 -right-0.5 bg-danger text-white text-xs font-bold rounded-full h-5 min-w-[1.25rem] px-1 flex items-center justify-center">
                {naoLidas > 99 ? "99+" : naoLidas}
              </span>
            ) : null}
          </Link>

          <div className="relative" ref={menuUsuarioRef}>
            <button
              type="button"
              onClick={() => setMenuUsuarioAberto(!menuUsuarioAberto)}
              className="flex items-center gap-2 rounded-xl p-1.5 text-neutral-600 transition-colors hover:bg-neutral-100 hover:text-primary"
              aria-label="Menu do usuário"
              aria-expanded={menuUsuarioAberto}
              aria-haspopup="menu"
            >
              <div className="h-8 w-8 rounded-full bg-neutral-200 flex items-center justify-center text-neutral-600">
                <Icon name="user" className="h-5 w-5" />
              </div>
              <span className="hidden md:block max-w-[10rem] truncate text-sm font-semibold text-neutral-900">{user?.nome}</span>
            </button>
            {menuUsuarioAberto ? (
              <div className="absolute right-0 top-12 z-50 w-60 max-w-[calc(100vw-1rem)] rounded-xl border border-neutral-200 bg-white py-2 shadow-card" role="menu">
                <div className="px-4 py-2 border-b border-neutral-100">
                  <p className="text-sm font-semibold text-neutral-900 truncate">{user?.nome}</p>
                  <p className="text-xs text-neutral-500 truncate">{user?.email}</p>
                  <span className="mt-1 inline-block text-xs font-bold bg-primary text-white px-2 py-0.5 rounded">SUPER ADMIN</span>
                </div>
                <button
                  type="button"
                  onClick={handleSair}
                  className="w-full flex items-center gap-2 px-4 py-2 text-sm text-danger hover:bg-danger/10 hover:text-danger-dark rounded-lg transition-colors"
                  role="menuitem"
                >
                  <Icon name="logout" className="h-4 w-4" />
                  Sair
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </header>
  )
}

AdminHeader.propTypes = {
  menuAberto: PropTypes.bool.isRequired,
  onToggleMenu: PropTypes.func.isRequired,
}
