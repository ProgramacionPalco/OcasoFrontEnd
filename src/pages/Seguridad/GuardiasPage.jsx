import { useEffect, useRef, useState } from "react";
import DataTable from "react-data-table-component";
import {
    FaEdit,
    FaExclamationTriangle,
    FaIdBadge,
    FaPlus,
    FaSave,
    FaSearch,
    FaSyncAlt,
    FaTimes,
    FaUserShield,
    FaUserSlash
} from "react-icons/fa";
import {
    obtenerGuardias,
    crearGuardia,
    editarGuardia,
    eliminarGuardia
} from "../../services/api";
import estilosTabla, { paginacionEs } from "../../components/estilosTabla";
import { confirmar, alertaExito, alertaError } from "../../utils/alertas";

// ==============================
// UTILIDADES
// ==============================

// El backend responde los errores como texto plano; evita pintar un objeto en pantalla
const textoError = (error, porDefecto) => {
    const data = error.response?.data;
    if (typeof data === "string" && data.trim()) return data;
    return data?.mensaje || data?.title || porDefecto;
};

const nombreCompleto = (g) => `${g.nombre ?? ""} ${g.apellidos ?? ""}`.trim();

const iniciales = (g) =>
    [g.nombre, g.apellidos]
        .map((p) => p?.trim()?.[0]?.toUpperCase())
        .filter(Boolean)
        .join("") || "?";

const FORMULARIO_VACIO = { nombre: "", apellidos: "", noEmpleado: "" };

const FILTROS = [
    { valor: "Todos", texto: "Guardias activos", icono: <FaUserShield />, tono: "primary", cumple: () => true },
    { valor: "ConNumero", texto: "Con no. de empleado", icono: <FaIdBadge />, tono: "success", cumple: (g) => !!g.noEmpleado },
    { valor: "SinNumero", texto: "Sin no. de empleado", icono: <FaExclamationTriangle />, tono: "warning", cumple: (g) => !g.noEmpleado }
];

// ==============================
// VISTA
// ==============================

export default function GuardiasPage() {
    const [guardias, setGuardias] = useState([]);
    const [cargando, setCargando] = useState(false);
    const [mostrarFormulario, setMostrarFormulario] = useState(false);
    const [idEditar, setIdEditar] = useState(null);
    const [guardando, setGuardando] = useState(false);
    const [error, setError] = useState("");
    const [busqueda, setBusqueda] = useState("");
    const [filtro, setFiltro] = useState("Todos");
    const [formulario, setFormulario] = useState(FORMULARIO_VACIO);
    const primerCampoRef = useRef(null);

    useEffect(() => {
        cargarGuardias();
    }, []);

    // Enfocar el primer campo al abrir el formulario
    useEffect(() => {
        if (mostrarFormulario) setTimeout(() => primerCampoRef.current?.focus(), 50);
    }, [mostrarFormulario]);

    // Cerrar el formulario con Escape
    useEffect(() => {
        if (!mostrarFormulario) return;
        const alPresionar = (e) => e.key === "Escape" && !guardando && limpiarFormulario();
        window.addEventListener("keydown", alPresionar);
        return () => window.removeEventListener("keydown", alPresionar);
    }, [mostrarFormulario, guardando]);

    const cargarGuardias = async () => {
        try {
            setCargando(true);
            const respuesta = await obtenerGuardias();
            setGuardias(respuesta.data || []);
        } catch (error) {
            console.error("Error al cargar guardias:", error);
            alertaError("No fue posible cargar los guardias", "Intenta de nuevo en unos momentos.");
        } finally {
            setCargando(false);
        }
    };

    const limpiarFormulario = () => {
        setFormulario(FORMULARIO_VACIO);
        setIdEditar(null);
        setMostrarFormulario(false);
        setError("");
    };

    const abrirNuevo = () => {
        limpiarFormulario();
        setMostrarFormulario(true);
    };

    const manejarCambio = (e) => {
        setFormulario({
            ...formulario,
            [e.target.name]: e.target.value
        });
    };

    const guardarGuardia = async (e) => {
        e.preventDefault();
        setError("");

        const datos = {
            nombre: formulario.nombre.trim(),
            apellidos: formulario.apellidos.trim(),
            noEmpleado: formulario.noEmpleado.trim() || null
        };

        if (!datos.nombre || !datos.apellidos) {
            setError("Nombre y apellidos son obligatorios.");
            return;
        }

        try {
            setGuardando(true);

            if (idEditar) {
                await editarGuardia(idEditar, datos);
            } else {
                await crearGuardia(datos);
            }

            const editando = !!idEditar;
            limpiarFormulario();
            await cargarGuardias();
            alertaExito(
                editando ? "Guardia actualizado" : "Guardia registrado",
                "Los cambios se guardaron correctamente."
            );
        } catch (error) {
            setError(textoError(error, "No fue posible guardar el guardia."));
        } finally {
            setGuardando(false);
        }
    };

    const seleccionarEdicion = (guardia) => {
        setFormulario({
            nombre: guardia.nombre || "",
            apellidos: guardia.apellidos || "",
            noEmpleado: guardia.noEmpleado || ""
        });

        setIdEditar(guardia.id);
        setMostrarFormulario(true);
        setError("");
    };

    const desactivarGuardia = async (guardia) => {
        const ok = await confirmar(
            "¿Desactivar guardia?",
            `${nombreCompleto(guardia)} dejará de aparecer en la lista.`,
            "Sí, desactivar"
        );
        if (!ok) return;

        try {
            await eliminarGuardia(guardia.id);
            await cargarGuardias();
            alertaExito("Guardia desactivado", "El guardia se desactivó correctamente.");
        } catch (error) {
            alertaError("No fue posible desactivar el guardia", textoError(error, "Intenta de nuevo."));
        }
    };

    // ==============================
    // FILTRADO
    // ==============================

    const texto = busqueda.toLowerCase().trim();
    const filtroActivo = FILTROS.find((f) => f.valor === filtro) ?? FILTROS[0];
    const hayFiltros = !!busqueda || filtro !== "Todos";

    const guardiasFiltrados = guardias
        .filter(filtroActivo.cumple)
        .filter((g) =>
            !texto ||
            [nombreCompleto(g), g.noEmpleado, g.id]
                .some((v) => String(v ?? "").toLowerCase().includes(texto))
        );

    const limpiarFiltros = () => {
        setBusqueda("");
        setFiltro("Todos");
    };

    // ==============================
    // COLUMNAS
    // ==============================

    const columnas = [
        {
            id: "nombre",
            name: "Guardia",
            selector: (row) => nombreCompleto(row),
            cell: (row) => (
                <span className="pq-destinatario">
                    <span className="pq-avatar">{iniciales(row)}</span>
                    <span className="pq-celda">
                        <strong>{nombreCompleto(row) || "—"}</strong>
                        <span className="pq-sub">ID {row.id}</span>
                    </span>
                </span>
            ),
            sortable: true,
            grow: 3,
            minWidth: "220px"
        },
        {
            name: "No. empleado",
            selector: (row) => row.noEmpleado || "",
            cell: (row) => row.noEmpleado
                ? <span className="mr-folio">{row.noEmpleado}</span>
                : <span className="text-muted">Sin asignar</span>,
            sortable: true,
            width: "160px"
        },
        {
            name: "Estatus",
            cell: () => (
                <span className="estatus-pastilla dash-tono-success">
                    <span className="estatus-punto" />
                    Activo
                </span>
            ),
            width: "120px"
        },
        {
            name: "",
            cell: (row) => (
                <div className="gd-acciones">
                    <button
                        type="button"
                        className="btn dash-btn-tabla dash-btn-suave"
                        onClick={() => seleccionarEdicion(row)}
                    >
                        <FaEdit /> Editar
                    </button>
                    <button
                        type="button"
                        className="btn dash-btn-tabla dash-btn-peligro"
                        onClick={() => desactivarGuardia(row)}
                    >
                        <FaUserSlash /> Desactivar
                    </button>
                </div>
            ),
            id: "der-acciones",
            width: "220px"
        }
    ];

    return (
        <div className="container-fluid dash fade-in">

            {/* ========================= */}
            {/* ENCABEZADO */}
            {/* ========================= */}

            <div className="dash-hero mb-4">
                <div className="dash-hero-texto">
                    <span className="dash-eyebrow">Seguridad · Catálogos</span>
                    <h2 className="dash-titulo">Guardias</h2>
                    <div className="dash-contexto">
                        <span>
                            <FaUserShield /> Administración de guardias de seguridad
                        </span>
                    </div>
                </div>

                <div className="rq-hero-lado">
                    <div className="nr-hero-total">
                        <span>Guardias activos</span>
                        <strong>{cargando ? "—" : guardias.length.toLocaleString("es-MX")}</strong>
                    </div>

                    <div className="d-flex gap-2 flex-wrap justify-content-end">
                        <button
                            type="button"
                            className="btn btn-light dash-btn-hero"
                            onClick={() => cargarGuardias()}
                            disabled={cargando}
                        >
                            <FaSyncAlt className={cargando ? "pq-girando" : ""} />
                            Actualizar
                        </button>

                        <button
                            type="button"
                            className="btn btn-light dash-btn-hero"
                            onClick={abrirNuevo}
                        >
                            <FaPlus /> Nuevo guardia
                        </button>
                    </div>
                </div>
            </div>

            {/* ========================= */}
            {/* FILTRO RÁPIDO */}
            {/* ========================= */}

            <div className="row g-3 mb-4">
                {FILTROS.map((f) => (
                    <div className="col-12 col-md-4" key={f.valor}>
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
                                    {cargando ? "—" : guardias.filter(f.cumple).length.toLocaleString("es-MX")}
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
                                placeholder="Nombre o número de empleado..."
                                value={busqueda}
                                onChange={(e) => setBusqueda(e.target.value)}
                                aria-label="Buscar guardia"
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
                        Mostrando <strong>{guardiasFiltrados.length.toLocaleString("es-MX")}</strong> de{" "}
                        <strong>{guardias.length.toLocaleString("es-MX")}</strong>
                    </span>
                </div>

                <DataTable
                    columns={columnas}
                    data={guardiasFiltrados}
                    progressPending={cargando}
                    progressComponent={
                        <div className="dash-vacio">
                            <div className="spinner-border text-primary" role="status" />
                            <span>Cargando guardias…</span>
                        </div>
                    }
                    defaultSortFieldId="nombre"
                    pagination
                    paginationPerPage={10}
                    paginationRowsPerPageOptions={[10, 25, 50]}
                    paginationComponentOptions={paginacionEs}
                    highlightOnHover
                    responsive
                    persistTableHead
                    customStyles={estilosTabla}
                    noDataComponent={
                        <div className="dash-vacio">
                            <FaUserShield />
                            <span>
                                {guardias.length
                                    ? "Ningún guardia coincide con los filtros."
                                    : "No hay guardias registrados."}
                            </span>
                            {hayFiltros ? (
                                <button
                                    type="button"
                                    className="btn btn-sm btn-outline-primary"
                                    onClick={limpiarFiltros}
                                >
                                    Limpiar filtros
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    className="btn btn-sm btn-primary"
                                    onClick={abrirNuevo}
                                >
                                    <FaPlus className="me-1" /> Registrar guardia
                                </button>
                            )}
                        </div>
                    }
                />
            </div>

            {/* ========================= */}
            {/* FORMULARIO (ALTA / EDICIÓN) */}
            {/* ========================= */}

            {mostrarFormulario && (
                <div
                    className="modal fade show rd-modal"
                    style={{ display: "block" }}
                    tabIndex="-1"
                    role="dialog"
                    aria-modal="true"
                    onClick={() => !guardando && limpiarFormulario()}
                >
                    <div
                        className="modal-dialog modal-dialog-centered"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <form className="modal-content" onSubmit={guardarGuardia} noValidate>

                            <div className="modal-header rd-modal-header pq-modal-header">
                                <span className="nc-form-icono">
                                    {idEditar ? <FaEdit /> : <FaUserShield />}
                                </span>
                                <div className="pq-modal-titulo">
                                    <h5 className="modal-title mb-0">
                                        {idEditar ? "Editar guardia" : "Registrar guardia"}
                                    </h5>
                                    <div className="rd-modal-sub">
                                        {idEditar
                                            ? `Actualiza los datos de ${nombreCompleto(formulario) || "el guardia"}.`
                                            : "Captura los datos del nuevo guardia de seguridad."}
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    className="btn-close"
                                    aria-label="Cerrar"
                                    onClick={limpiarFormulario}
                                    disabled={guardando}
                                />
                            </div>

                            <div className="modal-body">
                                {error && (
                                    <div className="alert alert-danger d-flex align-items-center gap-2 py-2" role="alert">
                                        <FaExclamationTriangle /> {error}
                                    </div>
                                )}

                                <div className="row g-3">
                                    <div className="col-md-6">
                                        <label className="form-label" htmlFor="gd-nombre">
                                            Nombre <span className="text-danger">*</span>
                                        </label>
                                        <input
                                            id="gd-nombre"
                                            ref={primerCampoRef}
                                            className="form-control"
                                            name="nombre"
                                            value={formulario.nombre}
                                            onChange={manejarCambio}
                                            placeholder="Ej. Juan"
                                            maxLength={100}
                                            required
                                        />
                                    </div>

                                    <div className="col-md-6">
                                        <label className="form-label" htmlFor="gd-apellidos">
                                            Apellidos <span className="text-danger">*</span>
                                        </label>
                                        <input
                                            id="gd-apellidos"
                                            className="form-control"
                                            name="apellidos"
                                            value={formulario.apellidos}
                                            onChange={manejarCambio}
                                            placeholder="Ej. Pérez López"
                                            maxLength={150}
                                            required
                                        />
                                    </div>

                                    <div className="col-12">
                                        <label className="form-label" htmlFor="gd-empleado">
                                            Número de empleado
                                        </label>
                                        <input
                                            id="gd-empleado"
                                            className="form-control"
                                            name="noEmpleado"
                                            value={formulario.noEmpleado}
                                            onChange={manejarCambio}
                                            placeholder="Obligatorio si el guardia tiene acceso al sistema"
                                            maxLength={30}
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="modal-footer">
                                <button
                                    type="button"
                                    className="btn btn-secondary"
                                    onClick={limpiarFormulario}
                                    disabled={guardando}
                                >
                                    Cancelar
                                </button>
                                <button type="submit" className="btn btn-success" disabled={guardando}>
                                    {guardando ? (
                                        <span className="spinner-border spinner-border-sm me-2" role="status" />
                                    ) : (
                                        <FaSave className="me-2" />
                                    )}
                                    {idEditar ? "Guardar cambios" : "Guardar"}
                                </button>
                            </div>

                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
