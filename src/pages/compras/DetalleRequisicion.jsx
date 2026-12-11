import { useEffect, useState } from "react";
import { useParams, useLocation } from "react-router-dom";
import {
    FaBoxOpen,
    FaBuilding,
    FaCalendarAlt,
    FaCheckCircle,
    FaExclamationTriangle,
    FaFileInvoiceDollar,
    FaInfoCircle,
    FaPen,
    FaRoute,
    FaUser
} from "react-icons/fa";
import { obtenerDetalleRequisicion } from "../../services/api";

import GeneralTab from "./components/GeneralTab";
import ProductosTab from "./components/ProductosTab";
import AprobacionTab from "./components/AprobacionTab";
import Workflow from "./components/Workflow";
import DocumentosTab from "./components/DocumentosTab";
import EditarRequisicion from "./components/EditarRequisicion";

// Color de la pastilla según el texto del estatus
const claseEstatusRequisicion = (estatus = "") => {
    const texto = estatus.toLowerCase();

    if (texto.includes("rechaz")) return "dash-tono-danger";
    if (texto.includes("cancel") || texto.includes("baja")) return "dash-tono-secondary";
    if (texto.includes("parcial") || texto.includes("pendiente")) return "dash-tono-warning";
    if (texto.includes("comprar")) return "dash-tono-purple";
    if (texto.includes("entreg") || texto.includes("aprob") || texto.includes("lista")) return "dash-tono-success";

    return "dash-tono-info";
};

const formatoMonto = (valor) =>
    Number(valor || 0).toLocaleString("es-MX", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });

function DetalleRequisicion() {

    const { id } = useParams();
    const location = useLocation();

    const [editando, setEditando] = useState(
        location.state?.modoEdicion === true
    );

    const [detalle, setDetalle] = useState(null);
    const [tab, setTab] = useState("general");

    useEffect(() => {
        cargar();
    }, [id]);

    const cargar = async () => {
        try {
            const { data } = await obtenerDetalleRequisicion(id);
            setDetalle(data);
        } catch (error) {
            console.error("Error al cargar requisición:", error);
        }
    };

    if (!detalle) {
        return (
            <div className="container-fluid dash fade-in">
                <div className="dash-panel er-cargando mb-4">
                    <div className="spinner-border text-primary"></div>
                    <p>Cargando requisición...</p>
                </div>
            </div>
        );
    }

    const general = detalle.general;
    const productos = detalle.productos || [];
    const documentos = detalle.documentos || [];

    const fecha = general.fechaRequisicion
        ? new Date(general.fechaRequisicion).toLocaleDateString("es-MX")
        : null;

    const pestanas = [
        { clave: "general", texto: "General", icono: <FaInfoCircle /> },
        { clave: "productos", texto: "Productos", icono: <FaBoxOpen />, cuenta: productos.length },
        { clave: "documentos", texto: "Cotizaciones", icono: <FaFileInvoiceDollar />, cuenta: documentos.length },
        { clave: "aprobacion", texto: "Aprobación", icono: <FaCheckCircle /> }
    ];

    return (
        <div className="container-fluid dash fade-in">

            {editando ? (
                <EditarRequisicion
                    detalle={detalle}
                    onCancelar={() => setEditando(false)}
                    onGuardado={async () => {
                        await cargar();
                        setEditando(false);
                    }}
                />
            ) : (
                <>
                    {/* ========================= */}
                    {/* ENCABEZADO */}
                    {/* ========================= */}

                    <div className="dash-hero rq-hero mb-4">
                        <div className="dash-hero-texto rq-hero-texto">
                            <span className="dash-eyebrow">Compras · Requisición</span>

                            <div className="rq-hero-titulo">
                                <h2 className="dash-titulo">REQ-{general.id}</h2>
                                {general.estatus && (
                                    <span className={`estatus-pastilla rq-hero-estatus ${claseEstatusRequisicion(general.estatus)}`}>
                                        <span className="estatus-punto"></span>
                                        {general.estatus}
                                    </span>
                                )}
                                {Number(general.urgente) === 1 && (
                                    <span className="estatus-pastilla rq-hero-estatus dash-tono-danger">
                                        <FaExclamationTriangle /> Urgente
                                    </span>
                                )}
                            </div>

                            {general.descripcion && (
                                <p className="rq-hero-desc">{general.descripcion}</p>
                            )}

                            <div className="dash-contexto">
                                {general.solicitanteNombre && (
                                    <span><FaUser /> {general.solicitanteNombre}</span>
                                )}
                                {general.razonSocial && (
                                    <span><FaBuilding /> {general.razonSocial}</span>
                                )}
                                {fecha && (
                                    <span><FaCalendarAlt /> {fecha}</span>
                                )}
                            </div>
                        </div>

                        <div className="rq-hero-lado">
                            <div className="nr-hero-total">
                                <span>Total de la requisición</span>
                                <strong>${formatoMonto(general.valorTotal)}</strong>
                            </div>

                            <button
                                type="button"
                                className="btn btn-light np-btn rq-hero-editar"
                                onClick={() => setEditando(true)}
                            >
                                <FaPen /> Editar requisición
                            </button>
                        </div>
                    </div>

                    {/* ========================= */}
                    {/* SEGUIMIENTO */}
                    {/* ========================= */}

                    <div className="dash-panel nc-form p-0 overflow-hidden mb-4">
                        <div className="nc-form-header">
                            <span className="nc-form-icono"><FaRoute /></span>
                            <div>
                                <h3 className="nc-form-titulo">Seguimiento</h3>
                                <div className="nc-form-sub">Avance de la requisición desde la solicitud hasta la entrega</div>
                            </div>
                        </div>

                        <Workflow detalle={detalle} />
                    </div>

                    {/* ========================= */}
                    {/* PESTAÑAS */}
                    {/* ========================= */}

                    <div className="detalle-tabs mb-4" role="tablist">
                        {pestanas.map(p => (
                            <button
                                key={p.clave}
                                type="button"
                                role="tab"
                                aria-selected={tab === p.clave}
                                className={`detalle-tab ${tab === p.clave ? "activo" : ""}`}
                                onClick={() => setTab(p.clave)}
                            >
                                {p.icono} {p.texto}
                                {p.cuenta !== undefined && (
                                    <span className="detalle-tab-cuenta">{p.cuenta}</span>
                                )}
                            </button>
                        ))}
                    </div>

                    {tab === "general" && (
                        <GeneralTab detalle={detalle} />
                    )}

                    {tab === "productos" && (
                        <ProductosTab productos={productos} />
                    )}

                    {tab === "documentos" && (
                        <DocumentosTab
                            documentos={documentos}
                            idRequisicion={id}
                            onDocumentoSubido={cargar}
                        />
                    )}

                    {tab === "aprobacion" && (
                        <AprobacionTab aprobacion={detalle.aprobacion} />
                    )}
                </>
            )}
        </div>
    );
}

export default DetalleRequisicion;
