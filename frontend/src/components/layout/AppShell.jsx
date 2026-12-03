import { Suspense } from "react"
import { Outlet, useLocation } from "react-router-dom"
import { Header } from "./Header"
import { Footer } from "./Footer"
import { BottomTabs } from "./BottomTabs"
import { Toast } from "../ui/Toast"

export default function AppShell() {
  const location = useLocation()
  const caminho = location.pathname
  const comRodape = ["/", "/buscar", "/vender"].includes(caminho)
  const semHeader = caminho === "/checkout" || caminho.startsWith("/vendedor") || ["/login", "/registro"].includes(caminho)
  const semTabs = ["/login", "/registro"].includes(caminho) || caminho.startsWith("/vendedor") || caminho.startsWith("/admin")
  const comTabs = !semTabs
  const comEspacoParaTabs = comTabs && caminho !== "/checkout"

  return (
    <div className="min-h-screen flex flex-col">
      {semHeader ? null : <Header />}
      <main className={["flex-1", comEspacoParaTabs ? "pb-[calc(env(safe-area-inset-bottom)+5rem)] lg:pb-0" : ""].join(" ")}>
        <Suspense fallback={null}>
          <Outlet />
        </Suspense>
      </main>
      {comRodape ? <Footer /> : null}
      {comTabs ? <BottomTabs /> : null}
      <Toast />
    </div>
  )
}
