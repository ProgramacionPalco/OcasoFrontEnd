import { useEffect, useRef, useState } from "react";
import DataTable from "react-data-table-component";
import {
    FaCalendarAlt,
    FaCalendarDay,
    FaClipboardList,
    FaSearch,
    FaSignInAlt,
    FaSignOutAlt,
    FaSyncAlt,
    FaThermometerHalf,
    FaTimes,
    FaUser,
    FaUsers
} from "react-icons/fa";
import api, { obtenerGuardias } from "../../services/api";
import estilosTabla, { paginacionEs } from "../../components/estilosTabla";
import { alertaError } from "../../utils/alertas";
import useAutoActualizar from "../../hooks/useAutoActualizar";

const INTERVALO_ACTUALIZACION = 30000; // 30 segundos
const TEMPERATURA_ALTA = 37.5; // °C

// ==============================
// UTILIDADES
// ==============================

// Fecha local "AAAA-MM-DD" (toISOString usa UTC y adelanta el día por la noche)
const fechaLocal = (fecha = new Date()) => {
    const anio = fecha.getFullYear();
    const mes = String(fecha.getMonth() + 1).padStart(2, "0");
    const dia = String(fecha.getDate()).padStart(2, "0");
    return `${anio}-${mes}-${dia}`;
};

const fechaDeTexto = (texto) => {
    const [anio, mes, dia] = texto.split("-").map(Number);
    return new Date(anio, mes - 1, dia);
};

const formatoFechaLarga = (fecha) =>
    fecha.toLocaleDateString("es-MX", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

const formatoHoraFecha = (fecha) =>
    fecha.toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" });

// La hora llega como TimeSpan: "08:15:00" o "08:15:00.1234567"
const segundosDeHora = (hora) => {
    if (!hora) return 0;
    const [h = 0, m = 0, s = 0] = String(hora).split(":").map((p) => parseFloat(p) || 0);
    return h * 3600 + m * 60 + Math.floor(s);
};

const formatoHora = (hora) => {
    if (!hora) return "—";
    const total = segundosDeHora(hora);
    const fecha = new Date();
    fecha.setHours(Math.floor(total / 3600), Math.floor((total % 3600) / 60), 0, 0);
    return formatoHoraFecha(fecha);
};

const esEntrada = (registro) => String(registro.entradaSalida || "").toUpperCase() === "ENTRADA";
const esSalida = (registro) => String(registro.entradaSalida || "").toUpperCase() === "SALIDA";
const temperaturaAlta = (registro) =>
    registro.temperatura != null && Number(registro.temperatura) >= TEMPERATURA_ALTA;

const iniciales = (nombre = "") =>
    nombre.trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("") || <FaUser />;

const FILTROS = [
    { valor: "Todos", texto: "Movimientos", icono: <FaClipboardList />, tono: "primary", cumple: () => true },
    { valor: "Entradas", texto: "Entradas", icono: <FaSignInAlt />, tono: "success", cumple: esEntrada },
    { valor: "Salidas", texto: "Salidas", icono: <FaSignOutAlt />, tono: "warning", cumple: esSalida },
    { valor: "Temperatura", texto: "Temp. alta", titulo: `Temperatura de ${TEMPERATURA_ALTA} °C o más`, icono: <FaThermometerHalf />, tono: "danger", cumple: temperaturaAlta }
];

// ==============================
// COMPONENTES AUXILIARES
// ==============================

const Persona = ({ nombre, sub }) => (
    <span className="pq-destinatario">
        <span className="pq-avatar">{iniciales(nombre)}</span>
        <span className="pq-celda">
            <strong>{nombre || "—"}</strong>
            {sub && <span className="pq-sub">{sub}</span>}
        </span>
    </span>
);

const PastillaMovimiento = ({ registro }) => {
    const entrada = esEntrada(registro);
    const salida = esSalida(registro);
    return (
        <span className={`estatus-pastilla dash-tono-${entrada ? "success" : salida ? "warning" : "secondary"}`}>
            {entrada ? <FaSignInAlt /> : salida ? <FaSignOutAlt /> : <span className="estatus-punto" />}
            {entrada ? "Entrada" : salida ? "Salida" : registro.entradaSalida || "—"}
        </span>
    );
};

// ==============================
// VISTA
// ==============================

const BitacoraEmpleadosPage = () => {
    const [registros, setRegistros] = useState([]);
    const [guardias, setGuardias] = useState({});
    const [fecha, setFecha] = useState(fechaLocal());
    const [busqueda, setBusqueda] = useState("");
    const [filtro, setFiltro] = useState("Todos");
    const [cargando, setCargando] = useState(false);
    const [ultimaActualizacion, setUltimaActualizacion] = useState(null);

    // Fecha vigente, para descartar respuestas de una fecha anterior
    const fechaRef = useRef(fecha);
    fechaRef.current = fecha;

    // silencioso: actualización automática, sin spinner ni alertas
    const cargarBitacora = async (silencioso = false) => {
        const fechaConsulta = fecha;
        try {
            if (!silencioso) setCargando(true);

            const response = await api.get("/seguridad-palco/empleados/bitacora", {
                params: { fecha: fechaConsulta }
            });

            if (fechaConsulta !== fechaRef.current) return;

            setRegistros(response.data || []);
            setUltimaActualizacion(new Date());
        } catch (error) {
            console.error("Error al cargar bitácora:", error);
            if (!silencioso) {
                alertaError("Error al consultar la bitácora", "No se pudo cargar la bitácora de empleados.");
            }
        } finally {
            if (!silencioso) setCargando(false);
        }
    };

    // Nombres de los guardias (la bitácora solo trae el id)
    useEffect(() => {
        obtenerGuardias()
            .then((respuesta) => {
                const mapa = {};
                (respuesta.data || []).forEach((g) => {
                    mapa[g.id] = [g.nombre, g.apellidos].filter(Boolean).join(" ");
                });
                setGuardias(mapa);
            })
            .catch((error) => console.error("No se pudieron cargar los guardias:", error));
    }, []);

    useEffect(() => {
        cargarBitacora();
    }, [fecha]);

    useAutoActualizar(() => !cargando && cargarBitacora(true), INTERVALO_ACTUALIZACION);

    const limpiarFiltros = () => {
        setBusqueda("");
        setFiltro("Todos");
    };

    const nombreGuardia = (id) => (id ? guardias[id] || `Guardia #${id}` : "—");

    // ==============================
    // FILTRADO
    // ==============================

    const filtroActivo = FILTROS.find((f) => f.valor === filtro) ?? FILTROS[0];
    const conteo = (f) => registros.filter(f.cumple).length;
    // Sin acentos ni mayúsculas: "gomez" encuentra "Gómez"
    const normalizar = (valor) =>
        String(valor ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
    const texto = normalizar(busqueda);

    const registrosFiltrados = registros
        .filter(filtroActivo.cumple)
        .filter((r) => !texto || normalizar(r.nombreEmpleado).includes(texto));

    const hayFiltros = !!busqueda || filtro !== "Todos";
    const totalEmpleados = new Set(
        registros.map((r) => String(r.nombreEmpleado ?? "").trim().toLowerCase()).filter(Boolean)
    ).size;

    // ==============================
    // COLUMNAS
    // ==============================

    const columnas = [
        {
            id: "hora",
            name: "Hora",
            selector: (row) => segundosDeHora(row.hora),
            cell: (row) => <strong>{formatoHora(row.hora)}</strong>,
            sortable: true,
            width: "120px"
        },
        {
            id: "nombre",
            name: "Empleado",
            selector: (row) => row.nombreEmpleado || "",
            cell: (row) => <Persona nombre={row.nombreEmpleado} />,
            sortable: true,
            grow: 2,
            minWidth: "220px"
        },
        {
            name: "Movimiento",
            selector: (row) => row.entradaSalida || "",
            cell: (row) => <PastillaMovimiento registro={row} />,
            sortable: true,
            width: "140px"
        },
        {
            name: "Temperatura",
            selector: (row) => (row.temperatura != null ? Number(row.temperatura) : -1),
            cell: (row) => row.temperatura != null ? (
                <span className={`estatus-pastilla dash-tono-${temperaturaAlta(row) ? "danger" : "info"}`}>
                    <FaThermometerHalf />
                    {Number(row.temperatura).toFixed(1)} °C
                </span>
            ) : (
                <span className="text-muted">Sin registro</span>
            ),
            sortable: true,
            width: "150px"
        },
        {
            name: "Guardia",
            selector: (row) => nombreGuardia(row.idGuardia),
            cell: (row) => nombreGuardia(row.idGuardia),
            sortable: true,
            grow: 1,
            minWidth: "160px"
        }
    ];

    return (
        <div className="container-fluid dash fade-in">

            {/* ========================= */}
            {/* ENCABEZADO */}
            {/* ========================= */}

            <div className="dash-hero mb-4">
                <div className="dash-hero-texto">
                    <span className="dash-eyebrow">Seguridad · Personal</span>
                    <h2 className="dash-titulo">Bitácora de empleados</h2>
                    <div className="dash-contexto">
                        <span>
                            <FaCalendarAlt /> Entradas y salidas del {formatoFechaLarga(fechaDeTexto(fecha))}
                        </span>
                    </div>
                </div>

                <div className="rq-hero-lado">
                    <div className="nr-hero-total">
                        <span>Empleados registrados</span>
                        <strong>{cargando ? "—" : totalEmpleados.toLocaleString("es-MX")}</strong>
                    </div>

                    <button
                        type="button"
                        className="btn btn-light dash-btn-hero"
                        onClick={() => cargarBitacora()}
                        disabled={cargando}
                    >
                        <FaSyncAlt className={cargando ? "pq-girando" : ""} />
                        Actualizar
                    </button>

                    {ultimaActualizacion && (
                        <span
                            className="seg-en-vivo"
                            title="La información se actualiza automáticamente cada 30 segundos"
                        >
                            <span className="seg-en-vivo-punto" />
                            En vivo · {formatoHoraFecha(ultimaActualizacion)}
                        </span>
                    )}
                </div>
            </div>

            {/* ========================= */}
            {/* FILTRO RÁPIDO */}
            {/* ========================= */}

            <div className="row g-3 mb-4">
                {FILTROS.map((f) => (
                    <div className="col-6 col-xl-3" key={f.valor}>
                        <button
                            type="button"
                            className={`filtro-kpi ${filtro === f.valor ? "activo" : ""}`}
                            onClick={() => setFiltro(f.valor)}
                            title={f.titulo}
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
                                placeholder="Buscar por nombre de empleado..."
                                value={busqueda}
                                onChange={(e) => setBusqueda(e.target.value)}
                                aria-label="Buscar por nombre de empleado"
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

                        {fecha !== fechaLocal() && (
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
                        {!cargando && (
                            <span className="me-2"><FaUsers /> {totalEmpleados} empleados ·</span>
                        )}
                        Mostrando <strong>{registrosFiltrados.length.toLocaleString("es-MX")}</strong> de{" "}
                        <strong>{registros.length.toLocaleString("es-MX")}</strong>
                    </span>
                </div>

                <DataTable
                    columns={columnas}
                    data={registrosFiltrados}
                    keyField="id"
                    progressPending={cargando}
                    progressComponent={
                        <div className="dash-vacio">
                            <div className="spinner-border text-primary" role="status" />
                            <span>Cargando registros…</span>
                        </div>
                    }
                    defaultSortFieldId="hora"
                    defaultSortAsc={false}
                    pagination
                    paginationPerPage={10}
                    paginationRowsPerPageOptions={[10, 25, 50, 100]}
                    paginationComponentOptions={paginacionEs}
                    highlightOnHover
                    responsive
                    persistTableHead
                    customStyles={estilosTabla}
                    noDataComponent={
                        <div className="dash-vacio">
                            <FaClipboardList />
                            <span>
                                {registros.length
                                    ? "Ningún registro coincide con los filtros."
                                    : "No hay movimientos registrados para esta fecha."}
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
        </div>
    );
};

export default BitacoraEmpleadosPage;
