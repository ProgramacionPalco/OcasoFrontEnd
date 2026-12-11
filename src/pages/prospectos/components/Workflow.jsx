import "../../../styles/Workflow.css";

import {
  FaUserPlus,
  FaFileInvoiceDollar,
  FaHourglassHalf,
  FaAddressCard,
} from "react-icons/fa";

function Workflow({ estatusHistorial }) {
  const historial = Array.isArray(estatusHistorial) ? estatusHistorial : [];

  const ordenados = [...historial].sort((a, b) => a.idEstatus - b.idEstatus);

  const prospecto = ordenados.filter(
    (x) => x.idEstatus >= 1 && x.idEstatus <= 4,
  );

  const cotizacion = ordenados.filter(
    (x) => x.idEstatus >= 5 && x.idEstatus <= 9,
  );

  const intermedio = ordenados.filter(
    (x) => x.idEstatus >= 10 && x.idEstatus <= 11,
  );

  const altas = ordenados.filter((x) => x.idEstatus == 12);

  const obtenerFechas = (historial = []) => {
    if (historial.length === 0) {
      return {
        fechaInicio: null,
        fechaFinal: null,
      };
    }

    const ordenados = [...historial].sort((a, b) => a.idEstatus - b.idEstatus);

    return {
      fechaInicio: ordenados[0].fechaCambioEstatus,
      fechaFinal: ordenados[ordenados.length - 1].fechaCambioEstatus,
    };
  };

  const obtenerEstadoProspecto = (prospecto = []) => {
    if (prospecto.length === 0) {
      return null;
    }

    if (prospecto.some((x) => x.idEstatus === 4)) return "completado";

    if (prospecto.length > 0) return "actual";

    return "pendiente";
  };

  const obtenerEstadoCotizacion = (cotizacion = []) => {
    if (cotizacion.length === 0) {
      return null;
    }

    if (cotizacion.some((x) => x.idEstatus === 9)) return "completado";

    if (cotizacion.some((x) => x.idEstatus >= 5 && x.idEstatus <= 8))
      return "actual";

    return "pendiente";
  };

  const obtenerEstadoIntermedio = (intermedio = []) => {
    if (intermedio.length === 0) {
      return null;
    }

    if (intermedio.some((x) => x.idEstatus === 11)) return "completado";

    if (intermedio.some((x) => x.idEstatus === 10)) return "actual";

    return "pendiente";
  };

  const obtenerEstadoAltas = (altas = []) => {
    if (altas.length === 0) {
      return null;
    }

    if (altas.some((x) => x.idEstatus === 12)) return "actual";

    return "pendiente";
  };

  const fechasProspecto = obtenerFechas(prospecto);
  const fechasCotizacion = obtenerFechas(cotizacion);
  const fechasIntermedio = obtenerFechas(intermedio);
  const fechasAltas = obtenerFechas(altas);

  const estadoProspecto = obtenerEstadoProspecto(prospecto);
  const estadoCotizacion = obtenerEstadoCotizacion(cotizacion);
  const estadoIntermedio = obtenerEstadoIntermedio(intermedio);
  const estadoAltas = obtenerEstadoAltas(altas);

  const pasos = [
    {
      nombre: "Prospección",
      icono: <FaUserPlus />,
      ...fechasProspecto,
      estado: estadoProspecto,
    },
    {
      nombre: "Cotización",
      icono: <FaFileInvoiceDollar />,
      ...fechasCotizacion,
      estado: estadoCotizacion,
    },
    {
      nombre: "Intermedio",
      icono: <FaHourglassHalf />,
      ...fechasIntermedio,
      estado: estadoIntermedio,
    },
    {
      nombre: "Altas",
      icono: <FaAddressCard />,
      ...fechasAltas,
      // Altas es la etapa final: si el prospecto llegó, el proceso está concluido
      estado: estadoAltas ? "completado" : null,
    },
  ];

  const TEXTO_ESTADO = {
    completado: "Completado",
    actual: "En curso",
  };

  const fecha = (f) =>
    f ? new Date(f).toLocaleDateString("es-MX", { day: "2-digit", month: "short", year: "numeric" }) : null;

  return (
    <ol className="wf-pasos" aria-label="Etapas del prospecto">
      {pasos.map((paso, index) => {
        const estado = paso.estado ?? "pendiente";
        const inicio = fecha(paso.fechaInicio);
        const final = fecha(paso.fechaFinal);

        return (
          <li key={index} className={`wf-paso wf-${estado}`}>
            <div className="wf-marcador">
              <span className="wf-icono">{paso.icono}</span>
            </div>

            <div className="wf-texto">
              <span className="wf-nombre">{paso.nombre}</span>
              <span className="wf-estado">{TEXTO_ESTADO[estado] ?? "Sin iniciar"}</span>
              {inicio && (
                <span className="wf-fechas">
                  {inicio}
                  {final && final !== inicio && <> → {final}</>}
                </span>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export default Workflow;
