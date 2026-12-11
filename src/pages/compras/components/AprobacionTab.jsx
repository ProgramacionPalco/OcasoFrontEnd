import { FaCheckCircle, FaClock } from "react-icons/fa";

function AprobacionTab({ aprobacion }) {

    const fecha = aprobacion?.fecha
        ? new Date(aprobacion.fecha).toLocaleString("es-MX", {
            day: "2-digit",
            month: "long",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        })
        : null;

    return (

        <div className="dash-panel nc-form p-0 overflow-hidden mb-4">

            <div className="nc-form-header">
                <span className="nc-form-icono"><FaCheckCircle /></span>
                <div>
                    <h3 className="nc-form-titulo">Aprobación</h3>
                    <div className="nc-form-sub">Autorización de la requisición</div>
                </div>
            </div>

            <div className="nc-form-cuerpo">

                {!aprobacion ? (

                    <div className="nc-aviso nc-aviso-advertencia" role="status">
                        <FaClock />
                        <div>
                            <strong>Pendiente de aprobación</strong>
                            <span>La requisición todavía no ha sido autorizada.</span>
                        </div>
                    </div>

                ) : (

                    <>
                        <div className="nc-aviso nc-aviso-exito" role="status">
                            <FaCheckCircle />
                            <div>
                                <strong>Aprobada por {aprobacion.usuarioNombre}</strong>
                                {fecha && <span>{fecha}</span>}
                            </div>
                        </div>

                        {aprobacion.observaciones && (
                            <div className="rq-observaciones">
                                <span>Observaciones del aprobador</span>
                                <p>{aprobacion.observaciones}</p>
                            </div>
                        )}
                    </>

                )}

            </div>

        </div>

    );

}

export default AprobacionTab;
