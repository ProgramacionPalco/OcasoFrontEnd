import {
    FaAlignLeft,
    FaClipboardList,
    FaCommentAlt,
    FaTags
} from "react-icons/fa";

const Dato = ({ label, children }) => (
    <div className="pv-dato">
        <dt>{label}</dt>
        <dd>{children || <span className="pv-vacio">Sin capturar</span>}</dd>
    </div>
);

function GeneralTab({ detalle }) {

    const general = detalle.general;

    const fecha = general.fechaRequisicion
        ? new Date(general.fechaRequisicion).toLocaleDateString("es-MX", {
            day: "2-digit",
            month: "long",
            year: "numeric"
        })
        : null;

    return (

        <div className="row g-4 mb-4">

            <div className="col-lg-6">
                <div className="pv-tarjeta h-100">
                    <div className="pv-tarjeta-header">
                        <h6><FaClipboardList /> Datos de la solicitud</h6>
                    </div>
                    <dl className="pv-datos">
                        <Dato label="Empresa">{general.razonSocial}</Dato>
                        <Dato label="Departamento">{general.nombre}</Dato>
                        <Dato label="Solicitante">{general.solicitanteNombre}</Dato>
                        <Dato label="Usuario">{general.usuario}</Dato>
                        <Dato label="Fecha">{fecha}</Dato>
                    </dl>
                </div>
            </div>

            <div className="col-lg-6">
                <div className="pv-tarjeta h-100">
                    <div className="pv-tarjeta-header">
                        <h6><FaTags /> Clasificación</h6>
                    </div>
                    <dl className="pv-datos">
                        <Dato label="Categoría">{general.categoria}</Dato>
                        <Dato label="Póliza">{general.poliza}</Dato>
                        <Dato label="Estatus">{general.estatus}</Dato>
                    </dl>
                </div>
            </div>

            <div className="col-lg-6">
                <div className="pv-tarjeta h-100">
                    <div className="pv-tarjeta-header">
                        <h6><FaAlignLeft /> Descripción</h6>
                    </div>
                    <div className="rq-texto">
                        {general.descripcion || <span className="pv-vacio">Sin descripción</span>}
                    </div>
                </div>
            </div>

            <div className="col-lg-6">
                <div className="pv-tarjeta h-100">
                    <div className="pv-tarjeta-header">
                        <h6><FaCommentAlt /> Comentarios</h6>
                    </div>
                    <div className="rq-texto">
                        {general.comentarios || <span className="pv-vacio">Sin comentarios</span>}
                    </div>
                </div>
            </div>

        </div>

    );

}

export default GeneralTab;
