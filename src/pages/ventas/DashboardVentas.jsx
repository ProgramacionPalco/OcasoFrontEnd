import { useEffect, useState } from "react";
import {
  FaUserPlus,
  FaUsers,
  FaFilter,
  FaSyncAlt,
  FaSearch,
  FaHandshake,
  FaChartLine,
  FaChartPie,
  FaUserTie,
  FaArrowUp,
  FaArrowDown,
  FaChevronRight,
  FaHistory,
  FaInbox,
  FaCalendarAlt,
  FaComment,
  FaTimes,
} from "react-icons/fa";
import Select from "react-select";
import Paginacion from "../../components/Paginacion";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import "dayjs/locale/es";
import api from "../../services/api";
import { DataGrid } from "@mui/x-data-grid";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Tooltip,
  Legend,
} from "chart.js";
import { Bar, Doughnut } from "react-chartjs-2";

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend);

dayjs.extend(relativeTime);
dayjs.locale("es");

const NOMBRES_MESES = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
];

// Claves que devuelve la API en los datos anuales
const CLAVES_MESES = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];

const PALETA = ["#3b82f6", "#10b981", "#f59e0b", "#8b5cf6", "#ef4444", "#06b6d4", "#64748b", "#ec4899"];

const porcentaje = (parte, total) =>
  total > 0 ? Math.round((Number(parte || 0) / total) * 100) : 0;

// Estilo del DataGrid alineado al dashboard (funciona en modo claro y oscuro)
const estiloGrid = {
  border: 0,
  backgroundColor: "transparent",
  fontSize: 14,
  "& .MuiDataGrid-columnHeaders, & .MuiDataGrid-columnHeader": {
    backgroundColor: "var(--bs-tertiary-bg)",
  },
  "& .MuiDataGrid-columnHeaderTitle": {
    fontWeight: 600,
    fontSize: 12,
    textTransform: "uppercase",
    letterSpacing: ".03em",
    color: "var(--bs-secondary-color)",
  },
  "& .MuiDataGrid-cell": {
    borderColor: "var(--bs-border-color-translucent)",
    display: "flex",
    alignItems: "center",
  },
  "& .MuiDataGrid-row:hover": {
    backgroundColor: "var(--bs-tertiary-bg)",
  },
  "& .MuiDataGrid-footerContainer": {
    borderColor: "var(--bs-border-color-translucent)",
  },
};

const OPCIONES_MESES = NOMBRES_MESES.map((nombre, i) => ({ value: i + 1, label: nombre }));

const PORTAL_SELECT = { menuPortal: (base) => ({ ...base, zIndex: 1060 }) };

const normalizar = (texto) =>
  String(texto ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

// Grupo del estatus (mismos colores que en Prospectos)
const grupoEstatus = (descripcion) => {
  const n = normalizar(descripcion);
  if (n.startsWith("prospec")) return "prospeccion";
  if (n.startsWith("cotiz")) return "cotizacion";
  if (n.startsWith("interm")) return "intermedio";
  if (n.startsWith("alta")) return "altas";
  return "otro";
};

// Color del avatar según la inicial (igual que en Clientes)
const TONOS_AVATAR = ["azul", "verde", "morado", "naranja", "turquesa", "rosa"];
const tonoAvatar = (texto) => {
  const c = (texto || "?").trim().toUpperCase().charCodeAt(0) || 0;
  return TONOS_AVATAR[c % TONOS_AVATAR.length];
};

const inicialesDe = (nombre) =>
  String(nombre ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase())
    .join("") || "?";

const formatoFechaHora = (value) =>
  value
    ? new Date(value).toLocaleString("es-MX", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    })
    : "Sin fecha";

// Paginado de una lista; la página se ajusta sola si la lista se hace más corta
function usePaginado(total, inicial = 15) {
  const [estado, setEstado] = useState({ pagina: 1, porPagina: inicial });
  const totalPaginas = Math.max(1, Math.ceil(total / estado.porPagina));
  const pagina = Math.min(estado.pagina, totalPaginas);
  return {
    pagina,
    porPagina: estado.porPagina,
    desde: (pagina - 1) * estado.porPagina,
    hasta: pagina * estado.porPagina,
    setPagina: (p) => setEstado((e) => ({ ...e, pagina: p })),
    setPorPagina: (n) => setEstado({ pagina: 1, porPagina: n }),
  };
}

function PaginacionLista({ total, paginado }) {
  if (total === 0) return null;
  return (
    <Paginacion
      total={total}
      pagina={paginado.pagina}
      porPagina={paginado.porPagina}
      onPagina={paginado.setPagina}
      onPorPagina={paginado.setPorPagina}
    />
  );
}

// Etiqueta de estatus con el color de su grupo
function EtiquetaEstatus({ texto }) {
  if (!texto) return <span className="text-muted">—</span>;
  return (
    <span
      className={`estatus-pastilla estatus-etiqueta dv-estatus estatus-grupo-${grupoEstatus(texto)}`}
      title={texto}
    >
      <span className="estatus-punto" />
      <span className="dv-estatus-texto">{texto}</span>
    </span>
  );
}

// Fecha corta y, debajo, hace cuánto
function CeldaFecha({ valor }) {
  if (!valor) return <span className="text-muted">—</span>;
  return (
    <div className="prospecto-fecha-celda">
      <span>{dayjs(valor).format("DD/MM/YYYY HH:mm")}</span>
      <small>{dayjs(valor).fromNow()}</small>
    </div>
  );
}

// Nombre con avatar de color y el folio debajo
function CeldaNombre({ nombre, folio, vacio }) {
  return (
    <span className="dv-nombre">
      <span className={`cliente-avatar cl-avatar-${tonoAvatar(nombre)}`}>
        {(nombre || "?").trim().charAt(0).toUpperCase()}
      </span>
      <span className="cl-nombre-texto">
        <span className="dv-nombre-principal text-truncate" title={nombre}>{nombre || vacio}</span>
        <span className="cl-nombre-id">{folio}</span>
      </span>
    </span>
  );
}

function CeldaEjecutivo({ nombre }) {
  if (!nombre) return <span className="text-muted fst-italic">Sin asignar</span>;
  return (
    <span className="dv-ejecutivo" title={nombre}>
      <span className="dv-ejecutivo-avatar">{inicialesDe(nombre)}</span>
      <span className="text-truncate">{nombre}</span>
    </span>
  );
}

// Modal del dashboard: encabezado de color, resumen, cuerpo con scroll y pie fijo.
// Se cierra con la ✕, con "Cerrar" o al dar clic fuera.
function ModalVentas({ tono, icono, titulo, subtitulo, resumen, pie, onCerrar, children }) {
  return (
    <div className="modal-overlay dv-overlay" onClick={onCerrar}>
      <div
        className={`modal-box-prospectos dash dv-modal dv-modal-${tono}`}
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="dv-modal-header">
          <span className="dv-modal-icono">{icono}</span>
          <div className="dv-modal-titulos">
            <h2>{titulo}</h2>
            <span className="dv-modal-subtitulo">{subtitulo}</span>
          </div>
          <button type="button" className="dv-modal-cerrar" onClick={onCerrar} title="Cerrar">
            <FaTimes />
          </button>
        </div>

        {resumen && <div className="dv-modal-resumen">{resumen}</div>}

        <div className="dv-modal-cuerpo">{children}</div>

        <div className="dv-modal-pie">
          <div className="dv-modal-pie-paginacion">{pie}</div>
          <button type="button" className="btn btn-secondary dash-btn" onClick={onCerrar}>
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}

// Chip del resumen de un modal
function ChipResumen({ valor, texto, color }) {
  return (
    <span className="dv-chip">
      {color && <span className="dv-chip-punto" style={{ background: color }} />}
      <strong>{valor}</strong> {texto}
    </span>
  );
}

// Variación porcentual contra el mes anterior
function Delta({ valor }) {
  if (valor === null) return null;
  const sube = valor >= 0;
  return (
    <span className={`dash-delta ${sube ? "dash-delta-sube" : "dash-delta-baja"}`}>
      {sube ? <FaArrowUp /> : <FaArrowDown />}
      {Math.abs(valor)}%
    </span>
  );
}

function DashboardVentas() {
  /* formularios */
  const [filtro, setFiltro] = useState({
    Mes: "",
    Año: "",
  });
  const [clientes, setClientes] = useState([]);
  const [prospectos, setProspectos] = useState([]);
  const [clientesAnuales, setClientesAnuales] = useState([]);
  const [prospectosAnuales, setProspectosAnuales] = useState([]);
  const [estatusHistorial, setEstatusHistorial] = useState([]);

  /* variables */
  const [modalClientes, setModalClientes] = useState(false);
  const [modalProspectos, setModalProspectos] = useState(false);
  const [modalProspectosHistorial, setModalProspectosHistorial] = useState(false);
  const [historialDe, setHistorialDe] = useState(null);
  const [isMobile, setIsMobile] = useState(false);

  const [mes, setMes] = useState(new Date().getMonth() + 1);
  const [año, setAño] = useState(new Date().getFullYear());

  // Periodo que se está mostrando (se actualiza al presionar "Filtrar")
  const [periodo, setPeriodo] = useState({
    mes: new Date().getMonth() + 1,
    año: new Date().getFullYear(),
  });
  const [filtrando, setFiltrando] = useState(false);

  // Los datos anuales se consultan una vez, con el año actual
  const [anioAnual] = useState(new Date().getFullYear());

  const años = Array.from(
    { length: new Date().getFullYear() - 2025 + 1 },
    (_, i) => 2025 + i,
  );

  const ObtenerVentasPorMes = async () => {
    try {
      const payload = {
        mes: mes,
        anio: año,
      };

      const res = await api.post(
        "/dashboardVentas/ObtenerVentasPorMes",
        payload,
      );
      setClientes(res.data);
    } catch (error) {
      console.error("Error cargando ventas", error);
      console.error("Mensaje:", error.message);
      console.error("Respuesta API:", error.response?.data);
    }
  };

  const ObtenerProspectosPorMes = async () => {
    try {
      const payload = {
        mes: mes,
        anio: año,
      };

      const res = await api.post(
        "/dashboardVentas/ObtenerProspectosPorMes",
        payload,
      );
      setProspectos(res.data);
    } catch (error) {
      console.error("Error cargando prospectos", error);
      console.error("Mensaje:", error.message);
      console.error("Respuesta API:", error.response?.data);
    }
  };

  const ObtenerClientesAnuales = async () => {
    try {
      const payload = {
        mes: mes,
        anio: año,
      };

      const res = await api.post(
        "/dashboardVentas/ObtenerClientesAnuales",
        payload,
      );
      setClientesAnuales(res.data);
    } catch (error) {
      console.error("Error cargando ventas anuales", error);
      console.error("Mensaje:", error.message);
      console.error("Respuesta API:", error.response?.data);
    }
  };

  const ObtenerProspectosAnuales = async () => {
    try {
      const payload = {
        mes: mes,
        anio: año,
      };

      const res = await api.post(
        "/dashboardVentas/ObtenerProspectosAnuales",
        payload,
      );
      setProspectosAnuales(res.data);
    } catch (error) {
      console.error("Error cargando prospectos anuales", error);
      console.error("Mensaje:", error.message);
      console.error("Respuesta API:", error.response?.data);
    }
  };

   const obtenerEstatusHistorial = async (id) => {
    try {
      const res = await api.post(
        `/dashboardVentas/obtenerEstatusHistorialDashboard/?idProspecto=${id}`,
      );

      setEstatusHistorial(res.data);
    } catch (error) {
      console.error("Status:", error.response?.status);
      console.error("Error API:", error.response?.data);
      console.error("Errors:", error.response?.data?.errors);
    }
  };

  useEffect(() => {
    ObtenerVentasPorMes();
    ObtenerProspectosPorMes();
    ObtenerClientesAnuales();
    ObtenerProspectosAnuales();
  }, []);

    useEffect(() => {
      const handleResize = () => {
        setIsMobile(window.innerWidth < 991);
      };

      handleResize();
      window.addEventListener("resize", handleResize);
      return () => window.removeEventListener("resize", handleResize);
    }, []);

  const formatearFecha = formatoFechaHora;

  // Paginado de la tabla principal y de los modales
  const paginadoTabla = usePaginado(prospectos.length);
  const paginadoClientes = usePaginado(clientes.length);
  const paginadoProspectos = usePaginado(prospectos.length);

  // Hay cambios en los selects que aún no se aplican con "Filtrar"
  const hayCambios = mes !== periodo.mes || año !== periodo.año;

  const abrirHistorial = async (prospecto) => {
    setHistorialDe(prospecto);
    await obtenerEstatusHistorial(prospecto.id);
    setModalProspectosHistorial(true);
  };

  const cerrarHistorial = () => {
    setModalProspectosHistorial(false);
    setHistorialDe(null);
  };

  const filtrar = async () => {
    setFiltrando(true);
    try {
      await ObtenerVentasPorMes();
      await ObtenerProspectosPorMes();
      setPeriodo({ mes, año });
    } finally {
      setFiltrando(false);
    }
  };

  const columnsClientes = [
    {
      field: "razonSocial",
      headerName: "Cliente",
      flex: 1,
      minWidth: 260,
      renderCell: (params) => (
        <CeldaNombre nombre={params.value} folio={`Cliente #${params.row.id}`} vacio="Sin razón social" />
      ),
    },
    {
      field: "rfc",
      headerName: "RFC",
      width: 170,
      minWidth: 150,
      renderCell: (params) =>
        params.value ? <span className="cliente-rfc">{params.value}</span> : <span className="text-muted">—</span>,
    },
    {
      field: "fecha",
      headerName: "Fecha registro",
      width: 170,
      minWidth: 150,
      renderCell: (params) => <CeldaFecha valor={params.value} />,
    },
  ];

  const columnaNombreProspecto = {
    field: "nombre",
    headerName: "Prospecto",
    flex: 1,
    minWidth: 240,
    renderCell: (params) => (
      <CeldaNombre nombre={params.value} folio={`Folio #${params.row.id}`} vacio="Sin nombre" />
    ),
  };

  const columnasProspectoComunes = [
    columnaNombreProspecto,
    {
      field: "fechaRegistro",
      headerName: "Fecha registro",
      width: 170,
      minWidth: 150,
      renderCell: (params) => <CeldaFecha valor={params.value} />,
    },
    {
      field: "ejecutivo",
      headerName: "Ejecutivo",
      width: 200,
      minWidth: 170,
      renderCell: (params) => <CeldaEjecutivo nombre={params.value} />,
    },
    {
      field: "estatus",
      headerName: "Estatus",
      width: 190,
      minWidth: 160,
      renderCell: (params) => <EtiquetaEstatus texto={params.value} />,
    },
  ];

  const columnsProspectos = columnasProspectoComunes;

  const columnsProspectosDetalles = [
    ...columnasProspectoComunes,
    {
      field: "historial",
      headerName: "",
      width: 140,
      minWidth: 130,
      sortable: false,
      filterable: false,
      disableColumnMenu: true,
      renderCell: (params) => (
        <button
          type="button"
          className="btn btn-outline-primary btn-sm dash-btn-tabla cl-ver"
          onClick={() => abrirHistorial(params.row)}
        >
          <FaHistory /> Historial
        </button>
      ),
    },
  ];

  // ==============================
  // INDICADORES DERIVADOS
  // ==============================

  const nombreMes = (m) => NOMBRES_MESES[Number(m) - 1] ?? "Todos los meses";
  const periodoTexto = `${nombreMes(periodo.mes)} ${periodo.año}`;

  const serieClientes = CLAVES_MESES.map((k) => Number(clientesAnuales?.[k] ?? 0));
  const serieProspectos = CLAVES_MESES.map((k) => Number(prospectosAnuales?.[k] ?? 0));

  const totalClientesAnual = serieClientes.reduce((a, b) => a + b, 0);
  const totalProspectosAnual = serieProspectos.reduce((a, b) => a + b, 0);

  // Comparativo contra el mes anterior (solo si el periodo es del año de los datos anuales)
  const comparativo = (serie) => {
    const m = Number(periodo.mes);
    if (periodo.año !== anioAnual || !m || m < 2) return null;
    const actual = serie[m - 1];
    const anterior = serie[m - 2];
    if (!anterior) return null;
    return Math.round(((actual - anterior) / anterior) * 100);
  };

  const deltaClientes = comparativo(serieClientes);
  const deltaProspectos = comparativo(serieProspectos);

  // Agrupar prospectos del mes por un campo
  const agrupar = (lista, campo, vacio) => {
    const mapa = {};
    lista.forEach((p) => {
      const clave = p[campo] || vacio;
      mapa[clave] = (mapa[clave] || 0) + 1;
    });
    return Object.entries(mapa)
      .map(([etiqueta, valor]) => ({ etiqueta, valor }))
      .sort((a, b) => b.valor - a.valor);
  };

  const porEstatus = agrupar(prospectos, "estatus", "Sin estatus");
  const porEjecutivo = agrupar(prospectos, "ejecutivo", "Sin asignar");
  const maxEjecutivo = porEjecutivo[0]?.valor || 0;

  // Gráfica comparativa anual
  const datosAnuales = {
    labels: NOMBRES_MESES.map((m) => m.slice(0, 3)),
    datasets: [
      {
        label: "Prospectos",
        data: serieProspectos,
        backgroundColor: "#3b82f6",
        borderRadius: 6,
        maxBarThickness: 18,
      },
      {
        label: "Clientes",
        data: serieClientes,
        backgroundColor: "#10b981",
        borderRadius: 6,
        maxBarThickness: 18,
      },
    ],
  };

  const opcionesAnuales = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: "index", intersect: false },
    plugins: {
      legend: {
        position: "top",
        align: "end",
        labels: { usePointStyle: true, pointStyle: "rectRounded", boxWidth: 10 },
      },
      tooltip: {
        callbacks: {
          title: (items) => NOMBRES_MESES[items[0].dataIndex],
        },
      },
    },
    scales: {
      x: { grid: { display: false } },
      y: { beginAtZero: true, ticks: { precision: 0 } },
    },
  };

  // Dona de estatus
  const datosEstatus = {
    labels: porEstatus.map((e) => e.etiqueta),
    datasets: [
      {
        data: porEstatus.map((e) => e.valor),
        backgroundColor: porEstatus.map((_, i) => PALETA[i % PALETA.length]),
        borderWidth: 0,
        hoverOffset: 6,
      },
    ],
  };

  const opcionesEstatus = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: "72%",
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (ctx) =>
            ` ${ctx.label}: ${ctx.parsed} (${porcentaje(ctx.parsed, prospectos.length)}%)`,
        },
      },
    },
  };

  return (
    <>
      <div className="container-fluid dash">

        {/* ========================= */}
        {/* ENCABEZADO */}
        {/* ========================= */}

        <div className="dash-hero mb-4">
          <div className="dash-hero-texto">
            <span className="dash-eyebrow">Módulo de ventas</span>
            <h2 className="dash-titulo">Dashboard de Ventas</h2>
            <div className="dash-contexto">
              <span><FaFilter /> {periodoTexto}</span>
              <span><FaChartLine /> Tendencia {anioAnual}</span>
              {filtrando && (
                <span className="dash-actualizando">
                  <FaSyncAlt className="dash-girando" /> Actualizando…
                </span>
              )}
            </div>
          </div>
        </div>

        {/* ========================= */}
        {/* FILTROS */}
        {/* ========================= */}

        <div className="dash-filtros dv-filtros mb-4">
          <div className="row g-3 align-items-end">

            <div className="col-6 col-md-4 col-lg-3">
              <label className="dash-label">Mes</label>
              <Select
                className="dv-select"
                classNamePrefix="rs"
                options={OPCIONES_MESES}
                value={OPCIONES_MESES.find((o) => o.value === mes) || null}
                onChange={(o) => setMes(o ? o.value : 0)}
                placeholder={<span className="dv-select-placeholder"><FaCalendarAlt /> Seleccione mes</span>}
                formatOptionLabel={(o, { context }) =>
                  context === "value" ? (
                    <span className="dv-select-valor"><FaCalendarAlt /> {o.label}</span>
                  ) : (
                    o.label
                  )
                }
                isClearable
                isSearchable
                noOptionsMessage={() => "Sin coincidencias"}
                menuPortalTarget={document.body}
                styles={PORTAL_SELECT}
              />
            </div>

            <div className="col-6 col-md-4 col-lg-2">
              <label className="dash-label">Año</label>
              <Select
                className="dv-select"
                classNamePrefix="rs"
                options={años.map((a) => ({ value: a, label: String(a) }))}
                value={{ value: año, label: String(año) }}
                onChange={(o) => setAño(o.value)}
                isSearchable={false}
                menuPortalTarget={document.body}
                styles={PORTAL_SELECT}
              />
            </div>

            <div className="col-12 col-md-4 col-lg-2">
              <button
                type="button"
                className={`dv-filtrar ${hayCambios ? "dv-filtrar-pendiente" : ""}`}
                onClick={filtrar}
                disabled={filtrando}
              >
                <span className="dv-filtrar-icono">
                  {filtrando ? <FaSyncAlt className="dash-girando" /> : <FaSearch />}
                </span>
                <span>{filtrando ? "Filtrando…" : "Filtrar"}</span>
                {hayCambios && !filtrando && <span className="dv-filtrar-badge" title="Hay cambios sin aplicar" />}
              </button>
            </div>

            {hayCambios && !filtrando && (
              <div className="col-12 col-lg-auto">
                <span className="dv-aviso-filtro">
                  Presiona <strong>Filtrar</strong> para ver {nombreMes(mes)} {año}
                </span>
              </div>
            )}

          </div>
        </div>

        <div className={filtrando ? "dash-cargando" : ""}>

          {/* ========================= */}
          {/* KPIs */}
          {/* ========================= */}

          <div className="row g-3 mb-4 align-items-stretch">

            {/* DEL PERIODO: tarjetas que abren el detalle */}
            <div className="col-12 col-xl-7">
              <div className="dv-kpi-grupo-titulo">
                <span>{periodoTexto}</span>
                <small>Toca una tarjeta para ver el detalle</small>
              </div>

              <div className="row g-3">
                {[
                  {
                    clave: "clientes",
                    etiqueta: "Clientes nuevos",
                    icono: <FaUserPlus />,
                    valor: clientes.length,
                    delta: deltaClientes,
                    abrir: () => setModalClientes(true),
                  },
                  {
                    clave: "prospectos",
                    etiqueta: "Prospectos registrados",
                    icono: <FaUsers />,
                    valor: prospectos.length,
                    delta: deltaProspectos,
                    abrir: () => setModalProspectos(true),
                  },
                ].map((k) => (
                  <div className="col-12 col-md-6" key={k.clave}>
                    <button
                      type="button"
                      className={`dv-kpi-accion dv-kpi-${k.clave}`}
                      onClick={k.abrir}
                    >
                      <span className="dv-kpi-accion-cuerpo">
                        <span className="dv-kpi-accion-top">
                          <span className="dv-kpi-accion-label">{k.etiqueta}</span>
                          <span className="dv-kpi-accion-icono">{k.icono}</span>
                        </span>
                        <span className="dv-kpi-accion-valor">
                          {k.valor.toLocaleString("es-MX")}
                          <Delta valor={k.delta} />
                        </span>
                        <span className="dv-kpi-accion-pie">
                          {k.delta !== null ? "vs mes anterior" : periodoTexto}
                        </span>
                      </span>
                      <span className="dv-kpi-accion-boton">
                        Ver detalle <FaChevronRight />
                      </span>
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* ACUMULADO DEL AÑO: solo consulta */}
            <div className="col-12 col-xl-5">
              <div className="dv-kpi-grupo-titulo">
                <span>Acumulado {anioAnual}</span>
                <small>Resumen del año</small>
              </div>

              <div className="dv-kpi-resumen">
                <div className="dv-kpi-dato">
                  <span className="dv-kpi-dato-icono dv-tono-verde"><FaHandshake /></span>
                  <span className="dv-kpi-dato-texto">
                    <span className="dv-kpi-dato-label">Clientes</span>
                    <span className="dv-kpi-dato-valor">{totalClientesAnual.toLocaleString("es-MX")}</span>
                    <span className="dv-kpi-dato-pie">registrados en el año</span>
                  </span>
                </div>

                <div className="dv-kpi-dato">
                  <span className="dv-kpi-dato-icono dv-tono-azul"><FaUsers /></span>
                  <span className="dv-kpi-dato-texto">
                    <span className="dv-kpi-dato-label">Prospectos</span>
                    <span className="dv-kpi-dato-valor">{totalProspectosAnual.toLocaleString("es-MX")}</span>
                    <span className="dv-kpi-dato-pie">registrados en el año</span>
                  </span>
                </div>
              </div>
            </div>

          </div>

          {/* ========================= */}
          {/* TENDENCIA ANUAL */}
          {/* ========================= */}

          <div className="dash-panel mb-4">
            <div className="dash-panel-header">
              <div>
                <h5 className="dash-panel-titulo">Prospectos vs clientes {anioAnual}</h5>
                <span className="dash-panel-subtitulo">
                  Registros mensuales a lo largo del año
                </span>
              </div>
            </div>
            <div className="dash-grafica">
              <Bar data={datosAnuales} options={opcionesAnuales} />
            </div>
          </div>

          {/* ========================= */}
          {/* ESTATUS + EJECUTIVOS */}
          {/* ========================= */}

          <div className="row g-3 mb-4">

            <div className="col-12 col-lg-7">
              <div className="dash-panel h-100">
                <div className="dash-panel-header">
                  <div>
                    <h5 className="dash-panel-titulo">Prospectos por estatus</h5>
                    <span className="dash-panel-subtitulo">{periodoTexto}</span>
                  </div>
                </div>

                {porEstatus.length === 0 ? (
                  <div className="dash-vacio">
                    <FaChartPie />
                    <span>Sin prospectos en el periodo seleccionado</span>
                  </div>
                ) : (
                  <div className="dash-dona-layout">
                    <div className="dash-dona">
                      <Doughnut data={datosEstatus} options={opcionesEstatus} />
                      <div className="dash-dona-centro">
                        <div className="dash-dona-valor">
                          {prospectos.length.toLocaleString("es-MX")}
                        </div>
                        <div className="dash-dona-label">prospectos</div>
                      </div>
                    </div>

                    <ul className="dash-leyenda">
                      {porEstatus.map((e, i) => (
                        <li key={e.etiqueta}>
                          <span
                            className="dash-leyenda-punto"
                            style={{ background: PALETA[i % PALETA.length] }}
                          />
                          <span className="dash-leyenda-texto" title={e.etiqueta}>{e.etiqueta}</span>
                          <span className="dash-leyenda-valor">{e.valor}</span>
                          <span className="dash-leyenda-pct">
                            {porcentaje(e.valor, prospectos.length)}%
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>

            <div className="col-12 col-lg-5">
              <div className="dash-panel h-100">
                <div className="dash-panel-header">
                  <div>
                    <h5 className="dash-panel-titulo">Prospectos por ejecutivo</h5>
                    <span className="dash-panel-subtitulo">{periodoTexto}</span>
                  </div>
                </div>

                {porEjecutivo.length === 0 ? (
                  <div className="dash-vacio">
                    <FaUserTie />
                    <span>Sin prospectos en el periodo seleccionado</span>
                  </div>
                ) : (
                  <div className="dash-ranking">
                    {porEjecutivo.slice(0, 6).map((e, i) => (
                      <div key={e.etiqueta} className="dash-ranking-item">
                        <span className={`dash-ranking-pos ${i === 0 ? "dash-ranking-top" : ""}`}>
                          {i + 1}
                        </span>
                        <div className="dash-indicador-cuerpo">
                          <div className="dash-indicador-fila">
                            <span className="dv-ejecutivo" title={e.etiqueta}>
                              <span className="dv-ejecutivo-avatar">{inicialesDe(e.etiqueta)}</span>
                              <span className="text-truncate">{e.etiqueta}</span>
                            </span>
                            <strong>{e.valor}</strong>
                          </div>
                          <div className="dash-barra">
                            <div
                              className="dash-barra-relleno dash-bg-primary"
                              style={{ width: `${porcentaje(e.valor, maxEjecutivo)}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                    {porEjecutivo.length > 6 && (
                      <small className="text-muted">
                        +{porEjecutivo.length - 6} ejecutivos más
                      </small>
                    )}
                  </div>
                )}
              </div>
            </div>

          </div>

          {/* ========================= */}
          {/* PROSPECTOS DEL MES */}
          {/* ========================= */}

          <div className="dash-panel">
            <div className="dash-panel-header">
              <div>
                <h5 className="dash-panel-titulo">Prospectos del mes</h5>
                <span className="dash-panel-subtitulo">
                  {prospectos.length} registros · {periodoTexto}
                </span>
              </div>
            </div>

            {!isMobile ? (
              <div className="dash-tabla" style={{ width: "100%", overflowX: "auto" }}>
                <div style={{ minWidth: 900 }}>
                  <DataGrid
                    rows={prospectos}
                    columns={columnsProspectosDetalles}
                    autoHeight
                    hideFooter
                    rowHeight={62}
                    pageSizeOptions={[10, 15, 25, 50, 100]}
                    paginationModel={{ page: paginadoTabla.pagina - 1, pageSize: paginadoTabla.porPagina }}
                    onPaginationModelChange={(m) => paginadoTabla.setPagina(m.page + 1)}
                    disableRowSelectionOnClick
                    initialState={{
                      sorting: { sortModel: [{ field: "fechaRegistro", sort: "desc" }] },
                    }}
                    getRowClassName={(p) => `cl-fila dv-fila-${grupoEstatus(p.row.estatus)}`}
                    localeText={{ noRowsLabel: "Sin prospectos en el periodo" }}
                    sx={estiloGrid}
                  />
                </div>
              </div>
            ) : prospectos.length === 0 ? (
              <div className="dash-vacio">
                <FaInbox />
                <span>Sin prospectos en el periodo</span>
              </div>
            ) : (
              /* CARDS PARA MÓVIL */
              <div className="row g-2">
                {prospectos.slice(paginadoTabla.desde, paginadoTabla.hasta).map((prospecto) => (
                  <div className="col-12" key={prospecto.id}>
                    <div className="dash-item-movil">
                      <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                        <CeldaNombre nombre={prospecto.nombre} folio={`Folio #${prospecto.id}`} vacio="Sin nombre" />
                        <EtiquetaEstatus texto={prospecto.estatus} />
                      </div>

                      <div className="row g-2 mb-2">
                        <div className="col-6">
                          <small className="text-muted d-block">Ejecutivo</small>
                          <small className="fw-medium">
                            <CeldaEjecutivo nombre={prospecto.ejecutivo} />
                          </small>
                        </div>

                        <div className="col-6">
                          <small className="text-muted d-block">
                            Fecha registro
                          </small>
                          <CeldaFecha valor={prospecto.fechaRegistro} />
                        </div>
                      </div>

                      <button
                        type="button"
                        className="btn btn-outline-primary btn-sm w-100 dash-btn-tabla"
                        onClick={() => abrirHistorial(prospecto)}
                      >
                        <FaHistory /> Historial prospección
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <PaginacionLista total={prospectos.length} paginado={paginadoTabla} />
          </div>

        </div>
      </div>

      {/* MODAL CLIENTES */}
      {modalClientes && (
        <ModalVentas
          tono="verde"
          icono={<FaUserPlus />}
          titulo="Nuevos clientes registrados"
          subtitulo={periodoTexto}
          onCerrar={() => setModalClientes(false)}
          resumen={
            <>
              <ChipResumen valor={clientes.length.toLocaleString("es-MX")} texto="clientes nuevos" />
              {deltaClientes !== null && (
                <span className="dv-chip">
                  <Delta valor={deltaClientes} /> vs mes anterior
                </span>
              )}
              <ChipResumen valor={totalClientesAnual.toLocaleString("es-MX")} texto={`en ${anioAnual}`} />
            </>
          }
          pie={<PaginacionLista total={clientes.length} paginado={paginadoClientes} />}
        >

            {clientes.length === 0 ? (
              <div className="dash-vacio">
                <FaInbox />
                <span>Sin clientes nuevos en el periodo</span>
              </div>
            ) : !isMobile ? (
              <div className="dv-modal-grid">
                <DataGrid
                  rows={clientes}
                  columns={columnsClientes}
                  autoHeight
                  hideFooter
                  rowHeight={58}
                  pageSizeOptions={[10, 15, 25, 50, 100]}
                  paginationModel={{ page: paginadoClientes.pagina - 1, pageSize: paginadoClientes.porPagina }}
                  onPaginationModelChange={(m) => paginadoClientes.setPagina(m.page + 1)}
                  disableRowSelectionOnClick
                  initialState={{
                    sorting: { sortModel: [{ field: "fecha", sort: "desc" }] },
                  }}
                  getRowClassName={() => "cl-fila"}
                  sx={estiloGrid}
                />
              </div>
            ) : (
              /* CARDS PARA MÓVIL */
              <div className="d-flex flex-column gap-2">
                {clientes.slice(paginadoClientes.desde, paginadoClientes.hasta).map((cliente) => (
                  <div className="dash-item-movil" key={cliente.id}>
                    <CeldaNombre nombre={cliente.razonSocial} folio={`Cliente #${cliente.id}`} vacio="Sin razón social" />
                    <div className="row g-2 mt-1">
                      <div className="col-6">
                        <small className="text-muted d-block">RFC</small>
                        <span className="cliente-rfc text-break">{cliente.rfc || "—"}</span>
                      </div>
                      <div className="col-6">
                        <small className="text-muted d-block">Fecha registro</small>
                        <CeldaFecha valor={cliente.fecha} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

        </ModalVentas>
      )}

      {/* MODAL PROSPECTOS */}
      {modalProspectos && (
        <ModalVentas
          tono="azul"
          icono={<FaUsers />}
          titulo="Nuevos prospectos registrados"
          subtitulo={periodoTexto}
          onCerrar={() => setModalProspectos(false)}
          resumen={
            <>
              <ChipResumen valor={prospectos.length.toLocaleString("es-MX")} texto="prospectos" />
              {porEstatus.map((e, i) => (
                <ChipResumen
                  key={e.etiqueta}
                  valor={e.valor}
                  texto={e.etiqueta}
                  color={PALETA[i % PALETA.length]}
                />
              ))}
            </>
          }
          pie={<PaginacionLista total={prospectos.length} paginado={paginadoProspectos} />}
        >

            {prospectos.length === 0 ? (
              <div className="dash-vacio">
                <FaInbox />
                <span>Sin prospectos en el periodo</span>
              </div>
            ) : !isMobile ? (
              <div className="dv-modal-grid">
                <div style={{ minWidth: 800 }}>
                  <DataGrid
                    rows={prospectos}
                    columns={columnsProspectos}
                    autoHeight
                    hideFooter
                    rowHeight={58}
                    pageSizeOptions={[10, 15, 25, 50, 100]}
                    paginationModel={{ page: paginadoProspectos.pagina - 1, pageSize: paginadoProspectos.porPagina }}
                    onPaginationModelChange={(m) => paginadoProspectos.setPagina(m.page + 1)}
                    disableRowSelectionOnClick
                    initialState={{
                      sorting: { sortModel: [{ field: "fechaRegistro", sort: "desc" }] },
                    }}
                    getRowClassName={(p) => `cl-fila dv-fila-${grupoEstatus(p.row.estatus)}`}
                    sx={estiloGrid}
                  />
                </div>
              </div>
            ) : (
              /* CARDS PARA MÓVIL */
              <div className="d-flex flex-column gap-2">
                {prospectos.slice(paginadoProspectos.desde, paginadoProspectos.hasta).map((prospecto) => (
                  <div className="dash-item-movil" key={prospecto.id}>
                    <div className="d-flex justify-content-between align-items-start gap-2">
                      <CeldaNombre nombre={prospecto.nombre} folio={`Folio #${prospecto.id}`} vacio="Sin nombre" />
                      <EtiquetaEstatus texto={prospecto.estatus} />
                    </div>
                    <div className="row g-2 mt-1">
                      <div className="col-6">
                        <small className="text-muted d-block">Ejecutivo</small>
                        <small><CeldaEjecutivo nombre={prospecto.ejecutivo} /></small>
                      </div>
                      <div className="col-6">
                        <small className="text-muted d-block">Fecha registro</small>
                        <CeldaFecha valor={prospecto.fechaRegistro} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

        </ModalVentas>
      )}

      {/* MODAL PROSPECTOS HISTORIAL */}
      {modalProspectosHistorial && (
        <ModalVentas
          tono="morado"
          icono={<FaHistory />}
          titulo="Historial del prospecto"
          subtitulo={`${historialDe?.nombre || "Prospecto"}${historialDe ? ` · Folio #${historialDe.id}` : ""}`}
          onCerrar={cerrarHistorial}
          resumen={
            historialDe && (
              <>
                <EtiquetaEstatus texto={historialDe.estatus} />
                <span className="dv-chip"><CeldaEjecutivo nombre={historialDe.ejecutivo} /></span>
                <ChipResumen valor={estatusHistorial.length} texto="cambio(s) de estatus" />
              </>
            )
          }
        >
            <div>
              {estatusHistorial.length === 0 ? (
                <div className="dash-vacio">
                  <FaHistory />
                  <span>Sin historial registrado</span>
                </div>
              ) : (
                <ol className="sg-linea">
                  {[...estatusHistorial]
                    .sort(
                      (a, b) =>
                        new Date(a.fechaCambioEstatus) -
                        new Date(b.fechaCambioEstatus),
                    )
                    .map((h, i) => (
                      <li
                        key={h.id}
                        className={`sg-paso ${h.comentarios?.length > 0 ? "con-comentarios" : ""}`}
                      >
                        <span className="sg-punto">{i + 1}</span>

                        <div className="sg-paso-cabecera">
                          <EtiquetaEstatus texto={h.descripcionEstatus || "Sin estatus"} />
                          {h.descripcionSubEstatus && (
                            <span className="sg-paso-sub">{h.descripcionSubEstatus}</span>
                          )}
                          <span className="sg-paso-fecha">
                            {formatearFecha(h.fechaCambioEstatus)}
                            {h.fechaCambioEstatus && ` · ${dayjs(h.fechaCambioEstatus).fromNow()}`}
                          </span>
                        </div>

                        {h.comentarios?.length > 0 ? (
                          <ul className="sg-comentarios">
                            {h.comentarios.map((c, j) => (
                              <li key={c.id ?? j} className="sg-comentario">
                                <FaComment className="sg-comentario-icono" />
                                <div>
                                  <div className="sg-comentario-texto">{c.comentario}</div>
                                  {c.fechaComentario && (
                                    <div className="sg-comentario-fecha">
                                      {formatearFecha(c.fechaComentario)}
                                    </div>
                                  )}
                                </div>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <small className="text-muted fst-italic">Sin comentarios</small>
                        )}
                      </li>
                    ))}
                </ol>
              )}
            </div>
        </ModalVentas>
      )}
    </>
  );
}

export default DashboardVentas;
