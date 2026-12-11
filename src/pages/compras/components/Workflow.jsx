import {
    FaFileAlt,
    FaCheckCircle,
    FaShoppingCart,
    FaBoxes,
    FaClipboardCheck
} from "react-icons/fa";

function Workflow({ detalle }) {

    const workflow = detalle.workflow;

    const pasos = [

        {
            nombre: "Solicitud",
            icono: <FaFileAlt />,
            fecha: workflow.fechaSolicitud,
            responsable: workflow.usuarioSolicitud
        },

        {
            nombre: "Aprobación",
            icono: <FaCheckCircle />,
            fecha: workflow.fechaAprobacion,
            responsable: workflow.usuarioAprobacion
        },

        {
            nombre: "Orden Compra",
            icono: <FaShoppingCart />,
            fecha: workflow.fechaOrdenCompra,
            responsable: workflow.usuarioOrdenCompra,
            numero: workflow.numeroOC
        },

        {
            nombre: "Recepción",
            icono: <FaBoxes />,
            fecha: workflow.fechaRecepcion,
            responsable: workflow.responsableRecepcion,
            estatusRecepcion: workflow.estatusRecepcion
        },

        {
            nombre: "Entregada",
            icono: <FaClipboardCheck />,
            fecha: workflow.fechaEntrega,
            responsable: workflow.responsableEntrega
        }

    ];

    const pasosConEstado = pasos.map((paso) => {

        let estado = "pendiente";

        // RECEPCIÓN
        if (paso.nombre === "Recepción") {

            if (workflow.estatusRecepcion === 3) {
                estado = "completado";
            }
            else if (workflow.estatusRecepcion === 2) {
                estado = "parcial";
            }
            else {
                estado = "pendiente";
            }
        }

        // ENTREGA
        else if (paso.nombre === "Entregada") {

            if (workflow.entregada === true) {
                estado = "completado";
            }
            else {
                estado = "pendiente";
            }
        }

        // SOLICITUD, APROBACIÓN Y OC
        else {

            if (paso.fecha) {
                estado = "completado";
            }
            else {
                estado = "pendiente";
            }
        }

        return {
            ...paso,
            estado
        };
    });

    const etiquetaEstado = {
        completado: "Completado",
        parcial: "Recepción parcial",
        pendiente: "Pendiente"
    };

    return (

        <ol className="rq-flujo">

            {pasosConEstado.map((paso, index) => (

                <li
                    key={index}
                    className={`rq-paso rq-paso-${paso.estado}`}
                >

                    <div className="rq-paso-circulo">
                        {paso.icono}
                    </div>

                    <div className="rq-paso-texto">

                        <div className="rq-paso-titulo">
                            {paso.nombre}
                        </div>

                        <span className="rq-paso-estado">
                            {etiquetaEstado[paso.estado]}
                        </span>

                        <div className="rq-paso-fecha">
                            {paso.fecha
                                ? new Date(paso.fecha).toLocaleDateString("es-MX")
                                : "--"}
                        </div>

                        {paso.responsable && (
                            <div className="rq-paso-usuario">
                                {paso.responsable}
                            </div>
                        )}

                        {paso.numero && (
                            <div className="rq-paso-oc">
                                OC: {paso.numero}
                            </div>
                        )}

                    </div>

                </li>

            ))}

        </ol>

    );

}

export default Workflow;
