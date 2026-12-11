import { useState } from "react";
import {
  FaFileInvoiceDollar,
  FaComments,
  FaTasks,
} from "react-icons/fa";

import ReporteCotizaciones from "./components/ReporteCotizaciones";
import ReporteTareas from "./components/ReporteTareas";
import ReporteSeguimientos from "./components/ReporteSeguimientos";

/*
 * Reportes de prospección y clientes (una sola vista con pestañas):
 *  - Cotizaciones (dbo.prospectosCotizacionesOcaso)
 *  - Seguimientos (dbo.prospectosEstatusHistorialOcaso + comentarios)
 *  - Tareas (ejecutivos de ventas, sus prospectos e historial de estatus)
 */

const PESTANAS = [
  {
    clave: "cotizaciones",
    texto: "Cotizaciones",
    icono: <FaFileInvoiceDollar />,
    descripcion: "Cotizaciones enviadas a prospectos y clientes.",
  },
  {
    clave: "seguimientos",
    texto: "Seguimientos",
    icono: <FaComments />,
    descripcion: "Historial de estatus y comentarios de los prospectos de un ejecutivo.",
  },
  {
    clave: "tareas",
    texto: "Tareas",
    icono: <FaTasks />,
    descripcion: "Prospectos de cada ejecutivo de ventas y su historial de estatus.",
  },
];

function ReporteProspeccion() {

  const [tabActiva, setTabActiva] = useState(PESTANAS[0].clave);

  return (
    <div className="container-fluid dash">

      {/* ENCABEZADO */}
      <div className="dash-hero mb-4">
        <div className="dash-hero-texto">
          <span className="dash-eyebrow">Reportes</span>
          <h2 className="dash-titulo">Prospección y clientes</h2>
          <div className="dash-contexto">
            <span>Cotizaciones, seguimientos y tareas en un solo lugar</span>
          </div>
        </div>
      </div>

      {/* PESTAÑAS */}
      <div className="detalle-tabs mb-4" role="tablist">
        {PESTANAS.map((p) => (
          <button
            key={p.clave}
            type="button"
            role="tab"
            aria-selected={tabActiva === p.clave}
            className={`detalle-tab ${tabActiva === p.clave ? "activo" : ""}`}
            onClick={() => setTabActiva(p.clave)}
          >
            {p.icono}
            {p.texto}
          </button>
        ))}
      </div>

      {tabActiva === "cotizaciones" && (
        <div role="tabpanel">
          <ReporteCotizaciones />
        </div>
      )}

      {tabActiva === "tareas" && (
        <div role="tabpanel">
          <ReporteTareas />
        </div>
      )}

      {tabActiva === "seguimientos" && (
        <div role="tabpanel">
          <ReporteSeguimientos />
        </div>
      )}

    </div>
  );
}

export default ReporteProspeccion;
