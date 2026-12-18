import { useEffect, useRef, useState } from "react";
import DataTable from "react-data-table-component";
import SignatureCanvas from "react-signature-canvas";
import { jwtDecode } from "jwt-decode";
import {
    FaBoxOpen,
    FaDoorOpen,
    FaBuilding,
    FaCalendarDay,
    FaCalendarWeek,
    FaCheckCircle,
    FaClipboardCheck,
    FaCommentDots,
    FaEraser,
    FaExclamationTriangle,
    FaEye,
    FaHandHolding,
    FaHistory,
    FaSearch,
    FaSignature,
    FaSyncAlt,
    FaTimes,
    FaTruck,
    FaUser
} from "react-icons/fa";

import { obtenerPaqueteria, registrarFirmaPaqueteria } from "../../services/api";
import estilosTabla, { paginacionEs } from "../../components/estilosTabla";
import { alertaAviso, alertaError, alertaExito } from "../../utils/alertas";
import useAutoActualizar from "../../hooks/useAutoActualizar";
import useTiempoReal from "../../hooks/useTiempoReal";

const INTERVALO_ACTUALIZACION = 30000; // 30 segundos

// ==============================
// UTILIDADES
// ==============================

const inicioDelDia = (fecha) => {
    const f = new Date(fecha);
    f.setHours(0, 0, 0, 0);
    return f;
};

const esHoy = (fecha) =>
    !!fecha && inicioDelDia(fecha).getTime() === inicioDelDia(new Date()).getTime();

// Días completos entre la fecha y hoy
const diasDesde = (fecha) =>
    Math.max(0, Math.round((inicioDelDia(new Date()) - inicioDelDia(fecha)) / 86400000));

const textoDias = (dias) =>
    dias === 0 ? "hoy" : dias === 1 ? "hace 1 día" : `hace ${dias} días`;

const formatoFecha = (fecha) =>
    new Date(fecha).toLocaleDateString("es-MX", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });

const formatoHora = (fecha) =>
    new Date(fecha).toLocaleTimeString("es-MX", {
        hour: "2-digit",
        minute: "2-digit"
    });

const formatoHoraSeg = (fecha) =>
    fecha.toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" });

// Movimiento con el que el paquete se entregó al destinatario
const entregaDe = (p) =>
    p?.movimientos?.find((m) => m.tipoMovimiento === "EntregaADestinatario");

// Movimiento con el que el guardia entregó el paquete a recepción
const recepcionDe = (p) =>
    p?.movimientos?.find((m) => m.tipoMovimiento === "EntregaARecepcion");

// Nombre del usuario con sesión iniciada (quien firma en recepción)
const nombreUsuarioActual = () => {
    try {
        const token = localStorage.getItem("token");
        if (!token) return "";
        return jwtDecode(token)["http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name"] || "";
    } catch {
        return "";
    }
};

const fechaHora = (fecha) => (fecha ? `${formatoFecha(fecha)} · ${formatoHora(fecha)}` : null);

// ==============================
// CONFIGURACIÓN POR VISTA
// ==============================

const VISTAS = {
    Pendiente: {
        pestana: "Por recibir",
        icono: <FaDoorOpen />,
        contexto: "Paquetes que el guardia trae a recepción; firma al recibirlos",
        indicador: "Por recibir",
        vacio: "No hay paquetes en camino a recepción.",
        // Solo los que van por recepción; los de entrega directa los entrega el guardia
        incluir: (p) => p.tipoEntrega === "Recepcion",
        filtros: [
            { valor: "Todos", texto: "Por recibir", icono: <FaDoorOpen />, tono: "primary", cumple: () => true },
            { valor: "Hoy", texto: "Llegaron hoy", icono: <FaCalendarDay />, tono: "info", cumple: (p) => esHoy(p.fechaRecepcion) },
            { valor: "Inspeccionados", texto: "Inspeccionados", icono: <FaCheckCircle />, tono: "success", cumple: (p) => p.inspeccionado },
            { valor: "SinInspeccion", texto: "Sin inspección", icono: <FaExclamationTriangle />, tono: "warning", cumple: (p) => !p.inspeccionado }
        ]
    },
    EnRecepcion: {
        pestana: "En recepción",
        icono: <FaBoxOpen />,
        contexto: "Paquetes en recepción pendientes de entregar al destinatario",
        indicador: "Pendientes de entrega",
        vacio: "No hay paquetes pendientes de entrega.",
        filtros: [
            { valor: "Todos", texto: "En recepción", icono: <FaBoxOpen />, tono: "primary", cumple: () => true },
            { valor: "Hoy", texto: "Recibidos hoy", icono: <FaCalendarDay />, tono: "info", cumple: (p) => esHoy(p.fechaRecepcion) },
            { valor: "Inspeccionados", texto: "Inspeccionados", icono: <FaCheckCircle />, tono: "success", cumple: (p) => p.inspeccionado },
            { valor: "SinInspeccion", texto: "Sin inspección", icono: <FaExclamationTriangle />, tono: "warning", cumple: (p) => !p.inspeccionado }
        ]
    },
    Entregada: {
        pestana: "Historial de entregados",
        icono: <FaHistory />,
        contexto: "Paquetes que ya se entregaron a su destinatario",
        indicador: "Paquetes entregados",
        vacio: "Aún no hay paquetes entregados.",
        filtros: [
            { valor: "Todos", texto: "Entregados", icono: <FaCheckCircle />, tono: "success", cumple: () => true },
            { valor: "Hoy", texto: "Entregados hoy", icono: <FaCalendarDay />, tono: "info", cumple: (p) => esHoy(entregaDe(p)?.fechaMovimiento) },
            { valor: "Semana", texto: "Últimos 7 días", icono: <FaCalendarWeek />, tono: "primary", cumple: (p) => { const f = entregaDe(p)?.fechaMovimiento; return !!f && diasDesde(f) < 7; } },
            { valor: "SinFirma", texto: "Sin firma", icono: <FaExclamationTriangle />, tono: "warning", cumple: (p) => !entregaDe(p)?.firmaRuta }
        ]
    }
};

const ESTATUS_TEXTO = {
    Pendiente: "Pendiente",
    EnRecepcion: "En recepción",
    Entregada: "Entregada",
    Cancelada: "Cancelada"
};

const ESTATUS_TONO = {
    Pendiente: "warning",
    EnRecepcion: "info",
    Entregada: "success",
    Cancelada: "secondary"
};

// ==============================
// COMPONENTES AUXILIARES
// ==============================

const PastillaEstatus = ({ estatus }) => (
    <span className={`estatus-pastilla dash-tono-${ESTATUS_TONO[estatus] ?? "secondary"}`}>
        <span className="estatus-punto" />
        {ESTATUS_TEXTO[estatus] ?? estatus}
    </span>
);

const PastillaInspeccion = ({ inspeccionado }) =>
    inspeccionado ? (
        <span className="estatus-pastilla dash-tono-success">
            <span className="estatus-punto" />
            Inspeccionado
        </span>
    ) : (
        <span className="estatus-pastilla dash-tono-warning">
            <span className="estatus-punto" />
            Sin inspección
        </span>
    );

const Vacio = ({ texto = "Sin registrar" }) => <span className="pv-vacio">{texto}</span>;

// Nombre de la sucursal; si el catálogo no lo trae, se muestra el id
const nombreSucursal = (paquete) =>
    paquete?.nombreSucursal || (paquete?.idSucursal ? `Sucursal #${paquete.idSucursal}` : "");

const Dato = ({ etiqueta, children }) => (
    <div className="pv-dato">
        <dt>{etiqueta}</dt>
        <dd>{children}</dd>
    </div>
);

const RecepcionPaqueteria = () => {
    const firmaRef = useRef(null);
    const [guardandoFirma, setGuardandoFirma] = useState(false);
    const [paquetes, setPaquetes] = useState([]);
    const [cargando, setCargando] = useState(false);
    const [paqueteSeleccionado, setPaqueteSeleccionado] = useState(null);
    const [nombreRecibe, setNombreRecibe] = useState("");
    const [estatusVista, setEstatusVista] = useState("Pendiente");
    const [ultimaActualizacion, setUltimaActualizacion] = useState(null);

    const [busqueda, setBusqueda] = useState("");
    const [filtro, setFiltro] = useState("Todos");

    const vista = VISTAS[estatusVista];
    const esHistorial = estatusVista === "Entregada";

    // Pestaña vigente, para descartar respuestas de una pestaña anterior
    const estatusRef = useRef(estatusVista);
    estatusRef.current = estatusVista;

    // silencioso: actualización automática, sin spinner ni alertas
    const cargarPaquetes = async (estatus = estatusVista, silencioso = false) => {
        try {
            if (!silencioso) setCargando(true);

            const response = await obtenerPaqueteria(estatus);
            if (estatus !== estatusRef.current) return;

            const incluir = VISTAS[estatus]?.incluir;
            setPaquetes(incluir ? response.data.filter(incluir) : response.data);
            setUltimaActualizacion(new Date());

        } catch (error) {
            console.error("Error al cargar paquetes:", error);
            if (!silencioso) {
                alertaError(
                    "No fue posible cargar los paquetes",
                    "Intenta de nuevo en unos momentos."
                );
            }
        } finally {
            if (!silencioso) setCargando(false);
        }
    };

    // Tiempo real: el API avisa en cuanto se registra un paquete, un movimiento
    // o una firma, y la lista se recarga al momento. El paquete abierto no se
    // toca para no borrar una firma que se esté capturando.
    const enTiempoReal = useTiempoReal("PaqueteriaActualizada", () => {
        cargarPaquetes(estatusRef.current, true);
    });

    // Respaldo: actualización automática cada 30 s (pausada con un detalle abierto)
    useAutoActualizar(
        () => !cargando && cargarPaquetes(estatusVista, true),
        INTERVALO_ACTUALIZACION,
        !paqueteSeleccionado
    );

    // Abre el detalle; quién recibe se precarga según el paso:
    // recepción -> usuario con sesión, entrega -> destinatario del paquete
    const abrirPaquete = (paquete) => {
        setNombreRecibe(
            paquete.estatus === "Pendiente"
                ? nombreUsuarioActual()
                : paquete.estatus === "EnRecepcion" ? (paquete.destinatario ?? "") : ""
        );
        setPaqueteSeleccionado(paquete);
    };

    const guardarFirma = async () => {
        if (!paqueteSeleccionado) return;
        const enRecepcion = paqueteSeleccionado.estatus === "Pendiente";

        if (!nombreRecibe.trim()) {
            alertaAviso(
                "Falta el nombre",
                enRecepcion
                    ? "Escribe el nombre de quien recibe en recepción."
                    : "Escribe el nombre de quien recibe el paquete."
            );
            return;
        }

        if (!firmaRef.current || firmaRef.current.isEmpty()) {
            alertaAviso(
                "Falta la firma",
                enRecepcion
                    ? "Es necesario capturar la firma de quien recibe en recepción."
                    : "Es necesario capturar la firma del destinatario."
            );
            return;
        }

        try {
            setGuardandoFirma(true);

            const dataURL = firmaRef.current.toDataURL("image/png");
            const respuesta = await fetch(dataURL);
            const blob = await respuesta.blob();
            const archivo = new File([blob], "firma.png", {
                type: "image/png"
            });
            
            await registrarFirmaPaqueteria(paqueteSeleccionado.id, archivo, {
                nombreRecibe: nombreRecibe,
                tipoMovimiento: enRecepcion
                    ? "EntregaARecepcion"
                    : "EntregaADestinatario"
            });

            if (enRecepcion) {
                alertaExito(
                    "Paquete recibido en recepción",
                    "La firma se guardó. El paquete pasó a «En recepción» para entregarlo a su destinatario."
                );
            } else {
                alertaExito(
                    "Entrega registrada",
                    "La firma se guardó y el paquete fue marcado como entregado."
                );
            }

            setPaqueteSeleccionado(null);
            await cargarPaquetes();
        } catch (error) {
            console.error("Error al guardar firma:", error);
            alertaError(
                enRecepcion
                    ? "No fue posible registrar la recepción"
                    : "No fue posible registrar la entrega",
                error.response?.data?.mensaje ||
                    "Verifica la conexión e intenta nuevamente."
            );
        } finally {
            setGuardandoFirma(false);
        }
    };

    useEffect(() => {
        cargarPaquetes(estatusVista);
    }, [estatusVista]);

    // Cerrar el detalle con la tecla Escape
    useEffect(() => {
        if (!paqueteSeleccionado) return;
        const alPresionar = (e) => {
            if (e.key === "Escape") setPaqueteSeleccionado(null);
        };
        window.addEventListener("keydown", alPresionar);
        return () => window.removeEventListener("keydown", alPresionar);
    }, [paqueteSeleccionado]);

    // El lienzo de firma debe medir lo mismo que en pantalla;
    // si no, el trazo sale desplazado del dedo o del mouse.
    useEffect(() => {
        if (!paqueteSeleccionado || esHistorial) return;

        const ajustarLienzo = () => {
            const lienzo = firmaRef.current?.getCanvas();
            if (!lienzo || !lienzo.offsetWidth) return;
            lienzo.width = lienzo.offsetWidth;
            lienzo.height = lienzo.offsetHeight;
            firmaRef.current.clear();
        };

        const temporizador = setTimeout(ajustarLienzo, 0);
        window.addEventListener("resize", ajustarLienzo);
        return () => {
            clearTimeout(temporizador);
            window.removeEventListener("resize", ajustarLienzo);
        };
    }, [paqueteSeleccionado, esHistorial]);

    const cerrarDetalle = () => setPaqueteSeleccionado(null);

    const cambiarVista = (clave) => {
        if (clave === estatusVista) return;
        setBusqueda("");
        setFiltro("Todos");
        setPaquetes([]);
        setEstatusVista(clave);
    };

    // ==============================
    // FILTRAR
    // ==============================

    const filtroActivo = vista.filtros.find((f) => f.valor === filtro) ?? vista.filtros[0];

    const texto = busqueda.toLowerCase().trim();

    const paquetesFiltrados = paquetes.filter((p) => {
        const coincideBusqueda =
            !texto ||
            [p.folio, nombreSucursal(p), p.proveedor,p.nombrePersonaEntrega, p.destinatario, p.tipoEntrega, entregaDe(p)?.nombreRecibe]
                .some((v) => String(v ?? "").toLowerCase().includes(texto));

        return coincideBusqueda && filtroActivo.cumple(p);
    });

    const conteo = (f) => paquetes.filter(f.cumple).length;

    const hayFiltros = texto !== "" || filtro !== "Todos";

    const limpiarFiltros = () => {
        setBusqueda("");
        setFiltro("Todos");
    };

    // ==============================
    // COLUMNAS
    // ==============================

    const columnas = [
        {
            name: "Folio / Sucursal",
            selector: (row) => row.folio ?? "",
            cell: (row) => (
                <div className="pq-celda">
                    {row.folio
                        ? <span className="mr-folio" title={row.folio}>{row.folio}</span>
                        : <span className="text-muted">—</span>}
                    <span className="pq-sub" title="Sucursal">
                        <FaBuilding /> {nombreSucursal(row) || "Sin sucursal"}
                    </span>
                </div>
            ),
            sortable: true,
            width: "195px"
        },
        {
            name: "Proveedor",
            selector: (row) => row.proveedor,
            cell: (row) => (
                <div className="pq-celda">
                    <strong>{row.proveedor || "—"}</strong>
                    {row.tipoEntrega && (
                        <span className="pq-sub">
                            <FaTruck /> {row.tipoEntrega}
                        </span>
                    )}
                </div>
            ),
            sortable: true,
            grow: 2,
            minWidth: "150px"
        },
        ...(!esHistorial ? [{
            name: "Entregó",
            selector: (row) => row.nombrePersonaEntrega ?? "",
            cell: (row) =>
                row.nombrePersonaEntrega || <span className="text-muted">Sin registrar</span>,
            sortable: true,
            grow: 2,
            minWidth: "130px"
        }] : []),
        {
            name: "Destinatario",
            selector: (row) => row.destinatario,
            cell: (row) => (
                <span className="pq-destinatario">
                    <span className="pq-avatar"><FaUser /></span>
                    {row.destinatario || "—"}
                </span>
            ),
            sortable: true,
            grow: 2,
            minWidth: "160px"
        },
        {
            id: "recepcion",
            name: esHistorial ? "Entrega" : "Recepción",
            selector: (row) => {
                const fecha = esHistorial ? entregaDe(row)?.fechaMovimiento : row.fechaRecepcion;
                return fecha ? new Date(fecha).getTime() : 0;
            },
            cell: (row) => {
                const fecha = esHistorial ? entregaDe(row)?.fechaMovimiento : row.fechaRecepcion;
                if (!fecha) return <span className="text-muted">Sin registrar</span>;

                const dias = diasDesde(fecha);
                return (
                    <div className="pq-celda">
                        <span>{formatoFecha(fecha)}</span>
                        <span className={`pq-sub ${!esHistorial && dias >= 3 ? "pq-demora" : ""}`}>
                            {formatoHora(fecha)} · {textoDias(dias)}
                        </span>
                    </div>
                );
            },
            sortable: true,
            width: "145px"
        },
        ...(esHistorial ? [{
            name: "Recibió",
            selector: (row) => entregaDe(row)?.nombreRecibe ?? "",
            cell: (row) => {
                const entrega = entregaDe(row);
                return (
                    <div className="pq-celda">
                        <strong>{entrega?.nombreRecibe || "Sin registrar"}</strong>
                        <span className={`pq-sub ${entrega?.firmaRuta ? "pq-firmado" : ""}`}>
                            <FaSignature /> {entrega?.firmaRuta ? "Con firma" : "Sin firma"}
                        </span>
                    </div>
                );
            },
            sortable: true,
            grow: 2,
            minWidth: "150px"
        }] : []),
        {
            name: "Inspección",
            selector: (row) => (row.inspeccionado ? 1 : 0),
            cell: (row) => <PastillaInspeccion inspeccionado={row.inspeccionado} />,
            sortable: true,
            width: "140px"
        },
        {
            name: "",
            cell: (row) =>
                row.estatus === "Entregada" ? (
                    <button
                        type="button"
                        className="btn dash-btn-tabla dash-btn-suave pq-btn-recibir"
                        onClick={(e) => {
                            e.stopPropagation();
                            abrirPaquete(row);
                        }}
                    >
                        <FaEye /> Ver
                    </button>
                ) : row.estatus === "Pendiente" ? (
                    <button
                        type="button"
                        className="btn btn-primary dash-btn-tabla pq-btn-recibir"
                        onClick={(e) => {
                            e.stopPropagation();
                            abrirPaquete(row);
                        }}
                    >
                        <FaClipboardCheck /> Recibir
                    </button>
                ) : (
                    <button
                        type="button"
                        className="btn btn-primary dash-btn-tabla pq-btn-recibir"
                        onClick={(e) => {
                            e.stopPropagation();
                            abrirPaquete(row);
                        }}
                    >
                        <FaHandHolding /> Entregar
                    </button>
                ),
            id: "der-acciones",
            width: "110px"
        }
    ];

    const p = paqueteSeleccionado;
    const entregaSeleccionado = entregaDe(p);
    const yaEntregado = p?.estatus === "Entregada";
    // Paso de recepción: el guardia trae el paquete y firma quien recibe en recepción
    const pasoRecepcion = p?.estatus === "Pendiente";
    const recepcionSeleccionado = recepcionDe(p);
    const diasSeleccionado = p ? diasDesde(p.fechaRecepcion) : 0;

    return (
        <div className="container-fluid dash fade-in">

            {/* ========================= */}
            {/* ENCABEZADO */}
            {/* ========================= */}

            <div className="dash-hero mb-4">

                <div className="dash-hero-texto">
                    <span className="dash-eyebrow">Seguridad · Paquetería</span>
                    <h2 className="dash-titulo">Recepción de paquetería</h2>
                    <div className="dash-contexto">
                        <span>
                            {vista.icono} {vista.contexto}
                        </span>
                    </div>
                </div>

                <div className="rq-hero-lado">
                    <div className="nr-hero-total">
                        <span>{vista.indicador}</span>
                        <strong>{cargando ? "—" : paquetes.length.toLocaleString("es-MX")}</strong>
                    </div>

                    <button
                        type="button"
                        className="btn btn-light dash-btn-hero"
                        onClick={() => cargarPaquetes()}
                        disabled={cargando}
                    >
                        <FaSyncAlt className={cargando ? "pq-girando" : ""} />
                        Actualizar
                    </button>

                    {ultimaActualizacion && (
                        <span
                            className={`seg-en-vivo ${enTiempoReal ? "" : "pausado"}`}
                            title={enTiempoReal
                                ? "Conectado en tiempo real: los paquetes nuevos y las entregas se muestran al momento"
                                : "Sin conexión en tiempo real: la lista se actualiza cada 30 segundos"}
                        >
                            <span className="seg-en-vivo-punto" />
                            {enTiempoReal
                                ? "En vivo"
                                : paqueteSeleccionado ? "En pausa" : "Cada 30 s"} · {formatoHoraSeg(ultimaActualizacion)}
                        </span>
                    )}
                </div>

            </div>

            {/* ========================= */}
            {/* PESTAÑAS */}
            {/* ========================= */}

            <div className="detalle-tabs mb-4" role="tablist">
                {Object.entries(VISTAS).map(([clave, v]) => (
                    <button
                        key={clave}
                        type="button"
                        role="tab"
                        aria-selected={estatusVista === clave}
                        className={`detalle-tab ${estatusVista === clave ? "activo" : ""}`}
                        onClick={() => cambiarVista(clave)}
                    >
                        {v.icono} {v.pestana}
                        {estatusVista === clave && !cargando && (
                            <span className="detalle-tab-cuenta">{paquetes.length}</span>
                        )}
                    </button>
                ))}
            </div>

            {/* ========================= */}
            {/* FILTRO RÁPIDO */}
            {/* ========================= */}

            <div className="row g-3 mb-4">
                {vista.filtros.map((f) => (
                    <div className="col-6 col-xl-3" key={`${estatusVista}-${f.valor}`}>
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
                                placeholder={esHistorial
                                    ? "Folio, sucursal, destinatario o quién recibió..."
                                    : "Folio, sucursal, proveedor o destinatario..."}
                                value={busqueda}
                                onChange={(e) => setBusqueda(e.target.value)}
                                aria-label="Buscar paquete"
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
                        Mostrando <strong>{paquetesFiltrados.length.toLocaleString("es-MX")}</strong> de{" "}
                        <strong>{paquetes.length.toLocaleString("es-MX")}</strong>
                    </span>

                </div>

                <DataTable
                    key={estatusVista}
                    columns={columnas}
                    data={paquetesFiltrados}
                    progressPending={cargando}
                    progressComponent={
                        <div className="dash-vacio">
                            <div className="spinner-border text-primary" role="status" />
                            <span>Cargando paquetes…</span>
                        </div>
                    }
                    defaultSortFieldId="recepcion"
                    defaultSortAsc={false}
                    pagination
                    paginationPerPage={10}
                    paginationRowsPerPageOptions={[10, 25, 50]}
                    paginationComponentOptions={paginacionEs}
                    highlightOnHover
                    pointerOnHover
                    onRowClicked={abrirPaquete}
                    responsive
                    persistTableHead
                    customStyles={estilosTabla}
                    noDataComponent={
                        <div className="dash-vacio">
                            {vista.icono}
                            <span>
                                {paquetes.length
                                    ? "Ningún paquete coincide con los filtros."
                                    : vista.vacio}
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
            {/* DETALLE DEL PAQUETE */}
            {/* ========================= */}

            {p && (
                <div
                    className="modal fade show rd-modal"
                    style={{ display: "block" }}
                    tabIndex="-1"
                    role="dialog"
                    aria-modal="true"
                    onClick={cerrarDetalle}
                >
                    <div
                        className="modal-dialog modal-dialog-centered modal-dialog-scrollable modal-lg"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="modal-content">

                            <div className="modal-header rd-modal-header pq-modal-header">
                                <span className="nc-form-icono">
                                    {yaEntregado ? <FaCheckCircle /> : pasoRecepcion ? <FaDoorOpen /> : <FaBoxOpen />}
                                </span>
                                <div className="pq-modal-titulo">
                                    <h5 className="modal-title">
                                        {yaEntregado
                                            ? "Paquete entregado"
                                            : pasoRecepcion ? "Recepción de paquete" : "Entrega de paquete"}
                                        {p.folio && <span className="mr-folio ms-2">{p.folio}</span>}
                                    </h5>
                                    <div className="rd-modal-sub">
                                        <PastillaEstatus estatus={p.estatus} />
                                        <PastillaInspeccion inspeccionado={p.inspeccionado} />
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    className="btn-close"
                                    aria-label="Cerrar"
                                    onClick={cerrarDetalle}
                                />
                            </div>

                            <div className="modal-body">

                                <div className="row g-3">

                                    <div className="col-md-6">
                                        <div className="pv-tarjeta h-100">
                                            <header className="pv-tarjeta-header"><h6><FaTruck /> Llegada</h6></header>
                                            <dl className="pv-datos">
                                                <Dato etiqueta="Sucursal">{nombreSucursal(p) || <Vacio texto="Sin sucursal" />}</Dato>
                                                <Dato etiqueta="Proveedor">{p.proveedor || <Vacio />}</Dato>
                                                <Dato etiqueta="Entregó">{p.nombrePersonaEntrega || <Vacio />}</Dato>
                                                <Dato etiqueta="Tipo de entrega">{p.tipoEntrega || <Vacio />}</Dato>
                                                <Dato etiqueta="Recibido en caseta">
                                                    {formatoFecha(p.fechaRecepcion)} · {formatoHora(p.fechaRecepcion)}
                                                    {!yaEntregado && (
                                                        <span className={`pq-sub d-flex ${diasSeleccionado >= 3 ? "pq-demora" : ""}`}>
                                                            {diasSeleccionado === 0
                                                                ? "Llegó hoy"
                                                                : `En caseta ${textoDias(diasSeleccionado)}`}
                                                        </span>
                                                    )}
                                                </Dato>
                                            </dl>
                                        </div>
                                    </div>

                                    <div className="col-md-6">
                                        <div className="pv-tarjeta h-100">
                                            <header className="pv-tarjeta-header"><h6><FaUser /> Destino</h6></header>
                                            <dl className="pv-datos">
                                                <Dato etiqueta="Destinatario">{p.destinatario || <Vacio />}</Dato>
                                                <Dato etiqueta="Inspeccionó">
                                                    {p.inspeccionado
                                                        ? (p.inspeccionadoPor || <Vacio />)
                                                        : <Vacio texto="Sin inspección" />}
                                                </Dato>
                                                <Dato etiqueta="Comentarios">
                                                    {p.comentarios || <Vacio texto="Sin comentarios" />}
                                                </Dato>
                                            </dl>
                                        </div>
                                    </div>

                                    {recepcionSeleccionado && (
                                        <div className="col-12">
                                            <div className="pv-tarjeta">
                                                <header className="pv-tarjeta-header">
                                                    <h6><FaDoorOpen /> Recepción</h6>
                                                </header>
                                                <dl className="pv-datos">
                                                    <Dato etiqueta="Recibió en recepción">
                                                        {recepcionSeleccionado.nombreRecibe || <Vacio />}
                                                    </Dato>
                                                    <Dato etiqueta="Fecha">
                                                        {fechaHora(recepcionSeleccionado.fechaMovimiento) || <Vacio />}
                                                    </Dato>
                                                    <Dato etiqueta="Entregó (caseta)">
                                                        {recepcionSeleccionado.usuarioEntrega || recepcionSeleccionado.nombreEntrega || <Vacio />}
                                                    </Dato>
                                                    <Dato etiqueta="Firma">
                                                        {recepcionSeleccionado.firmaRuta ? (
                                                            <span className="estatus-pastilla dash-tono-success">
                                                                <span className="estatus-punto" />
                                                                Firma registrada
                                                            </span>
                                                        ) : (
                                                            <span className="estatus-pastilla dash-tono-warning">
                                                                <span className="estatus-punto" />
                                                                Sin firma
                                                            </span>
                                                        )}
                                                    </Dato>
                                                </dl>
                                            </div>
                                        </div>
                                    )}

                                    {yaEntregado ? (
                                        <div className="col-12">
                                            <div className="pv-tarjeta pq-entregado">
                                                <header className="pv-tarjeta-header">
                                                    <h6><FaHandHolding /> Entrega al destinatario</h6>
                                                </header>
                                                <dl className="pv-datos">
                                                    <Dato etiqueta="Recibió">
                                                        {entregaSeleccionado?.nombreRecibe || <Vacio />}
                                                    </Dato>
                                                    <Dato etiqueta="Fecha">
                                                        {entregaSeleccionado?.fechaMovimiento
                                                            ? `${formatoFecha(entregaSeleccionado.fechaMovimiento)} · ${formatoHora(entregaSeleccionado.fechaMovimiento)}`
                                                            : <Vacio />}
                                                    </Dato>
                                                    <Dato etiqueta="Entregó (caseta)">
                                                        {entregaSeleccionado?.usuarioEntrega || entregaSeleccionado?.nombreEntrega || <Vacio />}
                                                    </Dato>
                                                    <Dato etiqueta="Firma">
                                                        {entregaSeleccionado?.firmaRuta ? (
                                                            <span className="estatus-pastilla dash-tono-success">
                                                                <span className="estatus-punto" />
                                                                Firma registrada
                                                            </span>
                                                        ) : (
                                                            <span className="estatus-pastilla dash-tono-warning">
                                                                <span className="estatus-punto" />
                                                                Sin firma
                                                            </span>
                                                        )}
                                                    </Dato>
                                                    {entregaSeleccionado?.observaciones && (
                                                        <Dato etiqueta="Observaciones">
                                                            {entregaSeleccionado.observaciones}
                                                        </Dato>
                                                    )}
                                                </dl>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="col-12">
                                            <div className="pv-tarjeta">
                                                <header className="pv-tarjeta-header">
                                                    <h6>
                                                        <FaSignature />{" "}
                                                        {pasoRecepcion ? "Firma de recibido en recepción" : "Firma del destinatario"}
                                                    </h6>
                                                    <button
                                                        type="button"
                                                        className="btn btn-sm btn-link pq-firma-limpiar"
                                                        onClick={() => firmaRef.current?.clear()}
                                                        disabled={guardandoFirma}
                                                    >
                                                        <FaEraser /> Limpiar
                                                    </button>
                                                </header>
                                                <div className="pq-recibe">
                                                    <label className="form-label" htmlFor="pq-nombre-recibe">
                                                        {pasoRecepcion ? "Recibe en recepción" : "Recibe"}{" "}
                                                        <span className="text-danger">*</span>
                                                    </label>
                                                    <input
                                                        id="pq-nombre-recibe"
                                                        type="text"
                                                        className="form-control"
                                                        value={nombreRecibe}
                                                        onChange={(e) => setNombreRecibe(e.target.value)}
                                                        placeholder={pasoRecepcion ? "Nombre de quien recibe en recepción" : "Nombre de quien recibe el paquete"}
                                                        maxLength={200}
                                                        disabled={guardandoFirma}
                                                    />
                                                </div>
                                                <div className="pq-firma">
                                                    <SignatureCanvas
                                                        ref={firmaRef}
                                                        penColor="#111"
                                                        canvasProps={{
                                                            className: "pq-firma-lienzo",
                                                            "aria-label": pasoRecepcion
                                                                ? "Recuadro para la firma de recibido en recepción"
                                                                : "Recuadro para la firma del destinatario"
                                                        }}
                                                    />
                                                    <span className="pq-firma-linea" aria-hidden="true">
                                                        Firma de quien recibe
                                                    </span>
                                                </div>
                                                <p className="pq-firma-ayuda">
                                                    {pasoRecepcion
                                                        ? "Firma de recibido cuando el guardia te entregue el paquete, dentro del recuadro con el dedo o el mouse."
                                                        : "Pide al destinatario que firme dentro del recuadro con el dedo o el mouse."}
                                                </p>
                                            </div>
                                        </div>
                                    )}

                                </div>

                            </div>

                            <div className="modal-footer">
                                <button
                                    type="button"
                                    className="btn btn-outline-secondary"
                                    onClick={cerrarDetalle}
                                >
                                    Cerrar
                                </button>

                                {!yaEntregado && (
                                    <button
                                        type="button"
                                        className="btn btn-success"
                                        onClick={guardarFirma}
                                        disabled={guardandoFirma}
                                    >
                                        {guardandoFirma ? (
                                            <span className="spinner-border spinner-border-sm me-2" role="status" />
                                        ) : (
                                            <FaSignature className="me-2" />
                                        )}
                                        {guardandoFirma
                                            ? "Guardando..."
                                            : pasoRecepcion ? "Confirmar recepción" : "Confirmar entrega"}
                                    </button>
                                )}
                            </div>

                        </div>
                    </div>
                </div>
            )}

        </div>
    );
};

export default RecepcionPaqueteria;
