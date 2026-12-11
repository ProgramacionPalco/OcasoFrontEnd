import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { useNavigate } from "react-router-dom";
import api from "../../services/api";
import Workflow from "./components/Workflow";
import EditarTab from "./components/EditarTab";
import CotizarTab from "./components/CotizarTab";
import IntermedioTab from "./components/IntermedioTab";
import HistorialTab from "./components/HistorialTab";
import {
  FaArrowLeft,
  FaCalendarAlt,
  FaCalendarPlus,
  FaEdit,
  FaFileInvoiceDollar,
  FaHistory,
  FaHourglassHalf,
  FaUserClock,
  FaUserTie,
} from "react-icons/fa";
import { formatearTiempo } from "../reportes/components/formatoReportes";

// Etapa del proceso según el id de estatus (mismos rangos que el Workflow)
const etapaDeEstatus = (idEstatus) => {
  const n = Number(idEstatus);
  if (n >= 1 && n <= 4) return "editar";
  if (n >= 5 && n <= 9) return "cotizar";
  if (n >= 10 && n <= 11) return "intermedio";
  if (n === 12) return "altas";
  return "";
};

const GRUPO_POR_ETAPA = {
  editar: "prospeccion",
  cotizar: "cotizacion",
  intermedio: "intermedio",
  altas: "altas",
};

// Clase de color de la urgencia (mismos niveles que en Tareas)
const claseUrgencia = (nivel) => {
  const n = String(nivel ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").trim().toLowerCase();
  if (n.startsWith("crit")) return "critica";
  if (n.startsWith("alta")) return "alta";
  if (n.startsWith("media")) return "media";
  return "baja";
};

const fechaCorta = (f) =>
  f ? new Date(f).toLocaleDateString("es-MX", { day: "2-digit", month: "short", year: "numeric" }) : "—";

const horaDe = (f) =>
  f ? new Date(f).toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" }) : "";

function ProspectosSeguimiento() {
  const { idProspecto } = useParams();
  const id = Number(idProspecto);

  /* catalogos */
  const [ejecutivos, setEjecutivos] = useState([]);
  const [tipoEmpresa, setTipoEmpresa] = useState([]);

  /* variables */
  const [tab, setTab] = useState("editar");

  /* formularios */
  const [prospecto, setProspecto] = useState({
    id: "",
    nombre: "",
    idTipoEmpresa: "",
    tipoContacto: "",
    fechaContacto: "",
    idAduanas: [],
    aduanas: "",
    rutasOperacion: "",
    volumenEstimadoMensual: "",
    mercanciasProductos: "",
    asuntoCorreo: "",
    nivelUrgencia: "",
    comentarios: "",
    idEjecutivo: "",
    idEjecutivoAltas: "",
    tipoOperacion: "",
    logistica: false,
    importador: false,
    idPais: null,
    idEstado: null,
    idCiudad: null,
    fechaRegistro: "",
    idEstatus: "",
  });

  const [estatusHistorial, setEstatusHistorial] = useState([]);
  // Estatus actual con descripción y tiempo en él (del endpoint de historial)
  const [resumenEstatus, setResumenEstatus] = useState(null);
  const navigate = useNavigate();

  const obtenerProspecto = async () => {
    try {
      const res = await api.post(`/ventas/ObtenerProspectosById/?id=${id}`);

      setProspecto(res.data);
    } catch (error) {
      console.error("Status:", error.response?.status);
      console.error("Error API:", error.response?.data);
      console.error("Errors:", error.response?.data?.errors);
    }
  };

  const obtenerEstatusHistorial = async () => {
    try {
      const res = await api.post(
        `/ventas/obtenerEstatusHistorial/?idProspecto=${id}`,
      );

      setEstatusHistorial(res.data);
    } catch (error) {
      console.error("Status:", error.response?.status);
      console.error("Error API:", error.response?.data);
      console.error("Errors:", error.response?.data?.errors);
    }
  };

  const obtenerResumenEstatus = async () => {
    try {
      const res = await api.get(`/ventas/prospectos/${id}/historial`);
      setResumenEstatus(res.data);
    } catch (error) {
      console.error("Error cargando estatus actual", error);
    }
  };

  const obtenerEjecutivos = async () => {
    try {
      const res = await api.get("/catalogos/ejecutivosVentasProspectos");
      setEjecutivos(res.data);
    } catch (error) {
      console.error("Error cargando ejecutivos ventas", error);
    }
  };

  const obtenerTipoEmpresa = async () => {
    try {
      const res = await api.post("/ventas/obtenerTipoEmpresa");
      setTipoEmpresa(res.data);
    } catch (error) {
      console.log(error.response?.data);
    }
  };

  const ejecutivo = ejecutivos.find((e) => e.id === prospecto.idEjecutivo);

  const actualizarDatosProspecto = async () => {
    await obtenerProspecto();
    await obtenerEstatusHistorial();
    await obtenerResumenEstatus();
  };

  useEffect(() => {
    obtenerProspecto();
    obtenerEstatusHistorial();
    obtenerResumenEstatus();
    obtenerEjecutivos();
    obtenerTipoEmpresa();
  }, []);

  if (prospecto.length === 0) {
    return (
      <div className="container-fluid py-4">
        <div className="text-center">
          <div className="spinner-border text-primary"></div>
          <p className="mt-3">Cargando prospecto...</p>
        </div>
      </div>
    );
  }

  const etapaActual = etapaDeEstatus(prospecto.idEstatus);
  const nombreEjecutivo = ejecutivo
    ? [ejecutivo.nombre, ejecutivo.apellidoPaterno, ejecutivo.apellidoMaterno].filter(Boolean).join(" ")
    : "Sin ejecutivo";

  const inicialesEjecutivo = nombreEjecutivo
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("");

  const PESTANAS = [
    { valor: "editar", texto: "Datos del prospecto", icono: <FaEdit />, etapa: "editar" },
    { valor: "cotizar", texto: "Cotización", icono: <FaFileInvoiceDollar />, etapa: "cotizar" },
    { valor: "intermedio", texto: "Intermedio", icono: <FaUserClock />, etapa: "intermedio" },
    { valor: "historial", texto: "Historial", icono: <FaHistory />, cuenta: estatusHistorial.length },
  ];

  return (
    <div className="container-fluid dash ps-vista">
      {/* ========================= */}
      {/* ENCABEZADO */}
      {/* ========================= */}
      <div className="ps-encabezado mb-3">
        <div className="ps-encabezado-top">
          <button type="button" className="ps-volver" onClick={() => navigate("/prospectos")}>
            <FaArrowLeft /> Tareas
          </button>
          <span className="ps-encabezado-eyebrow">Seguimiento del prospecto</span>
        </div>

        <div className="ps-encabezado-principal">
          <div style={{ minWidth: 0 }}>
            <h2 className="ps-nombre text-break">{prospecto.nombre}</h2>
            <div className="ps-chips">
              <span className={`ps-estatus estatus-grupo-${GRUPO_POR_ETAPA[etapaActual] || "otro"}`}>
                <span className="estatus-punto" />
                {resumenEstatus?.estatus || "Sin estatus"}
                {resumenEstatus?.subEstatus && <small> · {resumenEstatus.subEstatus}</small>}
              </span>
              {resumenEstatus?.concluido && (
                <span className="ps-chip ps-chip-concluido" title="El proceso terminó al pasar a Altas; el tiempo ya no cuenta">
                  ✔ Concluido{resumenEstatus.horasTotales != null && <> en {formatearTiempo(resumenEstatus.horasTotales)}</>}
                </span>
              )}
              {!resumenEstatus?.concluido && resumenEstatus?.horasEnEstatusActual != null && (
                <span className="ps-chip" title="Tiempo en el estatus actual">
                  <FaHourglassHalf /> {formatearTiempo(resumenEstatus.horasEnEstatusActual)} en este estatus
                </span>
              )}
              {prospecto.nivelUrgencia && (
                <span className={`urgencia-pastilla urgencia-${claseUrgencia(prospecto.nivelUrgencia)}`}>
                  {prospecto.nivelUrgencia}
                </span>
              )}
            </div>
          </div>

        </div>

        {/* Responsable y fechas | etapas: dos tarjetas con el mismo peso visual */}
        <div className="ps-resumen">
          <section className="ps-resumen-tarjeta">
            <h6 className="ps-resumen-titulo">Responsable y fechas</h6>
            <dl className="ps-datos">
              <div className="ps-dato">
                <span className="ps-dato-avatar">
                  {ejecutivo ? inicialesEjecutivo : <FaUserTie />}
                </span>
                <div style={{ minWidth: 0 }}>
                  <dt>Ejecutivo asignado</dt>
                  <dd className="text-break">{nombreEjecutivo}</dd>
                </div>
              </div>
              <div className="ps-dato">
                <span className="ps-dato-icono"><FaCalendarAlt /></span>
                <div>
                  <dt>Fecha de contacto</dt>
                  <dd>{fechaCorta(prospecto.fechaContacto)}</dd>
                  <small>{horaDe(prospecto.fechaContacto)}</small>
                </div>
              </div>
              <div className="ps-dato">
                <span className="ps-dato-icono"><FaCalendarPlus /></span>
                <div>
                  <dt>Fecha de registro</dt>
                  <dd>{fechaCorta(prospecto.fechaRegistro)}</dd>
                  <small>{horaDe(prospecto.fechaRegistro)}</small>
                </div>
              </div>
            </dl>
          </section>

          <section className="ps-resumen-tarjeta">
            <h6 className="ps-resumen-titulo">Etapas del proceso</h6>
            <Workflow estatusHistorial={estatusHistorial} />
          </section>
        </div>
      </div>

      {/* ========================= */}
      {/* PESTAÑAS */}
      {/* ========================= */}
      <div className="ps-pestanas mb-3" role="tablist">
        {PESTANAS.map((p) => (
          <button
            key={p.valor}
            type="button"
            role="tab"
            aria-selected={tab === p.valor}
            className={`ps-pestana ${tab === p.valor ? "activo" : ""}`}
            onClick={() => setTab(p.valor)}
          >
            {p.icono}
            <span>{p.texto}</span>
            {p.etapa && p.etapa === etapaActual && (
              <span className="ps-pestana-actual" title="Etapa en la que está el prospecto">Etapa actual</span>
            )}
            {p.cuenta > 0 && <span className="ps-pestana-cuenta">{p.cuenta}</span>}
          </button>
        ))}
      </div>

      {tab === "editar" && (
        <EditarTab
          prospecto={prospecto}
          ejecutivos={ejecutivos}
          tipoEmpresa={tipoEmpresa}
          onProspectoActualizado={actualizarDatosProspecto}
        />
      )}

      {tab === "cotizar" && (
        <CotizarTab
          prospecto={prospecto}
          onProspectoActualizado={actualizarDatosProspecto}
        />
      )}

      {tab === "historial" && <HistorialTab idProspecto={id} />}

      {tab === "intermedio" && (
        <IntermedioTab
          prospecto={prospecto}
          onProspectoActualizado={actualizarDatosProspecto}
        />
      )}
    </div>
  );
}

export default ProspectosSeguimiento;
