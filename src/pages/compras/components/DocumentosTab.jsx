
import { useState } from "react";
import { FaEye, FaFileAlt, FaFileInvoiceDollar, FaUpload } from "react-icons/fa";
import {
    verDocumentoRequisicion,
    agregarDocumentoRequisicion
} from "../../../services/api";
import { alertaAviso, alertaError, alertaExito, mensajeDeError } from "../../../utils/alertas";

function DocumentosTab({
    documentos = [],
    idRequisicion,
    onDocumentoSubido
}) {
    const [documentoUrl, setDocumentoUrl] = useState(null);
    const [nombreDocumento, setNombreDocumento] = useState("");

    const [archivo, setArchivo] = useState(null);
    const [comentario, setComentario] = useState("");
    const [subiendo, setSubiendo] = useState(false);

    const verDocumento = async (doc) => {
        try {
            const response = await verDocumentoRequisicion(doc.id);

            const blob = new Blob(
                [response.data],
                { type: response.headers["content-type"] }
            );

            const url = window.URL.createObjectURL(blob);

            setDocumentoUrl(url);
            setNombreDocumento(doc.nombreDocumento);
        } catch (error) {
            console.error(error);
            alertaError("Documento no disponible", "No fue posible abrir el documento.");
        }
    };

    const subirDocumento = async () => {
        if (!archivo) {
            alertaAviso("Falta el archivo", "Selecciona un archivo.");
            return;
        }

        try {
            setSubiendo(true);

            await agregarDocumentoRequisicion(
                idRequisicion,
                archivo,
                comentario
            );

            alertaExito("Cotización cargada", "La cotización se cargó correctamente.");

            setArchivo(null);
            setComentario("");

            document.getElementById("archivoCotizacion").value = "";

            await onDocumentoSubido();

        } catch (error) {
            console.error(error);

            alertaError(
                "No fue posible subir la cotización",
                mensajeDeError(error, "Intenta de nuevo en unos momentos.")
            );
        } finally {
            setSubiendo(false);
        }
    };

    const cerrarVisor = () => {
        window.URL.revokeObjectURL(documentoUrl);
        setDocumentoUrl(null);
        setNombreDocumento("");
    };

    return (
        <div className="dash-panel nc-form p-0 overflow-hidden mb-4">

            <div className="nc-form-header">
                <span className="nc-form-icono"><FaFileInvoiceDollar /></span>
                <div>
                    <h3 className="nc-form-titulo">Cotizaciones / Documentos</h3>
                    <div className="nc-form-sub">
                        {documentos.length} {documentos.length === 1 ? "documento adjunto" : "documentos adjuntos"}
                    </div>
                </div>
            </div>

            {/* CARGAR COTIZACIÓN */}
            <div className="pv-carga rq-carga">

                <div className="pv-carga-titulo">
                    <FaUpload /> Subir nueva cotización
                </div>

                <div className="row g-3 align-items-end">

                    <div className="col-md-5">
                        <label className="form-label">Archivo</label>
                        <input
                            id="archivoCotizacion"
                            type="file"
                            className="form-control"
                            accept=".pdf,.xlsx,.xls,.jpg,.jpeg,.png"
                            onChange={(e) =>
                                setArchivo(e.target.files[0] || null)
                            }
                        />
                    </div>

                    <div className="col-md-5">
                        <label className="form-label">
                            Comentario <span className="oc-opcional">(opcional)</span>
                        </label>
                        <input
                            type="text"
                            className="form-control"
                            placeholder="Ej. Cotización proveedor ABC"
                            value={comentario}
                            onChange={(e) =>
                                setComentario(e.target.value)
                            }
                        />
                    </div>

                    <div className="col-md-2 d-grid">
                        <button
                            type="button"
                            className="btn btn-primary np-btn"
                            onClick={subirDocumento}
                            disabled={subiendo || !archivo}
                        >
                            {subiendo ? (
                                <>
                                    <span className="spinner-border spinner-border-sm me-2"></span>
                                    Subiendo...
                                </>
                            ) : (
                                <><FaUpload /> Subir</>
                            )}
                        </button>
                    </div>

                </div>
            </div>

            {/* DOCUMENTOS EXISTENTES */}
            <div className="table-responsive">

                <table className="table align-middle docs-tabla mb-0">

                    <thead>
                        <tr>
                            <th>Archivo</th>
                            <th>Comentario</th>
                            <th style={{ width: 120 }}>Fecha</th>
                            <th>Usuario</th>
                            <th className="text-end" style={{ width: 100 }}>Acción</th>
                        </tr>
                    </thead>

                    <tbody>

                        {documentos.length === 0 ? (
                            <tr>
                                <td colSpan="5" className="text-center text-muted py-4">
                                    No hay documentos adjuntos.
                                </td>
                            </tr>
                        ) : (
                            documentos.map((doc) => (
                                <tr key={doc.id}>

                                    <td>
                                        <span className="rq-doc">
                                            <span className="rq-doc-icono"><FaFileAlt /></span>
                                            <span className="fw-semibold text-break">{doc.nombreDocumento}</span>
                                        </span>
                                    </td>

                                    <td>
                                        {doc.comentario || <span className="text-muted">—</span>}
                                    </td>

                                    <td className="nr-monto">
                                        {doc.fechaCarga
                                            ? new Date(doc.fechaCarga)
                                                .toLocaleDateString("es-MX")
                                            : "--"}
                                    </td>

                                    <td>
                                        {doc.usuario || <span className="text-muted">—</span>}
                                    </td>

                                    <td className="text-end">
                                        <button
                                            type="button"
                                            className="btn btn-outline-primary btn-sm"
                                            onClick={() => verDocumento(doc)}
                                        >
                                            <FaEye className="me-1" />
                                            Ver
                                        </button>
                                    </td>

                                </tr>
                            ))
                        )}

                    </tbody>

                </table>
            </div>

            {/* VISOR */}
            {documentoUrl && (
                <div
                    className="modal fade show rd-modal"
                    style={{ display: "block" }}
                >
                    <div className="modal-dialog modal-xl modal-dialog-centered">
                        <div className="modal-content">

                            <div className="modal-header rd-modal-header">
                                <h5 className="modal-title text-break">
                                    <FaFileAlt className="me-2 text-primary" />
                                    {nombreDocumento}
                                </h5>

                                <button
                                    type="button"
                                    className="btn-close"
                                    onClick={cerrarVisor}
                                />
                            </div>

                            <div
                                className="modal-body p-0"
                                style={{ height: "80vh" }}
                            >
                                <iframe
                                    src={documentoUrl}
                                    title={nombreDocumento}
                                    width="100%"
                                    height="100%"
                                    style={{ border: "none" }}
                                />
                            </div>

                        </div>
                    </div>
                </div>
            )}

        </div>
    );
}

export default DocumentosTab;
