import { lazy } from "react"
import { createBrowserRouter, Navigate } from "react-router-dom"
import HomePage from "../pages/HomePage"
import BuscarPage from "../pages/BuscarPage"
import CategoriaPage from "../pages/CategoriaPage"
import LojaPage from "../pages/LojaPage"
import CheckoutPage from "../pages/CheckoutPage"
import MeusPedidosPage from "../pages/MeusPedidosPage"
import ContaPage from "../pages/ContaPage"
import SolicitarUpgradePage from "../pages/SolicitarUpgradePage"
import LoginPage from "../pages/LoginPage"
import RegistroPage from "../pages/RegistroPage"
import VendedorDashboardPage from "../pages/VendedorDashboardPage"
import AgendaPage from "../pages/AgendaPage"
import PedidosVendedorPage from "../pages/PedidosVendedorPage"
import ProdutosPage from "../pages/ProdutosPage"
import ConfiguracoesPage from "../pages/ConfiguracoesPage"
import SolicitacoesPage from "../pages/SolicitacoesPage"
import NotificacoesPage from "../pages/NotificacoesPage"
import AcompanharPedidoPage from "../pages/AcompanharPedidoPage"
import { VendedorShell } from "../components/layout/VendedorShell"
const AdminDashboardPage = lazy(() => import("../pages/admin/AdminDashboardPage"))
const AdminSolicitacoesLojasPage = lazy(() => import("../pages/admin/AdminSolicitacoesLojasPage"))
const AdminSolicitacoesPage = lazy(() => import("../pages/admin/AdminSolicitacoesPage"))
const AdminUsuariosPage = lazy(() => import("../pages/admin/AdminUsuariosPage"))
const AdminLojasPage = lazy(() => import("../pages/admin/AdminLojasPage"))
const AdminProdutosPage = lazy(() => import("../pages/admin/AdminProdutosPage"))
const AdminNotificacoesPage = lazy(() => import("../pages/admin/AdminNotificacoesPage"))
const AdminAuditoriaPage = lazy(() => import("../pages/admin/AdminAuditoriaPage"))
const AdminConfiguracoesPage = lazy(() => import("../pages/admin/AdminConfiguracoesPage"))
const AdminRelatoriosPage = lazy(() => import("../pages/admin/AdminRelatoriosPage"))
const AdminFinanceiroPage = lazy(() => import("../pages/admin/AdminFinanceiroPage"))
const AdminEntregasPage = lazy(() => import("../pages/admin/AdminEntregasPage"))
import AdminShell from "../components/layout/AdminShell"
import ProtectedRoute from "./ProtectedRoute"
import AppShell from "../components/layout/AppShell"

export const router = createBrowserRouter([
  {
    element: <AppShell />,
    children: [
      { path: "/", element: <BuscarPage /> },
      { path: "/buscar", element: <BuscarPage /> },
      { path: "/categoria/:slug", element: <CategoriaPage /> },
      { path: "/loja/:lojaId", element: <LojaPage /> },
      {
        path: "/checkout",
        element: <ProtectedRoute allowedRoles={["Cliente", "Vendedor", "Admin"]} />,
        children: [{ path: "", element: <CheckoutPage /> }],
      },
      {
        path: "/meus-pedidos",
        element: <ProtectedRoute allowedRoles={["Cliente", "Vendedor", "Admin"]} />,
        children: [{ path: "", element: <MeusPedidosPage /> }],
      },
      {
        path: "/pedido/:id",
        element: <ProtectedRoute allowedRoles={["Cliente", "Vendedor", "Admin"]} />,
        children: [{ path: "", element: <AcompanharPedidoPage /> }],
      },
      {
        path: "/solicitacoes",
        element: <ProtectedRoute allowedRoles={["Cliente", "Vendedor", "Admin"]} />,
        children: [{ path: "", element: <SolicitacoesPage /> }],
      },
      {
        path: "/notificacoes",
        element: <ProtectedRoute allowedRoles={["Cliente", "Vendedor", "Admin"]} />,
        children: [{ path: "", element: <NotificacoesPage /> }],
      },
      {
        path: "/conta",
        element: <ProtectedRoute allowedRoles={["Cliente", "Vendedor", "Admin"]} />,
        children: [{ path: "", element: <ContaPage /> }],
      },
      { path: "/vender", element: <HomePage /> },
      {
        path: "/vender/solicitar",
        element: <ProtectedRoute allowedRoles={["Cliente", "Vendedor", "Admin"]} />,
        children: [{ path: "", element: <SolicitarUpgradePage /> }],
      },
      { path: "/login", element: <LoginPage /> },
      { path: "/registro", element: <RegistroPage /> },
      {
        path: "/vendedor",
        element: <ProtectedRoute allowedRoles={["Vendedor", "Admin"]} />,
        children: [
          { index: true, element: <Navigate to="dashboard" replace /> },
          {
            element: <VendedorShell />,
            children: [
              { path: "dashboard", element: <VendedorDashboardPage /> },
              { path: "agenda", element: <AgendaPage /> },
              { path: "produtos", element: <ProdutosPage /> },
              { path: "pedidos", element: <PedidosVendedorPage /> },
              { path: "aprovar", element: <Navigate to="../pedidos" replace /> },
              { path: "configuracoes", element: <ConfiguracoesPage /> },
            ],
          },
        ],
      },
    ],
  },
  {
    path: "/admin",
    element: <ProtectedRoute allowedRoles={["Admin"]} />,
    children: [
      {
        element: <AdminShell />,
        children: [
          { index: true, element: <AdminDashboardPage /> },
          { path: "dashboard", element: <AdminDashboardPage /> },
          { path: "solicitacoes-lojas", element: <AdminSolicitacoesLojasPage /> },
          { path: "solicitacoes", element: <AdminSolicitacoesPage /> },
          { path: "usuarios", element: <AdminUsuariosPage /> },
          { path: "lojas", element: <AdminLojasPage /> },
          { path: "produtos", element: <AdminProdutosPage /> },
          { path: "relatorios", element: <AdminRelatoriosPage /> },
          { path: "financeiro", element: <AdminFinanceiroPage /> },
          { path: "entregas", element: <AdminEntregasPage /> },
          { path: "notificacoes", element: <AdminNotificacoesPage /> },
          { path: "auditoria", element: <AdminAuditoriaPage /> },
          { path: "configuracoes", element: <AdminConfiguracoesPage /> },
        ],
      },
    ],
  },
])
