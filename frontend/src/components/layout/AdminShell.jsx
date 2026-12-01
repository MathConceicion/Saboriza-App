import { useCallback, useState } from "react"
import { Outlet, useLocation } from "react-router-dom"
import { AdminSidebar } from "./AdminSidebar"
import { AdminHeader } from "./AdminHeader"
import { Toast } from "../ui/Toast"

export default function AdminShell() {
  const location = useLocation()
  const [menuMobileAberto, setMenuMobileAberto] = useState(false)
  const [ultimaRota, setUltimaRota] = useState(location.pathname)

  if (ultimaRota !== location.pathname) {
    setUltimaRota(location.pathname)
    setMenuMobileAberto(false)
  }

  const alternarMenu = useCallback(() => setMenuMobileAberto((aberto) => !aberto), [])
  const fecharMenu = useCallback(() => setMenuMobileAberto(false), [])

  return (
    <div className="min-h-screen flex flex-col bg-neutral-100">
      <AdminHeader menuAberto={menuMobileAberto} onToggleMenu={alternarMenu} />
      <div className="flex-1 flex w-full">
        <AdminSidebar mobileOpen={menuMobileAberto} onClose={fecharMenu} />
        <main className="flex-1 min-w-0 overflow-y-auto px-4 py-5 sm:px-6 sm:py-6 lg:px-8 lg:py-8">
          <Outlet />
        </main>
      </div>
      <Toast />
    </div>
  )
}
