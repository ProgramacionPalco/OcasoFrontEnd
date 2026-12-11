import { useEffect, useState } from "react";
import api from "../../../services/api";
import {
  FaCalendarCheck,
  FaComment,
  FaExchangeAlt,
  FaFlag,
  FaHistory,
  FaHourglassHalf,
  FaSortAmountDown,
  FaSortAmountUp,
} from "react-icons/fa";
import {
  formatearFecha,
  formatearTiempo,
  textoEstatus,
} from "../../reportes/components/formatoReportes";

// Pestaña "Historial" del seguimiento: línea de tiempo de los cambios de estatus del prospecto,
// el tiempo entre cada uno y los comentarios de cada estatus.
function HistorialTab({ idProspecto }) {
  const [datos, setDatos] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [recientesPrimero, setRecientesPrimero] = useState(true);
  const [soloComentarios, setSoloComentarios] = useState(false);

  useEffect(() => {
    let activo = true;
    const cargar = async () => {
      setCargando(true);
      setError("");
      try {
        const res = await api.get(`/ventas/prospectos/${idProspecto}/historial`);
        if (activo) setDatos(res.data);
      } catch (e) {
        if (activo) setError(e.response?.data?.message || "No se pudo cargar el historial");
      } finally {
        if (activo) setCargando(false);
      }
    };
    cargar();
    return () => {
      activo = false;
    };
  }, [idProspecto]);

  if (cargando) {
    return (
      <div className="dash-panel text-center py-5">
        <div className="spinner-border text-primary" />
        <p className="mt-3 mb-0 text-body-secondary">Cargando historial…</p>
      </div>
    );
  }

  if (error) {
    return <div className="alert alert-danger">{error}</div>;
  }

  const historial = datos?.historial ?? [];
  const sueltos = datos?.comentariosSinCambio ?? [];
  const totalComentarios =
    historial.reduce((s, c) => s + c.comentarios.length, 0) + sueltos.length;

  const pasos = historial
    .filter((c) => !soloComentarios || c.comentarios.length > 0)
    .slice()
    .sort((a, b) => (recientesPrimero ? b.numero - a.numero : a.numero - b.numero));

  const ultimoNumero = historial.length ? historial[historial.length - 1].numero : null;

  const resumen = [
    { icono: <FaCalendarCheck />, etiqueta: "Registrado", valor: formatearFecha(datos?.fechaRegistro) },
    datos?.concluido
      ? { icono: <FaFlag />, etiqueta: "Concluido (Altas)", valor: formatearFecha(datos?.fechaConclusion) }
      : { icono: <FaHourglassHalf />, etiqueta: "En el estatus actual", valor: formatearTiempo(datos?.horasEnEstatusActual) },
    {
      icono: <FaHistory />,
      etiqueta: datos?.concluido ? "Duración total del proceso" : "Tiempo total en proceso",
      valor: formatearTiempo(datos?.horasTotales),
    },
    { icono: <FaExchangeAlt />, etiqueta: "Cambios de estatus", valor: historial.length },
    { icono: <FaComment />, etiqueta: "Comentarios", valor: totalComentarios },
  ];

  return (
    <div className="dash-panel hp-panel">
      {/* Resumen */}
      <div className="hp-resumen">
        <div className="hp-actual">
          <span className="hp-actual-etiqueta">Estatus actual</span>
          <span className="hp-actual-valor">{datos?.estatus || "Sin estatus"}</span>
          {datos?.subEstatus && <span className="hp-actual-sub">{datos.subEstatus}</span>}
        </div>

        <dl className="hp-datos">
          {resumen.map((r) => (
            <div key={r.etiqueta} className="hp-dato">
              <dt>
                {r.icono} {r.etiqueta}
              </dt>
              <dd>{r.valor}</dd>
            </div>
          ))}
        </dl>
      </div>

      {/* Controles */}
      <div className="hp-controles">
        <h5 className="hp-titulo">
          <FaHistory /> Línea de tiempo
        </h5>

        <div className="d-flex flex-wrap gap-2">
          <button
            type="button"
            className={`docs-filtro ${soloComentarios ? "activo" : ""}`}
            onClick={() => setSoloComentarios((v) => !v)}
            disabled={totalComentarios === 0}
          >
            <FaComment /> Solo con comentarios
          </button>
          <button
            type="button"
            className="docs-filtro"
            onClick={() => setRecientesPrimero((v) => !v)}
            title="Cambiar el orden"
          >
            {recientesPrimero ? <FaSortAmountDown /> : <FaSortAmountUp />}
            {recientesPrimero ? " Más recientes primero" : " Más antiguos primero"}
          </button>
        </div>
      </div>

      {historial.length === 0 ? (
        <div className="hp-vacio">
          <FaHistory />
          <p className="mb-0">Este prospecto todavía no tiene cambios de estatus registrados.</p>
        </div>
      ) : pasos.length === 0 ? (
        <div className="hp-vacio">
          <FaComment />
          <p className="mb-0">Ningún estatus tiene comentarios.</p>
        </div>
      ) : (
        <ol className="sg-linea hp-linea">
          {pasos.map((c) => (
            <li
              key={c.numero}
              className={`sg-paso ${c.comentarios.length ? "con-comentarios" : ""} ${
                c.numero === ultimoNumero ? "hp-paso-actual" : ""
              }`}
            >
              <span className="sg-punto">{c.numero}</span>

              <div className="sg-paso-cabecera">
                <span className="sg-paso-estatus">{c.estatus || "—"}</span>
                {c.subEstatus && <span className="sg-paso-sub">{c.subEstatus}</span>}
                {c.numero === ultimoNumero && (
                  <span className="hp-etiqueta-actual">
                    <FaFlag /> Actual
                  </span>
                )}
              </div>

              <div className="hp-paso-meta">
                <span className="sg-paso-fecha">{formatearFecha(c.fecha)}</span>
                {c.horasDesdeAnterior !== null && c.horasDesdeAnterior !== undefined ? (
                  <span className="rt-transcurrido" title="Tiempo desde el cambio anterior">
                    {formatearTiempo(c.horasDesdeAnterior)} después del anterior
                  </span>
                ) : (
                  <span className="hp-inicio">Inicio del proceso</span>
                )}
              </div>

              {c.comentarios.length > 0 && (
                <ul className="sg-comentarios">
                  {c.comentarios.map((com) => (
                    <li key={com.id} className="sg-comentario">
                      <FaComment className="sg-comentario-icono" />
                      <div>
                        <div className="sg-comentario-texto">{com.comentario}</div>
                        <div className="sg-comentario-fecha">{formatearFecha(com.fecha)}</div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ol>
      )}

      {/* Comentarios de estatus que no aparecen en el historial de cambios */}
      {sueltos.length > 0 && (
        <div className="hp-sueltos">
          <h6 className="hp-sueltos-titulo">
            <FaComment /> Otros comentarios
            <small> de estatus sin cambio registrado</small>
          </h6>
          <ul className="sg-comentarios">
            {sueltos.map((com) => (
              <li key={com.id} className="sg-comentario">
                <FaComment className="sg-comentario-icono" />
                <div>
                  <div className="hp-suelto-estatus">{textoEstatus(com.estatus, com.subEstatus)}</div>
                  <div className="sg-comentario-texto">{com.comentario}</div>
                  <div className="sg-comentario-fecha">{formatearFecha(com.fecha)}</div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export default HistorialTab;
