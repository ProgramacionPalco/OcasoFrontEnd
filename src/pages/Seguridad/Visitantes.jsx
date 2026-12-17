import { useEffect, useRef, useState } from "react";
import DataTable from "react-data-table-component";
import {
    FaCalendarAlt,
    FaBuilding,
    FaCalendarDay,
    FaCar,
    FaCheckCircle,
    FaClipboardList,
    FaClock,
    FaExclamationTriangle,
    FaEye,
    FaIdCard,
    FaSearch,
    FaSignInAlt,
    FaSignOutAlt,
    FaSyncAlt,
    FaTimes,
    FaUser,
    FaUserCheck,
    FaUserShield,
    FaUsers
} from "react-icons/fa";
import { obtenerVisitantes, obtenerPersonasDentro, obtenerVisitantePorId } from "../../services/api";
import estilosTabla, { paginacionEs } from "../../components/estilosTabla";
import { alertaError } from "../../utils/alertas";
import useAutoActualizar from "../../hooks/useAutoActualizar";
import useTiempoReal from "../../hooks/useTiempoReal";

const INTERVALO_ACTUALIZACION = 30000; // 30 segundos

// ==============================
// UTILIDADES
// ==============================

const fechaLocal = (fecha = new Date()) => {
    const anio = fecha.getFullYear();
    const mes = String(fecha.getMonth() + 1).padStart(2, "0");
    const dia = String(fecha.getDate()).padStart(2, "0");
    return `${anio}-${mes}-${dia}`;
};

// "2026-12-15" -> Date local (sin desfase de zona horaria)
const fechaDeTexto = (texto) => {
    const [anio, mes, dia] = texto.split("-").map(Number);
    return new Date(anio, mes - 1, dia);
};

const esHoy = (fecha) => !!fecha && fechaLocal(new Date(fecha)) === fechaLocal();

const formatoHora = (valor) =>
    valor
        ? new Date(valor).toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" })
        : "—";

const formatoFecha = (valor) =>
    new Date(valor).toLocaleDateString("es-MX", { day: "2-digit", month: "short", year: "numeric" });

const formatoFechaLarga = (fecha) =>
    fecha.toLocaleDateString("es-MX", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

const horasDesde = (valor) =>
    valor ? Math.max(0, (Date.now() - new Date(valor).getTime()) / 3600000) : 0;

// Tiempo transcurrido: "hace 25 min", "hace 3 h 10 min"
const textoTiempo = (valor) => {
    if (!valor) return "";
    const minutos = Math.floor(horasDesde(valor) * 60);
    if (minutos < 1) return "justo ahora";
    if (minutos < 60) return `hace ${minutos} min`;
    const h = Math.floor(minutos / 60);
    const m = minutos % 60;
    return m ? `hace ${h} h ${m} min` : `hace ${h} h`;
};

const iniciales = (nombre = "") =>
    nombre.trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("") || <FaUser />;

const HORAS_DEMORA = 8;

// Nombre de la sucursal; si el catálogo no lo trae, se muestra el id
const nombreSucursal = (bitacora) =>
    bitacora?.nombreSucursal || (bitacora?.idSucursal ? `Sucursal #${bitacora.idSucursal}` : "");

// ==============================
// CONFIGURACIÓN POR VISTA
// ==============================

const VISTAS = {
    Bitacoras: {
        pestana: "Bitácoras",
        icono: <FaClipboardList />,
        vacio: "No hay bitácoras registradas para esta fecha.",
        filtros: [
            { valor: "Todos", texto: "Bitácoras", icono: <FaClipboardList />, tono: "primary", cumple: () => true },
            { valor: "Abiertas", texto: "Abiertas", icono: <FaClock />, tono: "info", cumple: (b) => b.estatus === "Abierta" },
            { valor: "Cerradas", texto: "Cerradas", icono: <FaCheckCircle />, tono: "success", cumple: (b) => b.estatus && b.estatus !== "Abierta" },
            { valor: "Percance", texto: "Con percance", icono: <FaExclamationTriangle />, tono: "danger", cumple: (b) => b.sePresentoPercance }
        ]
    },
    Dentro: {
        pestana: "Personas dentro",
        icono: <FaUserCheck />,
        vacio: "No hay personas dentro de las instalaciones.",
        filtros: [
            { valor: "Todos", texto: "Dentro ahora", icono: <FaUserCheck />, tono: "primary", cumple: () => true },
            { valor: "Hoy", texto: "Ingresaron hoy", icono: <FaCalendarDay />, tono: "info", cumple: (p) => esHoy(p.horaEntrada) },
            { valor: "Vehiculo", texto: "Con vehículo", icono: <FaCar />, tono: "success", cumple: (p) => p.vehiculo || !!p.numeroPlacas },
            { valor: "Demora", texto: `Más de ${HORAS_DEMORA} h`, icono: <FaExclamationTriangle />, tono: "warning", cumple: (p) => horasDesde(p.horaEntrada) >= HORAS_DEMORA }
        ]
    }
};

// ==============================
// COMPONENTES AUXILIARES
// ==============================

const PastillaEstatus = ({ estatus }) => (
    <span className={`estatus-pastilla dash-tono-${estatus === "Abierta" ? "info" : estatus ? "success" : "secondary"}`}>
        <span className="estatus-punto" />
        {estatus || "—"}
    </span>
);

const PastillaPercance = ({ percance }) => (
    <span className={`estatus-pastilla dash-tono-${percance ? "danger" : "success"}`}>
        <span className="estatus-punto" />
        {percance ? "Con percance" : "Sin percance"}
    </span>
);

const Persona = ({ nombre, sub }) => (
    <span className="pq-destinatario">
        <span className="pq-avatar">{iniciales(nombre)}</span>
        <span className="pq-celda">
            <strong>{nombre || "—"}</strong>
            {sub && <span className="pq-sub">{sub}</span>}
        </span>
    </span>
);

const Dato = ({ etiqueta, children }) => (
    <div className="pv-dato">
        <dt>{etiqueta}</dt>
        <dd>{children || "—"}</dd>
    </div>
);

// ==============================
// VISTA
// ==============================

const Visitantes = () => {
    const [fecha, setFecha] = useState(fechaLocal());
    const [visitantes, setVisitantes] = useState([]);
    const [personasDentro, setPersonasDentro] = useState([]);
    const [vistaActiva, setVistaActiva] = useState("Bitacoras");
    const [busqueda, setBusqueda] = useState("");
    const [filtro, setFiltro] = useState("Todos");
    const [cargando, setCargando] = useState(false);
    const [cargandoDetalle, setCargandoDetalle] = useState(false);
    const [visitanteSeleccionado, setVisitanteSeleccionado] = useState(null);
    const [ultimaActualizacion, setUltimaActualizacion] = useState(null);

    const vista = VISTAS[vistaActiva];
    const esBitacoras = vistaActiva === "Bitacoras";

    const cerrarDetalle = () => setVisitanteSeleccionado(null);

    const abrirDetalle = async (row) => {
        if (cargandoDetalle) return;
        try {
            setCargandoDetalle(true);
            const respuesta = await obtenerVisitantePorId(row.id);
            setVisitanteSeleccionado(respuesta.data);
        } catch (error) {
            console.error(error);
            alertaError("Error", "No se pudo cargar el detalle del visitante.");
        } finally {
            setCargandoDetalle(false);
        }
    };

    // Fecha vigente, para descartar respuestas de una fecha anterior
    const fechaRef = useRef(fecha);
    fechaRef.current = fecha;

    // silencioso: actualización automática, sin spinner ni alertas
    const cargarDatos = async (silencioso = false) => {
        const fechaConsulta = fecha;
        try {
            if (!silencioso) setCargando(true);

            const [respuestaVisitas, respuestaDentro] = await Promise.all([
                obtenerVisitantes(fechaConsulta),
                obtenerPersonasDentro()
            ]);

            if (fechaConsulta !== fechaRef.current) return;

            setVisitantes(respuestaVisitas.data || []);
            setPersonasDentro(respuestaDentro.data || []);
            setUltimaActualizacion(new Date());
        } catch (error) {
            console.error(error);
            if (!silencioso) {
                alertaError("Error al consultar visitantes", "No fue posible cargar la información.");
            }
        } finally {
            if (!silencioso) setCargando(false);
        }
    };

    // Tiempo real: el API avisa en cuanto se registra una visita o una salida
    // (también desde la app de los guardias) y se recargan los datos al momento.
    const enTiempoReal = useTiempoReal("VisitantesActualizados", () => {
        cargarDatos(true);

        // Si hay un detalle abierto, también se actualiza (p. ej. la hora de salida)
        const idAbierto = visitanteSeleccionado?.id;
        if (idAbierto) {
            obtenerVisitantePorId(idAbierto)
                .then((respuesta) =>
                    setVisitanteSeleccionado((actual) => (actual?.id === idAbierto ? respuesta.data : actual))
                )
                .catch((error) => console.error(error));
        }
    });

    // Respaldo: actualización automática cada 30 s (pausada con un detalle abierto)
    useAutoActualizar(
        () => !cargando && cargarDatos(true),
        INTERVALO_ACTUALIZACION,
        !visitanteSeleccionado
    );

    useEffect(() => {
        cargarDatos();
    }, [fecha]);

    // Cerrar el detalle con Escape
    useEffect(() => {
        if (!visitanteSeleccionado) return;
        const alPresionar = (e) => e.key === "Escape" && cerrarDetalle();
        window.addEventListener("keydown", alPresionar);
        return () => window.removeEventListener("keydown", alPresionar);
    }, [visitanteSeleccionado]);

    const cambiarVista = (clave) => {
        setBusqueda("");
        setFiltro("Todos");
        setVistaActiva(clave);
    };

    const limpiarFiltros = () => {
        setBusqueda("");
        setFiltro("Todos");
    };

    // ==============================
    // FILTRADO
    // ==============================

    const registros = esBitacoras ? visitantes : personasDentro;
    const filtroActivo = vista.filtros.find((f) => f.valor === filtro) ?? vista.filtros[0];
    const conteo = (f) => registros.filter(f.cumple).length;
    const texto = busqueda.toLowerCase().trim();

    const camposBusqueda = (r) =>
        esBitacoras
            ? [
                r.folio,
                nombreSucursal(r),
                r.nombreGuardia,
                r.nombreGerenteSeguridad,
                ...(r.personas || []).map((p) => p.nombreCompleto),
                ...(r.personas || []).map((p) => p.compania)
            ]
            : [r.nombreCompleto, r.compania, r.visitaA, nombreSucursal(r), r.guardiaEntrada, r.numeroPlacas, r.numeroGafete];

    const registrosFiltrados = registros
        .filter(filtroActivo.cumple)
        .filter((r) => !texto || camposBusqueda(r).some((v) => String(v ?? "").toLowerCase().includes(texto)));

    const hayFiltros = !!busqueda || filtro !== "Todos";
    const totalPersonas = visitantes.reduce((suma, v) => suma + (v.personas?.length || 0), 0);

    // ==============================
    // COLUMNAS
    // ==============================

    const columnasBitacoras = [
        {
            name: "Folio / Sucursal",
            selector: (row) => row.folio || "",
            cell: (row) => (
                <div className="pq-celda">
                    <span className="mr-folio" title={row.folio}>{row.folio || "—"}</span>
                    <span className="pq-sub" title="Sucursal">
                        <FaBuilding /> {nombreSucursal(row) || "Sin sucursal"}
                    </span>
                </div>
            ),
            sortable: true,
            width: "195px"
        },
        {
            id: "hora",
            name: "Registro",
            selector: (row) => new Date(row.fechaBitacora).getTime(),
            cell: (row) => (
                <div className="pq-celda">
                    <span>{formatoHora(row.fechaBitacora)}</span>
                    <span className="pq-sub">{formatoFecha(row.fechaBitacora)}</span>
                </div>
            ),
            sortable: true,
            width: "130px"
        },
        {
            name: "Guardia",
            selector: (row) => row.nombreGuardia || "",
            cell: (row) => <Persona nombre={row.nombreGuardia} />,
            sortable: true,
            grow: 2,
            minWidth: "140px"
        },
        {
            name: "Visitantes",
            selector: (row) => row.personas?.length || 0,
            cell: (row) => {
                const personas = row.personas || [];
                const nombres = personas.map((p) => p.nombreCompleto).filter(Boolean);
                return (
                    <div className="pq-celda" title={nombres.join(", ")}>
                        <strong><FaUsers className="me-1" /> {personas.length}</strong>
                        {nombres.length > 0 && (
                            <span className="pq-sub vs-nombres">
                                {nombres.slice(0, 2).join(", ")}
                                {nombres.length > 2 && ` +${nombres.length - 2}`}
                            </span>
                        )}
                    </div>
                );
            },
            sortable: true,
            grow: 2,
            minWidth: "140px"
        },
        {
            name: "Percance",
            selector: (row) => (row.sePresentoPercance ? 1 : 0),
            cell: (row) => <PastillaPercance percance={row.sePresentoPercance} />,
            sortable: true,
            width: "140px"
        },
        {
            name: "Estatus",
            selector: (row) => row.estatus || "",
            cell: (row) => <PastillaEstatus estatus={row.estatus} />,
            sortable: true,
            width: "115px"
        },
        {
            name: "",
            cell: (row) => (
                <button
                    type="button"
                    className="btn dash-btn-tabla dash-btn-suave pq-btn-recibir"
                    onClick={(e) => {
                        e.stopPropagation();
                        abrirDetalle(row);
                    }}
                >
                    <FaEye /> Ver
                </button>
            ),
            id: "der-acciones",
            width: "90px"
        }
    ];

    const columnasDentro = [
        {
            name: "Visitante",
            selector: (row) => row.nombreCompleto || "",
            cell: (row) => <Persona nombre={row.nombreCompleto} sub={row.compania || "Sin compañía"} />,
            sortable: true,
            grow: 2,
            minWidth: "200px"
        },
        {
            name: "Visita a / Sucursal",
            selector: (row) => row.visitaA || "",
            cell: (row) => (
                <div className="pq-celda">
                    <span>{row.visitaA || "—"}</span>
                    <span className="pq-sub" title="Sucursal">
                        <FaBuilding /> {nombreSucursal(row) || "Sin sucursal"}
                    </span>
                </div>
            ),
            sortable: true,
            grow: 1,
            minWidth: "170px"
        },
        {
            id: "entrada",
            name: "Entrada",
            selector: (row) => (row.horaEntrada ? new Date(row.horaEntrada).getTime() : 0),
            cell: (row) => {
                if (!row.horaEntrada) return <span className="text-muted">Sin registrar</span>;
                const demora = horasDesde(row.horaEntrada) >= HORAS_DEMORA;
                return (
                    <div className="pq-celda">
                        <span>{formatoHora(row.horaEntrada)}{!esHoy(row.horaEntrada) && ` · ${formatoFecha(row.horaEntrada)}`}</span>
                        <span className={`pq-sub ${demora ? "pq-demora" : ""}`}>
                            <FaClock /> {textoTiempo(row.horaEntrada)}
                        </span>
                    </div>
                );
            },
            sortable: true,
            width: "160px"
        },
        {
            name: "Gafete",
            selector: (row) => row.numeroGafete || "",
            cell: (row) => row.numeroGafete
                ? <span className="mr-folio">{row.numeroGafete}</span>
                : <span className="text-muted">—</span>,
            sortable: true,
            width: "110px"
        },
        {
            name: "Vehículo",
            selector: (row) => row.numeroPlacas || "",
            cell: (row) => row.numeroPlacas
                ? <span className="pq-sub"><FaCar /> {row.numeroPlacas}</span>
                : <span className="text-muted">Sin vehículo</span>,
            sortable: true,
            width: "140px"
        },
        {
            name: "Guardia",
            selector: (row) => row.guardiaEntrada || "",
            cell: (row) => row.guardiaEntrada || "—",
            sortable: true,
            grow: 1,
            minWidth: "140px"
        }
    ];

    const v = visitanteSeleccionado;
    const personasDetalle = v?.personas || [];
    const dentroDetalle = personasDetalle.filter((p) => !p.horaSalida).length;

    return (
        <div className="container-fluid dash fade-in">

            {/* ========================= */}
            {/* ENCABEZADO */}
            {/* ========================= */}

            <div className="dash-hero mb-4">
                <div className="dash-hero-texto">
                    <span className="dash-eyebrow">Seguridad · Visitantes</span>
                    <h2 className="dash-titulo">Control de visitantes</h2>
                    <div className="dash-contexto">
                        <span>
                            {esBitacoras ? (
                                <><FaCalendarAlt /> Bitácoras del {formatoFechaLarga(fechaDeTexto(fecha))}</>
                            ) : (
                                <><FaUserCheck /> Personas dentro de las instalaciones en este momento</>
                            )}
                        </span>
                    </div>
                </div>

                <div className="rq-hero-lado">
                    <div className="nr-hero-total">
                        <span>Personas dentro</span>
                        <strong>{cargando ? "—" : personasDentro.length.toLocaleString("es-MX")}</strong>
                    </div>

                    <button
                        type="button"
                        className="btn btn-light dash-btn-hero"
                        onClick={() => cargarDatos()}
                        disabled={cargando}
                    >
                        <FaSyncAlt className={cargando ? "pq-girando" : ""} />
                        Actualizar
                    </button>

                    {ultimaActualizacion && (
                        <span
                            className={`seg-en-vivo ${enTiempoReal ? "" : "pausado"}`}
                            title={enTiempoReal
                                ? "Conectado en tiempo real: las entradas y salidas se muestran al momento"
                                : "Sin conexión en tiempo real: la información se actualiza cada 30 segundos"}
                        >
                            <span className="seg-en-vivo-punto" />
                            {enTiempoReal
                                ? "En vivo"
                                : visitanteSeleccionado ? "En pausa" : "Cada 30 s"} · {formatoHora(ultimaActualizacion)}
                        </span>
                    )}
                </div>
            </div>

            {/* ========================= */}
            {/* PESTAÑAS */}
            {/* ========================= */}

            <div className="detalle-tabs mb-4" role="tablist">
                {Object.entries(VISTAS).map(([clave, cfg]) => (
                    <button
                        key={clave}
                        type="button"
                        role="tab"
                        aria-selected={vistaActiva === clave}
                        className={`detalle-tab ${vistaActiva === clave ? "activo" : ""}`}
                        onClick={() => cambiarVista(clave)}
                    >
                        {cfg.icono} {cfg.pestana}
                        {!cargando && (
                            <span className="detalle-tab-cuenta">
                                {clave === "Bitacoras" ? visitantes.length : personasDentro.length}
                            </span>
                        )}
                    </button>
                ))}
            </div>

            {/* ========================= */}
            {/* FILTRO RÁPIDO */}
            {/* ========================= */}

            <div className="row g-3 mb-4">
                {vista.filtros.map((f) => (
                    <div className="col-6 col-xl-3" key={`${vistaActiva}-${f.valor}`}>
                        <button
                            type="button"
                            className={`filtro-kpi ${filtro === f.valor ? "activo" : ""}`}
                            onClick={() => setFiltro(f.valor)}
                            aria-pressed={filtro === f.valor}
                        >
                            <span className={`dash-kpi-icono dash-tono-${f.tono}`}>{f.icono}</span>
                            <span className="filtro-kpi-texto">
                                <span className="filtro-kpi-label">{f.texto}</span>
                                <span className="filtro-kpi-valor">
                                    {cargando ? "—" : conteo(f).toLocaleString("es-MX")}
                                </span>
                            </span>
                        </button>
                    </div>
                ))}
            </div>

            {/* ========================= */}
            {/* LISTADO */}
            {/* ========================= */}

            <div className="dash-panel p-0 overflow-hidden mb-4">

                <div className="listado-toolbar mr-toolbar">
                    <div className="mr-toolbar-filtros">

                        <div className="explorador-buscar listado-buscar vs-buscar">
                            <FaSearch />
                            <input
                                type="text"
                                placeholder={esBitacoras
                                    ? "Folio, sucursal, guardia, visitante o compañía..."
                                    : "Nombre, compañía, sucursal, gafete o placas..."}
                                value={busqueda}
                                onChange={(e) => setBusqueda(e.target.value)}
                                aria-label="Buscar visitante"
                            />
                            {busqueda && (
                                <button
                                    type="button"
                                    className="pc-limpiar"
                                    title="Limpiar búsqueda"
                                    aria-label="Limpiar búsqueda"
                                    onClick={() => setBusqueda("")}
                                >
                                    <FaTimes />
                                </button>
                            )}
                        </div>

                        {esBitacoras && (
                            <label className="vs-fecha" title="Fecha de consulta">
                                <FaCalendarAlt />
                                <input
                                    type="date"
                                    value={fecha}
                                    max={fechaLocal()}
                                    onChange={(e) => e.target.value && setFecha(e.target.value)}
                                    aria-label="Fecha de consulta"
                                />
                            </label>
                        )}

                        {esBitacoras && fecha !== fechaLocal() && (
                            <button
                                type="button"
                                className="btn btn-link mr-limpiar"
                                onClick={() => setFecha(fechaLocal())}
                            >
                                <FaCalendarDay /> Ir a hoy
                            </button>
                        )}

                        {hayFiltros && (
                            <button
                                type="button"
                                className="btn btn-link mr-limpiar"
                                onClick={limpiarFiltros}
                            >
                                <FaTimes /> Limpiar filtros
                            </button>
                        )}
                    </div>

                    <span className="listado-contador">
                        {esBitacoras && !cargando && (
                            <span className="me-2"><FaUsers /> {totalPersonas} visitantes ·</span>
                        )}
                        Mostrando <strong>{registrosFiltrados.length.toLocaleString("es-MX")}</strong> de{" "}
                        <strong>{registros.length.toLocaleString("es-MX")}</strong>
                    </span>
                </div>

                <DataTable
                    key={vistaActiva}
                    columns={esBitacoras ? columnasBitacoras : columnasDentro}
                    data={registrosFiltrados}
                    progressPending={cargando}
                    progressComponent={
                        <div className="dash-vacio">
                            <div className="spinner-border text-primary" role="status" />
                            <span>Cargando visitantes…</span>
                        </div>
                    }
                    defaultSortFieldId={esBitacoras ? "hora" : "entrada"}
                    defaultSortAsc={false}
                    pagination
                    paginationPerPage={10}
                    paginationRowsPerPageOptions={[10, 25, 50]}
                    paginationComponentOptions={paginacionEs}
                    highlightOnHover
                    pointerOnHover={esBitacoras}
                    onRowClicked={esBitacoras ? abrirDetalle : undefined}
                    responsive
                    persistTableHead
                    customStyles={estilosTabla}
                    noDataComponent={
                        <div className="dash-vacio">
                            {vista.icono}
                            <span>
                                {registros.length ? "Ningún registro coincide con los filtros." : vista.vacio}
                            </span>
                            {hayFiltros && (
                                <button
                                    type="button"
                                    className="btn btn-sm btn-outline-primary"
                                    onClick={limpiarFiltros}
                                >
                                    Limpiar filtros
                                </button>
                            )}
                        </div>
                    }
                />
            </div>

            {/* ========================= */}
            {/* DETALLE DE BITÁCORA */}
            {/* ========================= */}

            {v && (
                <div
                    className="modal fade show rd-modal"
                    style={{ display: "block" }}
                    tabIndex="-1"
                    role="dialog"
                    aria-modal="true"
                    onClick={cerrarDetalle}
                >
                    <div
                        className="modal-dialog modal-dialog-centered modal-dialog-scrollable modal-xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="modal-content">

                            <div className="modal-header rd-modal-header pq-modal-header">
                                <span className="nc-form-icono"><FaIdCard /></span>
                                <div className="pq-modal-titulo">
                                    <h5 className="modal-title mb-0">
                                        Bitácora de visitantes
                                        {v.folio && <span className="mr-folio ms-2">{v.folio}</span>}
                                    </h5>
                                    <div className="rd-modal-sub">
                                        <PastillaEstatus estatus={v.estatus} />
                                        <PastillaPercance percance={v.sePresentoPercance} />
                                    </div>
                                </div>
                                <button type="button" className="btn-close" aria-label="Cerrar" onClick={cerrarDetalle} />
                            </div>

                            <div className="modal-body">
                                <div className="row g-3">

                                    <div className="col-lg-4">
                                        <section className={`pv-tarjeta h-100 ${v.sePresentoPercance ? "vs-percance" : ""}`}>
                                            <header className="pv-tarjeta-header">
                                                <h6><FaUserShield className="me-2" />Bitácora</h6>
                                            </header>
                                            <dl className="pv-datos">
                                                <Dato etiqueta="Fecha">
                                                    {v.fechaBitacora && `${formatoFecha(v.fechaBitacora)} · ${formatoHora(v.fechaBitacora)}`}
                                                </Dato>
                                                <Dato etiqueta="Sucursal">{nombreSucursal(v)}</Dato>
                                                <Dato etiqueta="Guardia">{v.nombreGuardia}</Dato>
                                                <Dato etiqueta="Gerente de seguridad">{v.nombreGerenteSeguridad}</Dato>
                                                <Dato etiqueta="Percance">{v.sePresentoPercance ? "Sí se presentó" : "No"}</Dato>
                                                <Dato etiqueta="Comentarios">
                                                    {v.comentariosGenerales || <span className="pv-vacio">Sin comentarios</span>}
                                                </Dato>
                                            </dl>
                                        </section>
                                    </div>

                                    <div className="col-lg-8">
                                        <section className="pv-tarjeta h-100">
                                            <header className="pv-tarjeta-header">
                                                <h6><FaUsers className="me-2" />Personas registradas</h6>
                                                <span className="pq-sub">
                                                    {personasDetalle.length} en total · {dentroDetalle} dentro
                                                </span>
                                            </header>

                                            {personasDetalle.length ? (
                                                <div className="vs-personas">
                                                    {personasDetalle.map((persona) => {
                                                        const salio = !!persona.horaSalida;
                                                        return (
                                                            <article key={persona.id} className="vs-persona">
                                                                <div className="vs-persona-cabecera">
                                                                    <Persona
                                                                        nombre={persona.nombreCompleto}
                                                                        sub={persona.compania || "Sin compañía"}
                                                                    />
                                                                    <span className={`estatus-pastilla dash-tono-${salio ? "secondary" : "success"}`}>
                                                                        <span className="estatus-punto" />
                                                                        {salio ? "Salió" : "Dentro"}
                                                                    </span>
                                                                </div>

                                                                <div className="vs-persona-datos">
                                                                    <span><FaUser /> Visita a: <strong>{persona.visitaA || "—"}</strong></span>
                                                                </div>

                                                                <div className="vs-persona-tiempos">
                                                                    <span>
                                                                        <FaSignInAlt /> Entrada{" "}
                                                                        <strong>{persona.horaEntrada ? formatoHora(persona.horaEntrada) : "—"}</strong>
                                                                    </span>
                                                                    <span className={salio ? "" : "pq-demora"}>
                                                                        <FaSignOutAlt /> Salida{" "}
                                                                        <strong>{salio ? formatoHora(persona.horaSalida) : "Pendiente"}</strong>
                                                                    </span>
                                                                </div>

                                                                <dl className="vs-persona-detalle">
                                                                    <div>
                                                                        <dt><FaIdCard /> Tipo de identificación</dt>
                                                                        <dd>{persona.tipoIdentificacion || "—"}</dd>
                                                                    </div>
                                                                    <div>
                                                                        <dt><FaIdCard /> Número de identificación</dt>
                                                                        <dd>{persona.numeroIdentificacion || "—"}</dd>
                                                                    </div>
                                                                    <div>
                                                                        <dt><FaIdCard /> Número de gafete</dt>
                                                                        <dd>{persona.numeroGafete || "—"}</dd>
                                                                    </div>
                                                                    <div>
                                                                        <dt><FaCar /> Vehículo</dt>
                                                                        <dd>{persona.vehiculo ? "Sí" : "No"}</dd>
                                                                    </div>
                                                                    <div>
                                                                        <dt><FaCar /> Placas</dt>
                                                                        <dd>{persona.numeroPlacas || "—"}</dd>
                                                                    </div>
                                                                    <div>
                                                                        <dt><FaUserShield /> Guardia de entrada</dt>
                                                                        <dd>{persona.guardiaEntrada || "—"}</dd>
                                                                    </div>
                                                                    <div>
                                                                        <dt><FaUserShield /> Guardia de salida</dt>
                                                                        <dd>{persona.guardiaSalida || "—"}</dd>
                                                                    </div>
                                                                    <div className="vs-persona-detalle-ancho">
                                                                        <dt>Observaciones</dt>
                                                                        <dd className={persona.observaciones ? "" : "pv-vacio"}>
                                                                            {persona.observaciones || "Sin observaciones"}
                                                                        </dd>
                                                                    </div>
                                                                </dl>
                                                            </article>
                                                        );
                                                    })}
                                                </div>
                                            ) : (
                                                <div className="dash-vacio">
                                                    <FaUsers />
                                                    <span>No hay personas registradas.</span>
                                                </div>
                                            )}
                                        </section>
                                    </div>

                                </div>
                            </div>

                            <div className="modal-footer">
                                <button type="button" className="btn btn-secondary" onClick={cerrarDetalle}>
                                    Cerrar
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Visitantes;
