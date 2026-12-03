import { useEffect } from "react"
import PropTypes from "prop-types"
import { Link, NavLink, useLocation } from "react-router-dom"
import { useAuth } from "../../context/AuthContext"
import { Icon } from "../ui/Icon"

const menuItens = [
  {
    grupo: "Visão Geral",
    itens: [
      { id: "dashboard", titulo: "Dashboard", icone: "chart", rota: "/admin/dashboard" },
    ],
  },
  {
    grupo: "Solicitações",
    itens: [
      { id: "solicitacoes-lojas", titulo: "Solicitações de Lojas", icone: "store", rota: "/admin/solicitacoes-lojas" },
      { id: "solicitacoes", titulo: "Solicitações", icone: "clipboard", rota: "/admin/solicitacoes" },
    ],
  },
  {
    grupo: "Usuários",
    itens: [
      { id: "usuarios", titulo: "Usuários", icone: "users", rota: "/admin/usuarios" },
    ],
  },
  {
    grupo: "Lojas",
    itens: [
      { id: "lojas", titulo: "Lojas", icone: "store", rota: "/admin/lojas" },
    ],
  },
  {
    grupo: "Produtos",
    itens: [
      { id: "produtos", titulo: "Produtos", icone: "clipboard", rota: "/admin/produtos" },
    ],
  },
  {
    grupo: "Logística",
    itens: [
      { id: "entregas", titulo: "Entregas", icone: "cart", rota: "/admin/entregas" },
    ],
  },
  {
    grupo: "Financeiro",
    itens: [
      { id: "relatorios", titulo: "Relatórios", icone: "chart", rota: "/admin/relatorios" },
      { id: "financeiro", titulo: "Financeiro", icone: "creditCard", rota: "/admin/financeiro" },
    ],
  },
  {
    grupo: "Notificações",
    itens: [
      { id: "notificacoes", titulo: "Notificações", icone: "bell", rota: "/admin/notificacoes" },
    ],
  },
  {
    grupo: "Sistema",
    itens: [
      { id: "auditoria", titulo: "Auditoria e Logs", icone: "eye", rota: "/admin/auditoria" },
      { id: "configuracoes", titulo: "Configurações", icone: "settings", rota: "/admin/configuracoes" },
    ],
  },
]

function SidebarContent({ onNavigate }) {
  const { user, clearSession } = useAuth()
  const location = useLocation()

  async function handleSair() {
    await clearSession()
    window.location.href = "/"
  }

  return (
    <>
      <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-neutral-100">
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-8 w-8 shrink-0 rounded-xl bg-primary flex items-center justify-center text-white">
            <Icon name="store" className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="font-display font-bold text-primary leading-tight">Saboriza Admin</p>
            <p className="text-xs text-neutral-500 leading-tight">Painel do Super Administrador</p>
          </div>
        </div>
        {onNavigate ? (
          <button
            type="button"
            onClick={onNavigate}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-neutral-500 hover:bg-neutral-100 hover:text-primary"
            aria-label="Fechar menu"
          >
            <Icon name="x" className="h-5 w-5" />
          </button>
        ) : null}
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Menu do super admin">
        <div className="flex flex-col gap-4">
          {menuItens.map((grupo) => (
            <div key={grupo.grupo}>
              <p className="px-3 mb-1 text-xs font-bold uppercase tracking-wider text-neutral-400">{grupo.grupo}</p>
              <div className="flex flex-col gap-0.5">
                {grupo.itens.map((item) => {
                  const ativo = location.pathname === item.rota
                  return (
                    <NavLink
                      key={item.id}
                      to={item.rota}
                      onClick={onNavigate}
                      className={[
                        "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors",
                        ativo
                          ? "bg-primary/10 text-primary border-l-4 border-primary"
                          : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900",
                      ].join(" ")}
                    >
                      <Icon name={item.icone} className="h-5 w-5 shrink-0" />
                      {item.titulo}
                    </NavLink>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      </nav>

      <div className="border-t border-neutral-200 px-3 py-4">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 shrink-0 rounded-full bg-neutral-200 flex items-center justify-center text-neutral-600">
            <Icon name="user" className="h-5 w-5" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold truncate">{user?.nome || user?.email}</p>
            <p className="text-xs text-neutral-500 truncate">{user?.email}</p>
            <span className="inline-block text-xs font-bold bg-primary text-white px-2 py-0.5 rounded mt-0.5">SUPER ADMIN</span>
          </div>
        </div>
        <Link
          to="/buscar"
          onClick={onNavigate}
          className="mt-3 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-neutral-600 transition-colors hover:bg-neutral-100 hover:text-neutral-900"
        >
          <Icon name="store" className="h-4 w-4" />
          Ver site
        </Link>
        <button
          type="button"
          onClick={handleSair}
          className="mt-1 w-full flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-danger hover:bg-danger/10 transition-colors"
        >
          <Icon name="logout" className="h-4 w-4" />
          Sair
        </button>
      </div>
    </>
  )
}

SidebarContent.propTypes = {
  onNavigate: PropTypes.func,
}

export function AdminSidebar({ mobileOpen, onClose }) {
  useEffect(() => {
    if (!mobileOpen) return

    function fecharComEscape(event) {
      if (event.key === "Escape") onClose()
    }

    function fecharEmTelasGrandes() {
      if (window.matchMedia("(min-width: 1024px)").matches) onClose()
    }

    document.addEventListener("keydown", fecharComEscape)
    window.addEventListener("resize", fecharEmTelasGrandes)
    document.body.style.overflow = "hidden"

    return () => {
      document.removeEventListener("keydown", fecharComEscape)
      window.removeEventListener("resize", fecharEmTelasGrandes)
      document.body.style.overflow = ""
    }
  }, [mobileOpen, onClose])

  return (
    <>
      <aside className="hidden lg:flex sticky top-16 h-[calc(100dvh-4rem)] w-64 shrink-0 flex-col bg-white border-r border-neutral-200">
        <SidebarContent />
      </aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-[70] lg:hidden">
          <button
            type="button"
            onClick={onClose}
            className="absolute inset-0 bg-neutral-900/50 backdrop-blur-sm"
            aria-label="Fechar menu"
          />
          <aside
            id="admin-sidebar-mobile"
            aria-label="Menu de navegação"
            className="relative flex h-full w-[85%] max-w-xs flex-col bg-white pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)] shadow-xl"
          >
            <SidebarContent onNavigate={onClose} />
          </aside>
        </div>
      ) : null}
    </>
  )
}

AdminSidebar.propTypes = {
  mobileOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
}
