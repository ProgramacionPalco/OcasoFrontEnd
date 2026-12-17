import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Login from "./pages/auth/Login";
import Dashboard from "./pages/dashboard/Dashboard";
import Clientes from "./pages/clientes/Clientes";
import Prospectos from "./pages/prospectos/Prospectos";
import DetalleCliente from "./pages/clientes/DetalleCliente";
import Catalogos from "./pages/catalogos/Catalogos";
import NuevoCliente from "./pages/clientes/NuevoCliente";
import CatalogoDocumentos from "./pages/catalogos/CatalogoDocumentos";
import CatalogoEmpresas from "./pages/catalogos/CatalogoEmpresas";
import CatalogoEjecutivos from "./pages/catalogos/CatalogoEjecutivos";
import CatalogoEjecutivosVentas from "./pages/catalogos/CatalogoEjecutivosVentas";
import CatalogoEjecutivosVentasProspectos from "./pages/catalogos/CatalogoEjecutivosVentasProspectos";
import ReporteClientesDocumentos from "./pages/reportes/ReporteClientesDocumentos";
import ReasignarClientes from "./pages/catalogos/ReasignarClientes";
import CatalogoAgentesAduanales from "./pages/catalogos/CatalogoAgentesAduanales";
import CatalogoAduanas from "./pages/catalogos/CatalogoAduanas";
import CalidadExplorador from "./pages/calidad/CalidadExplorador";
import ExploradorDocumentos from "./pages/calidad/ExploradorDocumentos";
import ClientesInactivos from "./pages/clientes/ClientesInactivos";
import ReporteMovimientos from "./pages/reportes/ReporteMovimientos";
import ReporteProspeccion from "./pages/reportes/ReporteProspeccion";
import DocumentosAltas from "./pages/altas/DocumentosAltas";
import NuevaRequisicion from "./pages/compras/NuevaRequisicion";
import MisRequisiciones from "./pages/compras/MisRequisiciones";
import DashboardCompras from "./pages/compras/DashboardCompras";
import DetalleRequisicion from "./pages/compras/DetalleRequisicion";
import PendientesCompra from "./pages/compras/PendientesCompra";
import OrdenCompra from "./pages/compras/OrdenCompra";
import AdministrarOrdenesCompra from "./pages/compras/AdministrarOrdenesCompra";
import NuevaOrdenCompra from "./pages/compras/NuevaOrdenCompra";
import ProspectosSeguimiento from "./pages/prospectos/ProspectosSeguimiento";
import DashboardVentas from "./pages/ventas/DashboardVentas";
import GuardiasPage from "./pages/Seguridad/GuardiasPage";

import Aprobaciones from "./pages/compras/Aprobaciones";
import Proveedores from "./pages/compras/Proveedores";
import DetalleAprobacion from "./pages/compras/DetalleAprobacion";
import DetalleOrdenCompra from "./pages/compras/DetalleOrdenCompra";
import Recepciones from "./pages/compras/Recepciones";
import ControlRequisiciones from "./pages/compras/ControlRequisiciones";
import ImprimirRequisicion from "./pages/compras/ImprimirRequisicion";

import RecepcionPaqueteria from "./pages/Seguridad/RecepcionPaqueteria";
import Visitantes from "./pages/Seguridad/Visitantes";

import BitacoraEmpleadosPage from "./pages/Seguridad/BitacoraEmpleadosPage";

import Usuarios from "./pages/admin/Usuarios";
import NuevoUsuario from "./pages/admin/NuevoUsuario";

import MainLayout from "./layouts/MainLayout";
import ProtectedRoute from "./components/ProtectedRoute";
import "./styles/admin.css";

import { PermisosProvider } from "./context/PermisosContext";

function App() {
  const token = localStorage.getItem("token");

  return (
    <PermisosProvider>
      <BrowserRouter>
        <Routes>
          {/* LOGIN */}
          <Route path="/login" element={<Login />} />

          {/* REDIRECCIÓN INICIAL */}
          <Route
            path="/"
            element={
              token ? (
                <Navigate to="/dashboard" replace />
              ) : (
                <Navigate to="/login" replace />
              )
            }
          />

          {/* RUTAS PROTEGIDAS */}
          <Route element={<ProtectedRoute />}>
            <Route element={<MainLayout />}>
              <Route path="/dashboard" element={<Dashboard />} />

              <Route path="/calidad" element={<CalidadExplorador />} />

              <Route path="/calidad/:tipo" element={<ExploradorDocumentos />} />

              <Route path="/clientes" element={<Clientes />} />

              <Route path="/prospectos" element={<Prospectos />} />

              <Route path="/clientes/nuevo/:id?" element={<NuevoCliente />} />

              <Route path="/clientes/:id" element={<DetalleCliente />} />

              <Route path="/clientes/inactivos" element={<ClientesInactivos />} />

              <Route path="/reportes/clientes-documentos" element={<ReporteClientesDocumentos />} />

              <Route path="/reportes/movimientos" element={<ReporteMovimientos />} />

              <Route path="/reportes/prospeccion" element={<ReporteProspeccion />} />

              <Route path="/altas/documentos" element={<DocumentosAltas />} />

              <Route path="/catalogos" element={<Catalogos />} />

              <Route path="/catalogos/documentos" element={<CatalogoDocumentos />} />

              <Route path="/catalogos/empresas" element={<CatalogoEmpresas />} />

              <Route path="/catalogos/ejecutivos" element={<CatalogoEjecutivos />} />

              <Route path="/catalogos/ventas" element={<CatalogoEjecutivosVentas />} />

              <Route path="/catalogos/ventasProspectos" element={<CatalogoEjecutivosVentasProspectos />} />

              <Route path="/ventas/DashboardVentas" element={<DashboardVentas />} />

              <Route path="/catalogos/reasignar-clientes" element={<ReasignarClientes />} />

              <Route path="/catalogos/agentes-aduanales" element={<CatalogoAgentesAduanales />} />

              <Route path="/catalogos/aduanas" element={<CatalogoAduanas />} />

              <Route path="/admin/usuarios" element={<Usuarios />} />

              <Route path="/admin/usuarios/nuevo" element={<NuevoUsuario />} />

              <Route path="/compras/dashboard" element={<DashboardCompras />} />

              <Route path="/compras/nueva" element={<NuevaRequisicion />} />

              <Route path="/compras/mis-requisiciones" element={<MisRequisiciones />} />

              <Route path="/compras/detalle/:id" element={<DetalleRequisicion />} />

              <Route path="/compras/pendientes" element={<PendientesCompra />} />

              <Route path="/compras/aprobaciones" element={<Aprobaciones />} />

              <Route path="/compras/proveedores" element={<Proveedores />} />

              <Route path="/compras/orden-compra/:id" element={<AdministrarOrdenesCompra />} />

              <Route path="/compras/ordenes-compra/:idRequisicion/nueva" element={<NuevaOrdenCompra />} />

              <Route path="/prospectos/prospectoSeguimiento/:idProspecto" element={<ProspectosSeguimiento />} />

              <Route path="/compras/aprobaciones/:id" element={<DetalleAprobacion />} />

              <Route path="/compras/orden-compra/detalle/:idOrdenCompra" element={<DetalleOrdenCompra />} />

              <Route path="/compras/recepciones" element={<Recepciones />}/>

              <Route path="/compras/control-requisiciones" element={<ControlRequisiciones />} />

              <Route path="/seguridad/paqueteria" element={<RecepcionPaqueteria />} />

              <Route path="/seguridad/visitantes" element={<Visitantes />} />

              <Route path="/seguridad/guardias" element={<GuardiasPage />} />

              <Route path="/seguridad/bitacora-empleados" element={<BitacoraEmpleadosPage />} />

            </Route>
            
              <Route path="/compras/requisicion/:id/imprimir" element={<ImprimirRequisicion />} />

          </Route>
        </Routes>
      </BrowserRouter>
    </PermisosProvider>
  );
}

export default App;
