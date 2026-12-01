import { Link, useLocation } from "react-router-dom"
import { useCart } from "../../context/CartContext"
import { Icon } from "../ui/Icon"

const abas = [
  { to: "/buscar", titulo: "Início", icone: "store", rotas: ["/", "/buscar"] },
  { to: "/meus-pedidos", titulo: "Pedidos", icone: "clipboard" },
  { to: "/checkout", titulo: "Sacola", icone: "cart" },
  { to: "/conta", titulo: "Perfil", icone: "user" },
]

export function BottomTabs() {
  const { pathname } = useLocation()
  const { itens } = useCart()
  const qtdCarrinho = itens.reduce((acc, item) => acc + item.quantidade, 0)

  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 flex items-stretch border-t border-neutral-200 bg-white/95 pb-[calc(env(safe-area-inset-bottom)+0.25rem)] pt-1.5 shadow-[0_-2px_12px_rgba(0,0,0,0.06)] backdrop-blur lg:hidden" aria-label="Navegação principal">
      {abas.map((aba) => {
        const ativo = (aba.rotas ?? [aba.to]).includes(pathname)
        return (
          <Link key={aba.to} to={aba.to} aria-current={ativo ? "page" : undefined} className="min-w-0 flex-1">
            <span className={["relative flex min-h-14 flex-col items-center justify-center gap-1 px-0.5 text-[10px] font-semibold leading-tight sm:text-[11px]", ativo ? "text-primary" : "text-neutral-500"].join(" ")}>
              <span className={["flex h-8 w-10 items-center justify-center rounded-xl transition-colors", ativo ? "bg-primary text-white shadow-sm" : "text-neutral-500"].join(" ")}>
                <Icon name={aba.icone} className="h-5 w-5" />
              </span>
              <span className="w-full truncate text-center">{aba.titulo}</span>
              {aba.to === "/checkout" && qtdCarrinho > 0 ? (
                <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white ring-2 ring-white">{String(qtdCarrinho)}</span>
              ) : null}
            </span>
          </Link>
        )
      })}
    </nav>
  )
}
