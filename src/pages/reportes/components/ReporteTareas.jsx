import { Fragment, useEffect, useMemo, useState } from "react";
import Select from "react-select";
import makeAnimated from "react-select/animated";
import Swal from "sweetalert2";
import api from "../../../services/api";
import { ANIO_ACTUAL, ANIOS, opcionesMesDe, mesesPorDefecto, mesesAlCambiarAnio } from "./filtroMeses";
import { formatearTiempo, formatearFecha, textoEstatus, iniciales } from "./formatoReportes";
import {
  FaSyncAlt,
  FaTimes,
  FaTasks,
  FaFileExcel,
  FaSearch,
  FaChevronDown,
  FaChevronRight,
  FaUserTie,
  FaClock,
} from "react-icons/fa";

/*
 * Reporte de tareas: por ejecutivo de ventas (cat.EjecutivosVentas) sus prospectos asignados
 * y el historial de estatus (prospectosEstatusHistorialOcaso) con el tiempo transcurrido entre cada cambio.
 * Datos: GET /ventas/reportes/tareas
 * Excel: GET /ventas/reportes/tareas/excel?ejecutivos=…&anio=&meses=…  (exporta los filtros aplicados)
 * Periodo (año y meses): solo se listan los cambios de estatus dentro de él; el tiempo desde el cambio
 * anterior se calcula con el historial completo.
 */

const animatedComponents = makeAnimated();

const promedioEntreCambios = (prospectos) => {
  const intervalos = prospectos
    .flatMap((p) => p.historial)
    .map((c) => c.horasDesdeAnterior)
    .filter((h) => h !== null && h !== undefined);
  return intervalos.length ? intervalos.reduce((a, b) => a + b, 0) / intervalos.length : null;
};

function ReporteTareas() {

  const [datos, setDatos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(false);
  const [ejecutivosFiltro, setEjecutivosFiltro] = useState([]);
  const [busqueda, setBusqueda] = useState("");
  const [anio, setAnio] = useState(ANIO_ACTUAL);
  // Por default el mes en curso y el anterior, para no cargar todo el historial de golpe
  const [mesesFiltro, setMesesFiltro] = useState(() => mesesPorDefecto());
  const [exportando, setExportando] = useState(false);
  const [cerrados, setCerrados] = useState(() => new Set());     // ejecutivos colapsados
  const [abiertos, setAbiertos] = useState(() => new Set());     // prospectos con historial desplegado

  // Parámetros del periodo (y ejecutivos para el Excel) en formato ?meses=1&meses=2 que entiende ASP.NET
  const parametros = (conEjecutivos) => {
    const params = new URLSearchParams({ anio: String(anio) });
    mesesFiltro.forEach((o) => params.append("meses", String(o.value)));
    if (conEjecutivos) ejecutivosFiltro.forEach((o) => params.append("ejecutivos", String(o.value)));
    return params.toString();
  };

  const cargar = async () => {
    setCargando(true);
    setError(false);
    try {
      const res = await api.get(`/ventas/reportes/tareas?${parametros(false)}`);
      setDatos(res.data ?? []);
    } catch (e) {
      console.error("Error cargando reporte de tareas", e);
      setError(true);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anio, mesesFiltro]);

  // Meses del año elegido (hasta el mes actual si es este año)
  const opcionesMes = useMemo(() => opcionesMesDe(anio), [anio]);

  const cambiarAnio = (valor) => {
    setMesesFiltro(mesesAlCambiarAnio(mesesFiltro, valor));
    setAnio(valor);
  };

  const opcionesEjecutivo = useMemo(
    () => datos.map((e) => ({ value: e.id, label: e.activo ? e.nombre : `${e.nombre} (inactivo)` })),
    [datos]
  );

  // Filtro por ejecutivos seleccionados y búsqueda por nombre de prospecto
  const ejecutivos = useMemo(() => {
    const seleccionados = new Set(ejecutivosFiltro.map((o) => o.value));
    const texto = busqueda.trim().toLowerCase();
    return datos
      .filter((e) => seleccionados.size === 0 || seleccionados.has(e.id))
      .map((e) => ({
        ...e,
        prospectos: texto
          ? e.prospectos.filter((p) => p.nombre.toLowerCase().includes(texto))
          : e.prospectos,
      }))
      .filter((e) => !texto || e.prospectos.length > 0);
  }, [datos, ejecutivosFiltro, busqueda]);

  const totalProspectos = ejecutivos.reduce((n, e) => n + e.prospectos.length, 0);

  const alternar = (setter, id) =>
    setter((prev) => {
      const nuevo = new Set(prev);
      if (nuevo.has(id)) nuevo.delete(id); else nuevo.add(id);
      return nuevo;
    });

  const exportarExcel = async () => {
    setExportando(true);
    try {
      const res = await api.get(`/ventas/reportes/tareas/excel?${parametros(true)}`, {
        responseType: "blob",
      });
      const url = URL.createObjectURL(res.data);
      const enlace = document.createElement("a");
      enlace.href = url;
      enlace.download = `ReporteTareas_${anio}.xlsx`;
      document.body.appendChild(enlace);
      enlace.click();
      document.body.removeChild(enlace);
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error("Error exportando reporte de tareas", e);
      Swal.fire("Error", "No se pudo generar el Excel del reporte.", "error");
    } finally {
      setExportando(false);
    }
  };

  return (
    <div className="dash-panel">

      <div className="dash-panel-header">
        <div>
          <h5 className="dash-panel-titulo">Reporte de tareas</h5>
          <div className="dash-panel-subtitulo">
            Prospectos de cada ejecutivo de ventas y el tiempo entre cada cambio de estatus · solo cambios dentro del periodo
          </div>
        </div>

        <div className="d-flex align-items-center gap-2 flex-wrap justify-content-end">
          <div className="rt-buscar">
            <FaSearch />
            <input
              type="text"
              className="form-control form-control-sm"
              placeholder="Buscar prospecto…"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
          </div>
          <div className="rt-filtro-ejecutivos">
            <Select
              closeMenuOnSelect={false}
              components={animatedComponents}
              isMulti
              placeholder="Todos los ejecutivos"
              classNamePrefix="rs"
              menuPortalTarget={document.body}
              styles={{ menuPortal: (base) => ({ ...base, zIndex: 10000 }) }}
              options={opcionesEjecutivo}
              value={ejecutivosFiltro}
              onChange={(opciones) => setEjecutivosFiltro(opciones ?? [])}
              noOptionsMessage={() => "Sin ejecutivos"}
              aria-label="Ejecutivos"
              isDisabled={cargando}
            />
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
            onClick={cargar}
            disabled={cargando}
          >
            <FaSyncAlt /> Actualizar
          </button>
          <button
            type="button"
            className="btn btn-sm btn-success dash-btn"
            onClick={exportarExcel}
            disabled={cargando || exportando || ejecutivos.length === 0}
            title="Exporta a Excel el periodo y los ejecutivos seleccionados"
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
          <span>No se pudo cargar el reporte de tareas.</span>
        </div>
      ) : ejecutivos.length === 0 ? (
        <div className="dash-vacio">
          <FaTasks />
          <span>{busqueda ? "Ningún prospecto coincide con la búsqueda." : "Sin movimientos en el periodo seleccionado."}</span>
        </div>
      ) : (
        <>
          <div className="rt-resumen">
            <span><strong>{ejecutivos.length}</strong> ejecutivo{ejecutivos.length === 1 ? "" : "s"}</span>
            <span><strong>{totalProspectos}</strong> prospecto{totalProspectos === 1 ? "" : "s"}</span>
          </div>

          <div className="rt-ejecutivos">
            {ejecutivos.map((e) => {
              const abierto = !cerrados.has(e.id);
              const promedio = promedioEntreCambios(e.prospectos);
              return (
                <div key={e.id} className="rt-ejecutivo">

                  <button
                    type="button"
                    className="rt-ejecutivo-header"
                    onClick={() => alternar(setCerrados, e.id)}
                    aria-expanded={abierto}
                  >
                    <span className="rt-chevron">{abierto ? <FaChevronDown /> : <FaChevronRight />}</span>
                    <span className="rt-avatar">{iniciales(e.nombre) || <FaUserTie />}</span>
                    <span className="rt-ejecutivo-datos">
                      <span className="rt-ejecutivo-nombre">
                        {e.nombre}
                        {!e.activo && <span className="rt-inactivo">Inactivo</span>}
                      </span>
                      {e.correo && <span className="rt-ejecutivo-correo">{e.correo}</span>}
                    </span>
                    <span className="rt-ejecutivo-chips">
                      <span className="rt-chip">
                        <strong>{e.prospectos.length}</strong> prospecto{e.prospectos.length === 1 ? "" : "s"}
                      </span>
                      <span className="rt-chip" title="Promedio de tiempo entre cambios de estatus">
                        <FaClock /> {formatearTiempo(promedio)}
                      </span>
                    </span>
                  </button>

                  {abierto && (
                    e.prospectos.length === 0 ? (
                      <div className="rt-sin-prospectos">Sin cambios de estatus en el periodo.</div>
                    ) : (
                      <div className="table-responsive">
                        <table className="rt-tabla">
                          <thead>
                            <tr>
                              <th className="rt-col-toggle" />
                              <th>Prospecto</th>
                              <th>Estatus actual</th>
                              <th>Último cambio del periodo</th>
                              <th>Tiempo en estatus actual</th>
                              <th className="text-center">Cambios</th>
                            </tr>
                          </thead>
                          <tbody>
                            {e.prospectos.map((p) => {
                              const desplegado = abiertos.has(p.id);
                              const ultimo = p.historial[p.historial.length - 1];
                              return (
                                <Fragment key={p.id}>
                                  <tr
                                    className={`rt-fila ${desplegado ? "abierta" : ""}`}
                                    onClick={() => alternar(setAbiertos, p.id)}
                                  >
                                    <td className="rt-col-toggle">
                                      {desplegado ? <FaChevronDown /> : <FaChevronRight />}
                                    </td>
                                    <td className="rt-prospecto">{p.nombre}</td>
                                    <td>
                                      <span className="rt-estatus">{textoEstatus(p.estatus, p.subEstatus)}</span>
                                    </td>
                                    <td>{formatearFecha(ultimo?.fecha)}</td>
                                    <td>
                                      {p.concluido ? (
                                        <span className="rt-concluido" title="Llegó a Altas: el tiempo ya no cuenta">✔ Concluido</span>
                                      ) : (
                                        formatearTiempo(p.horasEnEstatusActual)
                                      )}
                                    </td>
                                    <td className="text-center">{p.historial.length}</td>
                                  </tr>

                                  {desplegado && (
                                    <tr className="rt-detalle">
                                      <td colSpan={6}>
                                        {p.historial.length === 0 ? (
                                          <span className="rt-sin-historial">Sin cambios de estatus registrados.</span>
                                        ) : (
                                          <>
                                            <ol className="rt-linea">
                                              {p.historial.map((c) => (
                                                <li key={c.numero} className="rt-paso">
                                                  {c.horasDesdeAnterior !== null && c.horasDesdeAnterior !== undefined && (
                                                    <span className="rt-transcurrido" title="Tiempo desde el cambio anterior">
                                                      {formatearTiempo(c.horasDesdeAnterior)}
                                                    </span>
                                                  )}
                                                  <div className="rt-paso-caja">
                                                    <span className="rt-paso-num">{c.numero}</span>
                                                    <span className="rt-paso-estatus">{c.estatus || "—"}</span>
                                                    {c.subEstatus && <span className="rt-paso-sub">{c.subEstatus}</span>}
                                                    <span className="rt-paso-fecha">{formatearFecha(c.fecha)}</span>
                                                  </div>
                                                </li>
                                              ))}
                                            </ol>
                                            {p.horasTotales !== null && p.horasTotales !== undefined && (
                                              <div className="rt-total">
                                                Del primer al último cambio del periodo: <strong>{formatearTiempo(p.horasTotales)}</strong>
                                              </div>
                                            )}
                                          </>
                                        )}
                                      </td>
                                    </tr>
                                  )}
                                </Fragment>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )
                  )}

                </div>
              );
            })}
          </div>
        </>
      )}

    </div>
  );
}

export default ReporteTareas;
