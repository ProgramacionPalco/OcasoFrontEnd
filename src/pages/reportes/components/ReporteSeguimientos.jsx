import { useEffect, useMemo, useState } from "react";
import Select from "react-select";
import makeAnimated from "react-select/animated";
import Swal from "sweetalert2";
import api from "../../../services/api";
import { ANIOS, ANIO_ACTUAL, opcionesMesDe, mesesPorDefecto, mesesAlCambiarAnio } from "./filtroMeses";
import { formatearTiempo, formatearFecha, textoEstatus, iniciales, descargarBlob } from "./formatoReportes";
import {
  FaSyncAlt,
  FaTimes,
  FaComments,
  FaComment,
  FaFileExcel,
  FaSearch,
  FaChevronDown,
  FaChevronRight,
  FaUserTie,
  FaClock,
} from "react-icons/fa";

/*
 * Reporte de seguimientos de UN ejecutivo de ventas:
 *  por prospecto, su historial de estatus/subestatus con el tiempo entre cambios
 *  y los comentarios de cada estatus (dbo.prospectosEstatusHistorialComentariosOcaso), solo donde existan.
 * Periodo: por default el mes en curso y el anterior; se incluye un cambio si ocurrió en el periodo
 * o si tiene comentarios dentro de él.
 * Datos: GET /ventas/reportes/seguimientos?idEjecutivo=&anio=&meses=…
 * Excel: GET /ventas/reportes/seguimientos/excel?idEjecutivo=&anio=&meses=…
 */

const animatedComponents = makeAnimated();

function ReporteSeguimientos() {

  const [ejecutivos, setEjecutivos] = useState([]);
  const [ejecutivo, setEjecutivo] = useState(null);
  const [anio, setAnio] = useState(ANIO_ACTUAL);
  const [mesesFiltro, setMesesFiltro] = useState(() => mesesPorDefecto());
  const [busqueda, setBusqueda] = useState("");

  const [reporte, setReporte] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(false);
  const [exportando, setExportando] = useState(false);
  const [cerrados, setCerrados] = useState(() => new Set());   // prospectos colapsados

  // Catálogo de ejecutivos de ventas activos
  useEffect(() => {
    api.get("/catalogos/ejecutivosVentasProspectos")
      .then((res) => setEjecutivos(res.data ?? []))
      .catch((e) => console.error("Error cargando ejecutivos de ventas", e));
  }, []);

  const opcionesEjecutivo = useMemo(
    () => ejecutivos.map((e) => ({
      value: e.id,
      label: [e.nombre, e.apellidoPaterno, e.apellidoMaterno].filter(Boolean).join(" "),
    })),
    [ejecutivos]
  );

  const opcionesMes = useMemo(() => opcionesMesDe(anio), [anio]);

  const parametros = () => {
    const params = new URLSearchParams({ idEjecutivo: String(ejecutivo.value), anio: String(anio) });
    mesesFiltro.forEach((o) => params.append("meses", String(o.value)));
    return params.toString();
  };

  const cargar = async () => {
    if (!ejecutivo) {
      setReporte(null);
      return;
    }
    setCargando(true);
    setError(false);
    try {
      const res = await api.get(`/ventas/reportes/seguimientos?${parametros()}`);
      setReporte(res.data);
      setCerrados(new Set());
    } catch (e) {
      console.error("Error cargando reporte de seguimientos", e);
      setError(true);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ejecutivo, anio, mesesFiltro]);

  const cambiarAnio = (valor) => {
    setMesesFiltro(mesesAlCambiarAnio(mesesFiltro, valor));
    setAnio(valor);
  };

  const prospectos = useMemo(() => {
    const texto = busqueda.trim().toLowerCase();
    const lista = reporte?.prospectos ?? [];
    return texto ? lista.filter((p) => p.nombre.toLowerCase().includes(texto)) : lista;
  }, [reporte, busqueda]);

  const totalComentarios = prospectos.reduce(
    (n, p) => n + p.historial.reduce((m, c) => m + c.comentarios.length, 0), 0
  );

  const alternar = (id) =>
    setCerrados((prev) => {
      const nuevo = new Set(prev);
      if (nuevo.has(id)) nuevo.delete(id); else nuevo.add(id);
      return nuevo;
    });

  const todosCerrados = prospectos.length > 0 && prospectos.every((p) => cerrados.has(p.id));
  const alternarTodos = () =>
    setCerrados(todosCerrados ? new Set() : new Set(prospectos.map((p) => p.id)));

  const exportarExcel = async () => {
    setExportando(true);
    try {
      const res = await api.get(`/ventas/reportes/seguimientos/excel?${parametros()}`, { responseType: "blob" });
      const nombre = (ejecutivo?.label ?? "ejecutivo").replace(/\s+/g, "_");
      descargarBlob(res.data, `ReporteSeguimientos_${nombre}_${anio}.xlsx`);
    } catch (e) {
      console.error("Error exportando reporte de seguimientos", e);
      Swal.fire("Error", "No se pudo generar el Excel del reporte.", "error");
    } finally {
      setExportando(false);
    }
  };

  return (
    <div className="dash-panel">

      <div className="dash-panel-header">
        <div>
          <h5 className="dash-panel-titulo">Reporte de seguimientos</h5>
          <div className="dash-panel-subtitulo">
            Historial de estatus y comentarios de los prospectos de un ejecutivo
          </div>
        </div>

        <div className="d-flex align-items-center gap-2 flex-wrap justify-content-end">
          <div className="rt-filtro-ejecutivos">
            <Select
              placeholder="Selecciona un ejecutivo…"
              classNamePrefix="rs"
              menuPortalTarget={document.body}
              styles={{ menuPortal: (base) => ({ ...base, zIndex: 10000 }) }}
              options={opcionesEjecutivo}
              value={ejecutivo}
              onChange={setEjecutivo}
              noOptionsMessage={() => "Sin ejecutivos"}
              aria-label="Ejecutivo"
              isSearchable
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
            disabled={cargando || !ejecutivo}
          >
            <FaSyncAlt /> Actualizar
          </button>
          <button
            type="button"
            className="btn btn-sm btn-success dash-btn"
            onClick={exportarExcel}
            disabled={!ejecutivo || cargando || exportando || !reporte || reporte.prospectos.length === 0}
            title="Exporta a Excel el ejecutivo y periodo seleccionados"
          >
            {exportando
              ? <span className="spinner-border spinner-border-sm" role="status" />
              : <FaFileExcel />} Exportar Excel
          </button>
        </div>
      </div>

      {!ejecutivo ? (
        <div className="dash-vacio">
          <FaUserTie />
          <span>Selecciona un ejecutivo para ver sus seguimientos.</span>
        </div>
      ) : cargando ? (
        <div className="dash-vacio">
          <div className="spinner-border text-primary" role="status" />
          <span>Cargando reporte…</span>
        </div>
      ) : error ? (
        <div className="dash-vacio">
          <FaTimes />
          <span>No se pudo cargar el reporte de seguimientos.</span>
        </div>
      ) : (
        <>
          {/* Ejecutivo y totales */}
          <div className="sg-ejecutivo">
            <span className="rt-avatar">{iniciales(reporte?.ejecutivo) || <FaUserTie />}</span>
            <div className="sg-ejecutivo-datos">
              <strong>{reporte?.ejecutivo}</strong>
              {reporte?.correo && <span>{reporte.correo}</span>}
            </div>
            <div className="sg-ejecutivo-totales">
              <span><strong>{prospectos.length}</strong> prospecto{prospectos.length === 1 ? "" : "s"}</span>
              <span><strong>{totalComentarios}</strong> comentario{totalComentarios === 1 ? "" : "s"}</span>
            </div>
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
            {prospectos.length > 0 && (
              <button type="button" className="btn btn-sm btn-link sg-alternar" onClick={alternarTodos}>
                {todosCerrados ? "Expandir todos" : "Contraer todos"}
              </button>
            )}
          </div>

          {prospectos.length === 0 ? (
            <div className="dash-vacio">
              <FaComments />
              <span>{busqueda ? "Ningún prospecto coincide con la búsqueda." : "Sin seguimientos en el periodo seleccionado."}</span>
            </div>
          ) : (
            <div className="sg-prospectos">
              {prospectos.map((p) => {
                const abierto = !cerrados.has(p.id);
                const comentariosProspecto = p.historial.reduce((n, c) => n + c.comentarios.length, 0);
                return (
                  <div key={p.id} className="sg-prospecto">

                    <button
                      type="button"
                      className="sg-prospecto-header"
                      onClick={() => alternar(p.id)}
                      aria-expanded={abierto}
                    >
                      <span className="rt-chevron">{abierto ? <FaChevronDown /> : <FaChevronRight />}</span>
                      <span className="sg-prospecto-nombre">{p.nombre}</span>
                      <span className="rt-estatus">{textoEstatus(p.estatus, p.subEstatus)}</span>
                      {p.concluido ? (
                        <span className="rt-concluido" title="Llegó a Altas: el tiempo ya no cuenta">✔ Concluido</span>
                      ) : (
                        <span className="sg-meta" title="Tiempo en el estatus actual">
                          <FaClock /> {formatearTiempo(p.horasEnEstatusActual)}
                        </span>
                      )}
                      <span className="sg-meta" title="Comentarios en los cambios mostrados">
                        <FaComment /> {comentariosProspecto}
                      </span>
                    </button>

                    {abierto && (
                      <ol className="sg-linea">
                        {p.historial.map((c) => (
                          <li key={c.numero} className={`sg-paso ${c.comentarios.length ? "con-comentarios" : ""}`}>
                            <span className="sg-punto">{c.numero}</span>

                            <div className="sg-paso-cabecera">
                              <span className="sg-paso-estatus">{c.estatus || "—"}</span>
                              {c.subEstatus && <span className="sg-paso-sub">{c.subEstatus}</span>}
                              <span className="sg-paso-fecha">{formatearFecha(c.fecha)}</span>
                              {c.horasDesdeAnterior !== null && c.horasDesdeAnterior !== undefined && (
                                <span className="rt-transcurrido" title="Tiempo desde el cambio anterior">
                                  {formatearTiempo(c.horasDesdeAnterior)}
                                </span>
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

                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

    </div>
  );
}

export default ReporteSeguimientos;
