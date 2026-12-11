import { useEffect, useMemo, useState } from "react";
import Select from "react-select";
import makeAnimated from "react-select/animated";
import Swal from "sweetalert2";
import api from "../../../services/api";
import { MESES, ANIO_ACTUAL, ANIOS, opcionMes, mesesPorDefecto, mesesAlCambiarAnio } from "./filtroMeses";
import { FaSyncAlt, FaFileInvoiceDollar, FaTimes, FaHourglassHalf, FaFileExcel } from "react-icons/fa";

/*
 * Reporte de cotizaciones: un bloque por mes con
 *  - En curso: prospectos que al cierre del mes seguían en cotización
 *  - Filas: subestatus de "Cotizacion" (enviados, descartados, aceptadas…)
 *  - Columnas: total y cada servicio del catálogo (un prospecto con varios servicios cuenta en cada uno)
 * Datos: GET /ventas/reportes/cotizaciones?anio=
 * Excel: GET /ventas/reportes/cotizaciones/excel?anio=&meses=…  (exporta los meses que se están mostrando)
 */

const animatedComponents = makeAnimated();

function ReporteCotizaciones() {

  const [anio, setAnio] = useState(ANIO_ACTUAL);
  const [reporte, setReporte] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(false);
  const [soloConMovimiento, setSoloConMovimiento] = useState(true);
  // Por default el mes en curso y el anterior
  const [mesesFiltro, setMesesFiltro] = useState(() => mesesPorDefecto());
  const [exportando, setExportando] = useState(false);

  const cargar = async (anioConsulta = anio) => {
    setCargando(true);
    setError(false);
    try {
      const res = await api.get("/ventas/reportes/cotizaciones", { params: { anio: anioConsulta } });
      setReporte(res.data);
    } catch (e) {
      console.error("Error cargando reporte de cotizaciones", e);
      setError(true);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargar(anio);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anio]);

  const cambiarAnio = (valor) => {
    setMesesFiltro(mesesAlCambiarAnio(mesesFiltro, valor));
    setAnio(valor);
  };

  const servicios = reporte?.servicios ?? [];
  const estatus = reporte?.estatus ?? [];
  const nombreEstatus = useMemo(
    () => Object.fromEntries((reporte?.estatus ?? []).map((e) => [e.id, e.nombre])),
    [reporte]
  );

  // Opciones del filtro: los meses que trae el reporte (hasta el mes actual si es este año)
  const opcionesMes = useMemo(
    () => (reporte?.meses ?? []).map((m) => opcionMes(m.mes)),
    [reporte]
  );

  // Más reciente primero; filtro de meses y, opcionalmente, solo meses con algún movimiento o en curso
  const meses = useMemo(() => {
    const seleccionados = new Set(mesesFiltro.map((o) => o.value));
    return [...(reporte?.meses ?? [])]
      .reverse()
      .filter((m) => seleccionados.size === 0 || seleccionados.has(m.mes))
      .filter((m) => !soloConMovimiento || m.enCurso > 0 || m.filas.some((f) => f.total > 0));
  }, [reporte, soloConMovimiento, mesesFiltro]);

  // Exporta exactamente los meses que se están viendo
  const exportarExcel = async () => {
    setExportando(true);
    try {
      const params = new URLSearchParams({ anio: String(anio) });
      meses.forEach((m) => params.append("meses", String(m.mes)));
      const res = await api.get(`/ventas/reportes/cotizaciones/excel?${params.toString()}`, {
        responseType: "blob",
      });
      const url = URL.createObjectURL(res.data);
      const enlace = document.createElement("a");
      enlace.href = url;
      enlace.download = `ReporteCotizaciones_${anio}.xlsx`;
      document.body.appendChild(enlace);
      enlace.click();
      document.body.removeChild(enlace);
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error("Error exportando reporte de cotizaciones", e);
      Swal.fire("Error", "No se pudo generar el Excel del reporte.", "error");
    } finally {
      setExportando(false);
    }
  };

  return (
    <div className="dash-panel">

      <div className="dash-panel-header">
        <div>
          <h5 className="dash-panel-titulo">Reporte de cotizaciones</h5>
          <div className="dash-panel-subtitulo">
            Por mes, por estatus y por servicio · solo prospectos en estatus de cotización
          </div>
        </div>

        <div className="d-flex align-items-center gap-2 flex-wrap justify-content-end">
          <div className="form-check form-switch mb-0 me-2">
            <input
              className="form-check-input"
              type="checkbox"
              id="rc-solo-movimiento"
              checked={soloConMovimiento}
              onChange={(e) => setSoloConMovimiento(e.target.checked)}
            />
            <label className="form-check-label small" htmlFor="rc-solo-movimiento">
              Solo meses con movimiento
            </label>
          </div>
          <div className="rc-filtro-meses">
            <Select
              closeMenuOnSelect={false}
              components={animatedComponents}
              isMulti
              placeholder="Todos los meses"
              classNamePrefix="rs"
              menuPortalTarget={document.body}
              styles={{ menuPortal: (base) => ({ ...base, zIndex: 10000 }) }}
              options={opcionesMes}
              value={mesesFiltro}
              onChange={(opciones) => setMesesFiltro(opciones ?? [])}
              noOptionsMessage={() => "Sin meses"}
              aria-label="Meses"
              isDisabled={cargando}
            />
          </div>
          <select
            className="form-select form-select-sm rc-anio"
            value={anio}
            onChange={(e) => cambiarAnio(Number(e.target.value))}
            aria-label="Año"
          >
            {ANIOS.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
          <button
            type="button"
            className="btn btn-sm btn-outline-secondary dash-btn"
            onClick={() => cargar()}
            disabled={cargando}
          >
            <FaSyncAlt /> Actualizar
          </button>
          <button
            type="button"
            className="btn btn-sm btn-success dash-btn"
            onClick={exportarExcel}
            disabled={cargando || exportando || meses.length === 0}
            title="Exporta a Excel los meses que se muestran"
          >
            {exportando
              ? <span className="spinner-border spinner-border-sm" role="status" />
              : <FaFileExcel />} Exportar Excel
          </button>
        </div>
      </div>

      {cargando ? (
        <div className="dash-vacio">
          <div className="spinner-border text-primary" role="status" />
          <span>Cargando reporte…</span>
        </div>
      ) : error ? (
        <div className="dash-vacio">
          <FaTimes />
          <span>No se pudo cargar el reporte de cotizaciones.</span>
        </div>
      ) : estatus.length === 0 ? (
        <div className="dash-vacio">
          <FaFileInvoiceDollar />
          <span>No hay estatus de cotización configurados.</span>
        </div>
      ) : meses.length === 0 ? (
        <div className="dash-vacio">
          <FaFileInvoiceDollar />
          <span>
            {mesesFiltro.length > 0
              ? "Sin cotizaciones en los meses seleccionados."
              : `Sin cotizaciones en ${anio}.`}
          </span>
        </div>
      ) : (
        <div className="rc-meses">
          {meses.map((m) => (
            <div key={m.mes} className="rc-mes">

              <div className="rc-mes-header">
                <span className="rc-mes-nombre">{MESES[m.mes - 1]} {anio}</span>
                <span className="rc-en-curso" title="Prospectos que al cierre del mes seguían en cotización">
                  <FaHourglassHalf /> En curso <strong>{m.enCurso}</strong>
                </span>
              </div>

              <div className="table-responsive">
                <table className="rc-tabla">
                  <thead>
                    <tr>
                      <th className="rc-col-estatus">Estatus</th>
                      <th className="rc-col-total">Total</th>
                      {servicios.map((s) => (
                        <th key={s.id} className="rc-col-servicio" title={s.nombre}>{s.nombre}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {m.filas.map((f) => (
                      <tr key={f.idEstatus}>
                        <th scope="row" className="rc-col-estatus">{nombreEstatus[f.idEstatus]}</th>
                        <td className={`rc-col-total ${f.total === 0 ? "rc-cero" : ""}`}>{f.total}</td>
                        {servicios.map((s) => {
                          const n = f.porServicio?.[s.id] ?? 0;
                          return <td key={s.id} className={n === 0 ? "rc-cero" : ""}>{n}</td>;
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

            </div>
          ))}
        </div>
      )}

    </div>
  );
}

export default ReporteCotizaciones;
