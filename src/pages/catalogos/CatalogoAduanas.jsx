import { useEffect, useMemo, useState } from "react";
import api from "../../services/api";
import Swal from "sweetalert2";
import DataTable from "../../components/DataTable";
import {
    FaWarehouse,
    FaPlus,
    FaEdit,
    FaSave,
    FaTimes,
    FaHashtag,
    FaLink,
    FaUnlink,
    FaUserTie,
    FaInfoCircle
} from "react-icons/fa";

// Catálogo dbo.prospectosAduanasOcaso. Cada aduana se liga con uno o varios agentes
// aduanales (dbo.prospectosAduanaAgenteOcaso); de ahí sale la patente de la carta encomienda.
// Formato: [{ id, seccion, nombreAduana, agentes: [{ id, idAgente, patente, agenteAduanal }] }]
const ENDPOINT = "/catalogos/aduanas";
const ENDPOINT_AGENTES = "/catalogos/agentes-aduanales";

const FORM_VACIO = {
    id: null,
    seccion: "",
    nombreAduana: ""
};

const inicial = (texto) => (texto || "?").trim().charAt(0).toUpperCase();

// Mensaje del API ({ success, message }) o uno genérico
const mensajeError = (error, generico) => error.response?.data?.message || generico;

const escaparHtml = (texto) =>
    String(texto ?? "").replace(/[&<>"']/g, (c) => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    }[c]));

const toastExito = (titulo) =>
    Swal.fire({ icon: "success", title: titulo, timer: 1400, showConfirmButton: false });

const alertaError = (titulo, error, generico) => {
    console.error(error);
    Swal.fire({ icon: "error", title: titulo, text: mensajeError(error, generico) });
};

function CatalogoAduanas() {

    const [aduanas, setAduanas] = useState([]);
    const [agentes, setAgentes] = useState([]);
    const [cargando, setCargando] = useState(true);

    const [form, setForm] = useState(FORM_VACIO);
    const [guardando, setGuardando] = useState(false);

    const [agenteALigar, setAgenteALigar] = useState("");
    const [ligando, setLigando] = useState(false);

    // =========================
    // CARGA
    // =========================

    const obtenerAduanas = async () => {
        try {
            const res = await api.get(ENDPOINT);
            setAduanas(Array.isArray(res.data) ? res.data : []);
        } catch (error) {
            alertaError("Error", error, "No se pudieron cargar las aduanas");
        }
    };

    const obtenerAgentes = async () => {
        try {
            const res = await api.get(ENDPOINT_AGENTES);
            setAgentes(Array.isArray(res.data) ? res.data : []);
        } catch (error) {
            console.error("Error cargando agentes aduanales", error);
        }
    };

    useEffect(() => {
        Promise.all([obtenerAduanas(), obtenerAgentes()]).finally(() => setCargando(false));
    }, []);

    // Reemplaza una aduana en la lista con la versión que regresa el API
    const actualizarEnLista = (aduana) =>
        setAduanas(prev => prev.map(a => (a.id === aduana.id ? aduana : a)));

    const editando = Boolean(form.id);
    const formularioValido = form.nombreAduana.trim() !== "";

    // Aduana en edición (con sus agentes al día) y agentes que aún se le pueden ligar
    const aduanaActual = aduanas.find(a => a.id === form.id);
    const agentesLigados = aduanaActual?.agentes ?? [];
    const agentesDisponibles = agentes.filter(ag => !agentesLigados.some(l => l.idAgente === ag.id));

    // =========================
    // GUARDAR ADUANA (insert / update)
    // =========================

    const guardarAduana = async () => {

        if (!formularioValido || guardando) return;

        const payload = {
            seccion: form.seccion.trim() || null,
            nombreAduana: form.nombreAduana.trim()
        };

        setGuardando(true);

        try {

            if (editando) {
                const res = await api.put(`${ENDPOINT}/${form.id}`, payload);
                actualizarEnLista(res.data);
                toastExito("Aduana actualizada");
            } else {
                // Al crearla se queda en edición para ligarle sus agentes
                const res = await api.post(ENDPOINT, payload);
                setAduanas(prev => [...prev, res.data]);
                setForm({ id: res.data.id, seccion: res.data.seccion ?? "", nombreAduana: res.data.nombreAduana });
                toastExito("Aduana agregada. Ahora liga sus agentes aduanales.");
            }

        } catch (error) {
            alertaError("No se pudo guardar", error, "Error al guardar la aduana");
        } finally {
            setGuardando(false);
        }

    };

    const editarAduana = (aduana) => {

        setForm({
            id: aduana.id,
            seccion: aduana.seccion ?? "",
            nombreAduana: aduana.nombreAduana
        });
        setAgenteALigar("");

        // En pantallas chicas el formulario queda arriba: lo llevamos a la vista
        window.scrollTo({ top: 0, behavior: "smooth" });

    };

    const cancelarEdicion = () => {
        setForm(FORM_VACIO);
        setAgenteALigar("");
    };

    // =========================
    // LIGAR / DESLIGAR AGENTES
    // =========================

    const ligarAgente = async () => {

        if (!editando || !agenteALigar || ligando) return;

        setLigando(true);

        try {
            const res = await api.post(`${ENDPOINT}/${form.id}/agentes`, { idAgente: Number(agenteALigar) });
            actualizarEnLista(res.data);
            setAgenteALigar("");
        } catch (error) {
            alertaError("No se pudo ligar", error, "Error al ligar el agente aduanal");
        } finally {
            setLigando(false);
        }

    };

    const desligarAgente = async (agente) => {

        const confirmacion = await Swal.fire({
            icon: "warning",
            title: "Quitar agente",
            html: `¿Quitar la patente <strong>${escaparHtml(agente.patente)}</strong>
                   (${escaparHtml(agente.agenteAduanal)}) de la aduana
                   <strong>${escaparHtml(form.nombreAduana)}</strong>?`,
            showCancelButton: true,
            confirmButtonText: "Quitar",
            cancelButtonText: "Cancelar",
            confirmButtonColor: "#dc3545"
        });

        if (!confirmacion.isConfirmed) return;

        try {
            const res = await api.delete(`${ENDPOINT}/${form.id}/agentes/${agente.idAgente}`);
            actualizarEnLista(res.data);
        } catch (error) {
            alertaError("No se pudo quitar", error, "Error al quitar el agente aduanal");
        }

    };

    // =========================
    // TABLA
    // =========================

    // Texto extra para que el buscador encuentre por patente o agente
    const filas = useMemo(
        () => aduanas.map(a => ({
            ...a,
            agentesTexto: a.agentes.map(ag => `${ag.patente} ${ag.agenteAduanal}`).join(" ")
        })),
        [aduanas]
    );

    const sinAgentes = aduanas.filter(a => a.agentes.length === 0).length;

    const columns = [
        {
            header: "Aduana",
            render: (row) => (
                <div className={`cliente-nombre ${form.id === row.id ? "ce-editando" : ""}`}>
                    <span className="cliente-avatar">{inicial(row.nombreAduana)}</span>
                    <span className="text-break">{row.nombreAduana}</span>
                </div>
            )
        },
        {
            header: "Sección",
            width: 110,
            render: (row) => (
                row.seccion
                    ? <span className="cliente-rfc">{row.seccion}</span>
                    : <span className="text-muted">—</span>
            )
        },
        {
            header: "Agentes / patentes",
            render: (row) => (
                row.agentes.length > 0 ? (
                    <div className="ca-chips">
                        {row.agentes.map(ag => (
                            <span key={ag.id} className="ca-chip" title={ag.agenteAduanal}>
                                {ag.patente}
                            </span>
                        ))}
                    </div>
                ) : (
                    <span className="estatus-pastilla rd-estado-na">
                        <span className="estatus-punto" />Sin agente
                    </span>
                )
            )
        },
        {
            header: "Acciones",
            align: "end",
            render: (row) => (
                <div className="docs-acciones">
                    <button
                        className="btn btn-sm btn-outline-primary explorador-btn-icono"
                        title="Editar y ligar agentes"
                        aria-label="Editar aduana"
                        onClick={() => editarAduana(row)}
                    >
                        <FaEdit />
                    </button>
                </div>
            )
        }
    ];

    return (

        <div className="container-fluid dash">

            {/* ========================= */}
            {/* ENCABEZADO */}
            {/* ========================= */}

            <div className="dash-hero mb-4">
                <div className="dash-hero-texto">
                    <span className="dash-eyebrow">Catálogos</span>
                    <h2 className="dash-titulo">Aduanas</h2>
                    <div className="dash-contexto">
                        <span>
                            <FaWarehouse /> {aduanas.length.toLocaleString("es-MX")}{" "}
                            {aduanas.length === 1 ? "aduana registrada" : "aduanas registradas"}
                        </span>
                        {sinAgentes > 0 && (
                            <span>
                                <FaInfoCircle /> {sinAgentes} sin agente aduanal
                            </span>
                        )}
                    </div>
                </div>
            </div>

            <div className="row g-4 mb-4">

                {/* ========================= */}
                {/* FORMULARIO */}
                {/* ========================= */}

                <div className="col-12 col-xl-4">
                    <div className={`dash-panel nc-form p-0 overflow-hidden cd-form ${editando ? "cd-form-editando" : ""}`}>

                        <div className="nc-form-header">
                            <span className="nc-form-icono">{editando ? <FaEdit /> : <FaPlus />}</span>
                            <div style={{ minWidth: 0 }}>
                                <h3 className="nc-form-titulo">
                                    {editando ? "Editar aduana" : "Nueva aduana"}
                                </h3>
                                <div className="nc-form-sub text-truncate">
                                    {editando
                                        ? form.nombreAduana || "Aduana seleccionada"
                                        : "Agrega una aduana y después liga sus agentes"}
                                </div>
                            </div>
                        </div>

                        <form
                            className="nc-form-cuerpo"
                            onSubmit={(e) => { e.preventDefault(); guardarAduana(); }}
                        >

                            <label className="form-label" htmlFor="ca-seccion">Sección</label>
                            <div className="nr-input-icono mb-3">
                                <FaHashtag />
                                <input
                                    id="ca-seccion"
                                    className="form-control"
                                    placeholder="Ej. 070"
                                    autoComplete="off"
                                    value={form.seccion}
                                    onChange={(e) => setForm({ ...form, seccion: e.target.value })}
                                />
                            </div>

                            <label className="form-label" htmlFor="ca-nombre">Nombre de la aduana</label>
                            <div className="nr-input-icono">
                                <FaWarehouse />
                                <input
                                    id="ca-nombre"
                                    className="form-control"
                                    placeholder="Ej. Ciudad Juárez, Chihuahua"
                                    autoComplete="off"
                                    value={form.nombreAduana}
                                    onChange={(e) => setForm({ ...form, nombreAduana: e.target.value })}
                                />
                            </div>

                            {/* Permite guardar con Enter */}
                            <button type="submit" hidden aria-hidden="true" tabIndex={-1} />

                        </form>

                        <div className="nc-pie">
                            {editando ? (
                                <button
                                    type="button"
                                    className="btn btn-outline-secondary np-btn"
                                    onClick={cancelarEdicion}
                                >
                                    <FaTimes /> {agentesLigados.length > 0 ? "Cerrar" : "Cancelar"}
                                </button>
                            ) : (
                                <span />
                            )}

                            <button
                                type="button"
                                className="btn btn-primary np-btn"
                                onClick={guardarAduana}
                                disabled={!formularioValido || guardando}
                            >
                                <FaSave /> {editando ? "Actualizar" : "Guardar"}
                            </button>
                        </div>

                        {/* ========================= */}
                        {/* AGENTES LIGADOS (solo al editar) */}
                        {/* ========================= */}

                        {editando && (
                            <div className="ca-agentes">

                                <div className="ca-agentes-titulo">
                                    <FaUserTie /> Agentes aduanales de esta aduana
                                </div>

                                {agentesLigados.length === 0 ? (
                                    <div className="ca-agentes-vacio">
                                        Aún no tiene agentes. Sin agente no aparecerá al generar la carta encomienda.
                                    </div>
                                ) : (
                                    <ul className="ca-agentes-lista">
                                        {agentesLigados.map(ag => (
                                            <li key={ag.id}>
                                                <span className="ca-chip">{ag.patente}</span>
                                                <span className="ca-agente-nombre">{ag.agenteAduanal}</span>
                                                <button
                                                    type="button"
                                                    className="btn btn-sm btn-outline-danger explorador-btn-icono"
                                                    title="Quitar agente"
                                                    aria-label={`Quitar patente ${ag.patente}`}
                                                    onClick={() => desligarAgente(ag)}
                                                >
                                                    <FaUnlink />
                                                </button>
                                            </li>
                                        ))}
                                    </ul>
                                )}

                                {agentes.length === 0 ? (
                                    <div className="ca-agentes-vacio">
                                        No hay agentes registrados. Agrégalos en Catálogos → Agentes aduanales.
                                    </div>
                                ) : agentesDisponibles.length > 0 && (
                                    <div className="ca-ligar">
                                        <select
                                            className="form-select"
                                            value={agenteALigar}
                                            onChange={(e) => setAgenteALigar(e.target.value)}
                                            aria-label="Agente aduanal a ligar"
                                        >
                                            <option value="">Selecciona un agente…</option>
                                            {agentesDisponibles.map(ag => (
                                                <option key={ag.id} value={ag.id}>
                                                    {ag.patente} — {ag.agenteAduanal}
                                                </option>
                                            ))}
                                        </select>
                                        <button
                                            type="button"
                                            className="btn btn-primary np-btn"
                                            onClick={ligarAgente}
                                            disabled={!agenteALigar || ligando}
                                        >
                                            <FaLink /> Ligar
                                        </button>
                                    </div>
                                )}

                            </div>
                        )}

                    </div>
                </div>

                {/* ========================= */}
                {/* LISTADO */}
                {/* ========================= */}

                <div className="col-12 col-xl-8">
                    <div className="dash-panel p-0 overflow-hidden">

                        {cargando ? (
                            <div className="dash-vacio">
                                <div className="spinner-border text-primary" role="status" />
                                <span>Cargando aduanas…</span>
                            </div>
                        ) : (
                            <DataTable
                                data={filas}
                                columns={columns}
                                placeholder="Buscar aduana, sección, patente o agente..."
                                vacio="No hay aduanas registradas."
                            />
                        )}

                    </div>
                </div>

            </div>

        </div>

    );

}

export default CatalogoAduanas;
