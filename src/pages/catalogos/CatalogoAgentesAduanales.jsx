import { useEffect, useState } from "react";
import api from "../../services/api";
import Swal from "sweetalert2";
import DataTable from "../../components/DataTable";
import {
    FaUserTie,
    FaPlus,
    FaEdit,
    FaSave,
    FaTimes,
    FaTrashAlt,
    FaIdBadge
} from "react-icons/fa";

// Catálogo dbo.prospectosAgentesAduanalesOcaso: a qué agente aduanal pertenece cada patente.
// El borrado es lógico (eliminado = 1).
const ENDPOINT = "/catalogos/agentes-aduanales";

const FORM_VACIO = {
    id: null,
    patente: "",
    agenteAduanal: ""
};

const inicial = (texto) => (texto || "?").trim().charAt(0).toUpperCase();

// Mensaje del API ({ success, message }) o uno genérico
const mensajeError = (error, generico) => error.response?.data?.message || generico;

const escaparHtml = (texto) =>
    String(texto ?? "").replace(/[&<>"']/g, (c) => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    }[c]));

function CatalogoAgentesAduanales() {

    const [agentes, setAgentes] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [form, setForm] = useState(FORM_VACIO);
    const [guardando, setGuardando] = useState(false);

    const obtenerAgentes = async () => {
        try {
            const res = await api.get(ENDPOINT);
            setAgentes(Array.isArray(res.data) ? res.data : []);
        } catch (error) {
            console.error("Error cargando agentes aduanales", error);
            Swal.fire({
                icon: "error",
                title: "Error",
                text: mensajeError(error, "No se pudieron cargar los agentes aduanales")
            });
        } finally {
            setCargando(false);
        }
    };

    useEffect(() => {
        obtenerAgentes();
    }, []);

    const editando = Boolean(form.id);
    const formularioValido = form.patente.trim() !== "" && form.agenteAduanal.trim() !== "";

    // =========================
    // GUARDAR (insert / update)
    // =========================

    const guardarAgente = async () => {

        if (!formularioValido || guardando) return;

        const payload = {
            patente: form.patente.trim(),
            agenteAduanal: form.agenteAduanal.trim()
        };

        setGuardando(true);

        try {

            if (editando) {
                await api.put(`${ENDPOINT}/${form.id}`, payload);
            } else {
                await api.post(ENDPOINT, payload);
            }

            Swal.fire({
                icon: "success",
                title: editando ? "Agente actualizado" : "Agente agregado",
                timer: 1500,
                showConfirmButton: false
            });

            setForm(FORM_VACIO);
            obtenerAgentes();

        } catch (error) {

            console.error(error);
            Swal.fire({
                icon: "error",
                title: "No se pudo guardar",
                text: mensajeError(error, "Error al guardar el agente aduanal")
            });

        } finally {
            setGuardando(false);
        }

    };

    const editarAgente = (agente) => {

        setForm({
            id: agente.id,
            patente: agente.patente,
            agenteAduanal: agente.agenteAduanal
        });

        // En pantallas chicas el formulario queda arriba: lo llevamos a la vista
        window.scrollTo({ top: 0, behavior: "smooth" });

    };

    const cancelarEdicion = () => setForm(FORM_VACIO);

    // =========================
    // ELIMINAR (borrado lógico)
    // =========================

    const eliminarAgente = async (agente) => {

        const confirmacion = await Swal.fire({
            icon: "warning",
            title: "Eliminar agente aduanal",
            html: `¿Eliminar la patente <strong>${escaparHtml(agente.patente)}</strong>?<br/>
                   <small>${escaparHtml(agente.agenteAduanal)}</small>`,
            showCancelButton: true,
            confirmButtonText: "Eliminar",
            cancelButtonText: "Cancelar",
            confirmButtonColor: "#dc3545"
        });

        if (!confirmacion.isConfirmed) return;

        try {

            await api.delete(`${ENDPOINT}/${agente.id}`);

            if (form.id === agente.id) setForm(FORM_VACIO);

            Swal.fire({
                icon: "success",
                title: "Agente eliminado",
                timer: 1500,
                showConfirmButton: false
            });

            obtenerAgentes();

        } catch (error) {

            console.error(error);
            Swal.fire({
                icon: "error",
                title: "No se pudo eliminar",
                text: mensajeError(error, "Error al eliminar el agente aduanal")
            });

        }

    };

    const columns = [
        {
            header: "Patente",
            width: 140,
            render: (row) => <span className="cliente-rfc">{row.patente}</span>
        },
        {
            header: "Agente aduanal",
            render: (row) => (
                <div className={`cliente-nombre ${form.id === row.id ? "ce-editando" : ""}`}>
                    <span className="cliente-avatar">{inicial(row.agenteAduanal)}</span>
                    <span className="text-break">{row.agenteAduanal}</span>
                </div>
            )
        },
        {
            header: "Acciones",
            align: "end",
            render: (row) => (
                <div className="docs-acciones">
                    <button
                        className="btn btn-sm btn-outline-primary explorador-btn-icono"
                        title="Editar"
                        aria-label="Editar agente aduanal"
                        onClick={() => editarAgente(row)}
                    >
                        <FaEdit />
                    </button>

                    <button
                        className="btn btn-sm btn-outline-danger explorador-btn-icono"
                        title="Eliminar"
                        aria-label="Eliminar agente aduanal"
                        onClick={() => eliminarAgente(row)}
                    >
                        <FaTrashAlt />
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
                    <h2 className="dash-titulo">Agentes aduanales</h2>
                    <div className="dash-contexto">
                        <span>
                            <FaUserTie /> {agentes.length.toLocaleString("es-MX")}{" "}
                            {agentes.length === 1 ? "patente registrada" : "patentes registradas"}
                        </span>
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
                                    {editando ? "Editar agente aduanal" : "Nuevo agente aduanal"}
                                </h3>
                                <div className="nc-form-sub text-truncate">
                                    {editando
                                        ? `Patente ${form.patente || ""}`
                                        : "Registra a qué agente pertenece una patente"}
                                </div>
                            </div>
                        </div>

                        <form
                            className="nc-form-cuerpo"
                            onSubmit={(e) => { e.preventDefault(); guardarAgente(); }}
                        >

                            <label className="form-label" htmlFor="aa-patente">Patente</label>
                            <div className="nr-input-icono mb-3">
                                <FaIdBadge />
                                <input
                                    id="aa-patente"
                                    className="form-control"
                                    placeholder="Ej. 1029"
                                    maxLength={50}
                                    autoComplete="off"
                                    value={form.patente}
                                    onChange={(e) => setForm({ ...form, patente: e.target.value })}
                                />
                            </div>

                            <label className="form-label" htmlFor="aa-agente">Agente aduanal</label>
                            <div className="nr-input-icono">
                                <FaUserTie />
                                <input
                                    id="aa-agente"
                                    className="form-control"
                                    placeholder="Nombre completo del agente"
                                    maxLength={500}
                                    autoComplete="off"
                                    value={form.agenteAduanal}
                                    onChange={(e) => setForm({ ...form, agenteAduanal: e.target.value })}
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
                                    <FaTimes /> Cancelar
                                </button>
                            ) : (
                                <span />
                            )}

                            <button
                                type="button"
                                className="btn btn-primary np-btn"
                                onClick={guardarAgente}
                                disabled={!formularioValido || guardando}
                            >
                                <FaSave /> {editando ? "Actualizar" : "Guardar"}
                            </button>
                        </div>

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
                                <span>Cargando agentes aduanales…</span>
                            </div>
                        ) : (
                            <DataTable
                                data={agentes}
                                columns={columns}
                                placeholder="Buscar patente o agente..."
                                vacio="No hay agentes aduanales registrados."
                            />
                        )}

                    </div>
                </div>

            </div>

        </div>

    );

}

export default CatalogoAgentesAduanales;
