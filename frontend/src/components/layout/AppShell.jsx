import { Suspense } from "react"
import { Outlet, useLocation } from "react-router-dom"
import { Header } from "./Header"
import { Footer } from "./Footer"
import { Toast } from "../ui/Toast"

export default function AppShell() {
  const location = useLocation()
  const comRodape = location.pathname === "/" || location.pathname === "/buscar"
  const semHeader = location.pathname === "/checkout"
  return (
    <div className="min-h-screen flex flex-col">
      {semHeader ? null : <Header />}
      <main className="flex-1">
        <Suspense fallback={null}>
          <Outlet />
        </Suspense>
      </main>
      {comRodape ? <Footer /> : null}
      <Toast />
    </div>
  )
}
