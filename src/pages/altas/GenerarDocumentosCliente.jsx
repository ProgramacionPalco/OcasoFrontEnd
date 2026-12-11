import { useEffect, useMemo, useState } from "react";
import api from "../../services/api";
import Swal from "sweetalert2";
import {
  FaFileAlt,
  FaCheck,
  FaCheckDouble,
  FaTimes,
  FaCogs,
  FaSyncAlt,
  FaInfoCircle,
  FaSearch,
  FaDownload,
  FaFileWord,
  FaFileExcel,
  FaFolderOpen,
  FaEye,
} from "react-icons/fa";

import SelectorAduanas from "./SelectorAduanas";
import VistaPreviaGenerado from "./VistaPreviaGenerado";
import {
  ENDPOINT_DOCUMENTOS,
  ENDPOINT_ADUANAS,
  unirConY,
  escaparHtml,
  patentesDe,
  generarYDescargar,
  endpointGenerados,
  descargarGenerado,
} from "./altasUtils";

// Minúsculas y sin acentos para el buscador
const normalizar = (texto) =>
  (texto || "").toString().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

const iconoArchivo = (nombre) => {
  const ext = (nombre || "").split(".").pop().toLowerCase();
  if (ext === "xlsx" || ext === "xls") return { clase: "excel", icono: <FaFileExcel />, ext: ext.toUpperCase() };
  if (ext === "docx" || ext === "doc") return { clase: "word", icono: <FaFileWord />, ext: ext.toUpperCase() };
  return { clase: "otro", icono: <FaFileAlt />, ext: ext ? ext.toUpperCase() : "ARCHIVO" };
};

const formatoFecha = (fecha) =>
  fecha
    ? new Date(fecha).toLocaleString("es-MX", {
        day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
      })
    : "—";

/*
 * Generación de documentos de altas para UN cliente (pestaña del detalle del cliente).
 * Misma API que la generación masiva (DocumentosAltas), con clientes = [idCliente].
 * Props:
 *  - idCliente
 *  - idProspecto (opcional): si el cliente viene de un prospecto, se preseleccionan
 *    las patentes de las aduanas que se registraron en el prospecto.
 */
function GenerarDocumentosCliente({ idCliente, idProspecto, idAduanasCliente = [] }) {

  const [documentos, setDocumentos] = useState([]);
  const [loadingDocs, setLoadingDocs] = useState(true);
  const [errorDocs, setErrorDocs] = useState(false);
  const [docsSeleccionados, setDocsSeleccionados] = useState(new Set());

  const [aduanas, setAduanas] = useState([]);
  const [loadingAduanas, setLoadingAduanas] = useState(true);
  const [errorAduanas, setErrorAduanas] = useState(false);
  const [aduanasSeleccionadas, setAduanasSeleccionadas] = useState(new Set());

  // Aduanas (ids del catálogo) registradas en el prospecto del cliente
  const [idAduanasProspecto, setIdAduanasProspecto] = useState([]);
  const [preseleccionAplicada, setPreseleccionAplicada] = useState(false);

  const [generando, setGenerando] = useState(false);

  // Documentos ya generados (files\DocumentosAltas\{idCliente})
  const [generados, setGenerados] = useState([]);
  const [loadingGenerados, setLoadingGenerados] = useState(true);
  const [errorGenerados, setErrorGenerados] = useState(false);
  const [busquedaGenerados, setBusquedaGenerados] = useState("");
  const [generadoVista, setGeneradoVista] = useState(null);

  // =========================
  // CARGA
  // =========================

  const obtenerDocumentos = async () => {
    setLoadingDocs(true);
    setErrorDocs(false);
    try {
      const res = await api.get(ENDPOINT_DOCUMENTOS);
      const lista = Array.isArray(res.data) ? res.data : [];
      setDocumentos(lista);
      const idsVigentes = new Set(lista.map(d => d.id));
      setDocsSeleccionados(prev => new Set([...prev].filter(id => idsVigentes.has(id))));
    } catch (error) {
      console.error("Error cargando documentos", error);
      setErrorDocs(true);
    } finally {
      setLoadingDocs(false);
    }
  };

  const obtenerAduanas = async () => {
    setLoadingAduanas(true);
    setErrorAduanas(false);
    try {
      const res = await api.get(ENDPOINT_ADUANAS);
      setAduanas(Array.isArray(res.data) ? res.data : []);
    } catch (error) {
      console.error("Error cargando aduanas", error);
      setErrorAduanas(true);
    } finally {
      setLoadingAduanas(false);
    }
  };

  const obtenerGenerados = async () => {
    if (!idCliente) return;
    setLoadingGenerados(true);
    setErrorGenerados(false);
    try {
      const res = await api.get(endpointGenerados(idCliente));
      setGenerados(Array.isArray(res.data) ? res.data : []);
    } catch (error) {
      console.error("Error cargando documentos generados", error);
      setErrorGenerados(true);
    } finally {
      setLoadingGenerados(false);
    }
  };

  useEffect(() => {
    obtenerDocumentos();
    obtenerAduanas();
  }, []);

  useEffect(() => {
    obtenerGenerados();
  }, [idCliente]);

  const generadosFiltrados = useMemo(() => {
    const q = normalizar(busquedaGenerados).trim();
    if (!q) return generados;
    return generados.filter(g =>
      normalizar(`${g.nombreArchivo} ${g.documento ?? ""} ${g.generadoPor ?? ""}`).includes(q)
    );
  }, [generados, busquedaGenerados]);

  // Aduanas de las que salen las patentes preseleccionadas:
  // las ligadas al cliente y, si no tiene, las de su prospecto
  const usaAduanasCliente = idAduanasCliente.length > 0;
  const idAduanasBase = usaAduanasCliente ? idAduanasCliente : idAduanasProspecto;

  useEffect(() => {
    if (!idProspecto || usaAduanasCliente) return;
    const obtenerAduanasProspecto = async () => {
      try {
        const res = await api.post(`/ventas/ObtenerProspectosById/?id=${idProspecto}`);
        setIdAduanasProspecto(res.data?.idAduanas ?? []);
      } catch (error) {
        console.error("Error cargando aduanas del prospecto", error);
      }
    };
    obtenerAduanasProspecto();
  }, [idProspecto, usaAduanasCliente]);

  // Preselecciona (una sola vez) las patentes de esas aduanas
  useEffect(() => {
    if (preseleccionAplicada || aduanas.length === 0 || idAduanasBase.length === 0) return;
    const base = new Set(idAduanasBase);
    setAduanasSeleccionadas(new Set(
      aduanas.filter(a => base.has(a.idAduana)).map(a => a.id)
    ));
    setPreseleccionAplicada(true);
  }, [aduanas, idAduanasBase, preseleccionAplicada]);

  // =========================
  // SELECCIÓN
  // =========================

  const alternarDocumento = (id) => {
    setDocsSeleccionados(prev => {
      const nuevo = new Set(prev);
      nuevo.has(id) ? nuevo.delete(id) : nuevo.add(id);
      return nuevo;
    });
  };

  const todosDocs = documentos.length > 0 && docsSeleccionados.size === documentos.length;

  const alternarTodosDocs = () => {
    setDocsSeleccionados(todosDocs ? new Set() : new Set(documentos.map(d => d.id)));
  };

  const docsConAduana = useMemo(
    () => documentos.filter(d => docsSeleccionados.has(d.id) && d.requiereAduana),
    [documentos, docsSeleccionados]
  );

  const patentes = useMemo(
    () => patentesDe(aduanas, aduanasSeleccionadas),
    [aduanas, aduanasSeleccionadas]
  );

  const faltaAduana = docsConAduana.length > 0 && patentes.length === 0;

  // Los documentos con aduana salen uno por patente
  const totalArchivos =
    docsSeleccionados.size - docsConAduana.length + docsConAduana.length * patentes.length;

  const puedeGenerar = docsSeleccionados.size > 0 && !faltaAduana && !generando;

  // =========================
  // GENERAR
  // =========================

  const generarDocumentos = async () => {

    if (!puedeGenerar) return;

    const confirmacion = await Swal.fire({
      icon: "question",
      title: "Generar documentos",
      html: `Se generarán <strong>${totalArchivos}</strong> archivo(s) para este cliente.
             ${docsConAduana.length > 0
               ? `<div style="text-align:left;margin-top:12px">Un documento por patente:<ul style="margin:6px 0 0;padding-left:1.2rem">${
                   patentes.map(p =>
                     `<li><strong>Patente ${escaparHtml(p.patente)}</strong>${p.agente ? ` (${escaparHtml(p.agente)})` : ""}: ${escaparHtml(unirConY(p.aduanas))}</li>`
                   ).join("")}</ul></div>`
               : ""}`,
      showCancelButton: true,
      confirmButtonText: "Generar",
      cancelButtonText: "Cancelar",
    });

    if (!confirmacion.isConfirmed) return;

    setGenerando(true);
    try {
      const generado = await generarYDescargar({
        documentos: [...docsSeleccionados],
        clientes: [Number(idCliente)],
        aduanas: docsConAduana.length > 0 ? [...aduanasSeleccionadas] : [],
        aduanasPorCliente: {},
      }, `${totalArchivos} archivo(s) para este cliente`);
      if (generado) obtenerGenerados();
    } finally {
      setGenerando(false);
    }
  };

  // =========================
  // VISTA
  // =========================

  return (
    <>

      {/* DOCUMENTOS */}
      <div className="dash-panel mb-4">

        <div className="dash-panel-header">

          <div className="da-paso-titulo">
            <span className="da-paso-numero">1</span>
            <div>
              <h5 className="dash-panel-titulo">Documentos altas</h5>
              <div className="dash-panel-subtitulo">
                {docsSeleccionados.size} de {documentos.length} seleccionados
              </div>
            </div>
          </div>

          <div className="d-flex gap-2 flex-wrap justify-content-end">
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary dash-btn"
              onClick={obtenerDocumentos}
              disabled={loadingDocs}
              title="Actualizar lista de documentos"
            >
              <FaSyncAlt /> Actualizar
            </button>
            <button
              type="button"
              className="btn btn-sm btn-outline-primary dash-btn"
              onClick={alternarTodosDocs}
              disabled={documentos.length === 0}
            >
              {todosDocs ? <><FaTimes /> Quitar todos</> : <><FaCheckDouble /> Seleccionar todos</>}
            </button>
          </div>

        </div>

        {loadingDocs && (
          <div className="dash-vacio">
            <div className="spinner-border text-primary" role="status" />
            <span>Cargando documentos…</span>
          </div>
        )}

        {!loadingDocs && errorDocs && (
          <div className="dash-vacio">
            <FaFileAlt />
            <span>No se pudo cargar la lista de documentos.</span>
          </div>
        )}

        {!loadingDocs && !errorDocs && documentos.length === 0 && (
          <div className="dash-vacio">
            <FaFileAlt />
            <span>No hay documentos configurados.</span>
          </div>
        )}

        {!loadingDocs && !errorDocs && documentos.length > 0 && (
          <div className="da-docs">
            {documentos.map((d) => {
              const activo = docsSeleccionados.has(d.id);
              return (
                <button
                  type="button"
                  key={d.id}
                  className={`da-doc ${activo ? "seleccionado" : ""}`}
                  onClick={() => alternarDocumento(d.id)}
                  aria-pressed={activo}
                  title={d.nombre}
                >
                  <span className="da-doc-check">{activo && <FaCheck />}</span>
                  <span className="dash-kpi-icono dash-tono-primary"><FaFileAlt /></span>
                  <span className="da-doc-texto">
                    <span className="da-doc-nombre">{d.nombre}</span>
                    {d.descripcion && <span className="da-doc-desc">{d.descripcion}</span>}
                    {d.requiereAduana && (
                      <span className="da-doc-desc">Requiere aduana · uno por patente</span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        )}

      </div>

      {/* ADUANAS (solo si algún documento la pide) */}
      {docsConAduana.length > 0 && (
        <div className="dash-panel mb-4">

          <div className="dash-panel-header">

            <div className="da-paso-titulo">
              <span className="da-paso-numero">2</span>
              <div>
                <h5 className="dash-panel-titulo">Aduanas</h5>
                <div className="dash-panel-subtitulo da-campos-docs">
                  Para: {docsConAduana.map(d => d.nombre).join(" · ")} · un documento por patente
                </div>
              </div>
            </div>

            {aduanasSeleccionadas.size > 0 && (
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary dash-btn"
                onClick={() => setAduanasSeleccionadas(new Set())}
              >
                <FaTimes /> Limpiar
              </button>
            )}

          </div>

          {loadingAduanas && (
            <div className="dash-vacio">
              <div className="spinner-border text-primary" role="status" />
              <span>Cargando aduanas…</span>
            </div>
          )}

          {!loadingAduanas && errorAduanas && (
            <div className="dash-vacio">
              <FaTimes />
              <span>No se pudo cargar el catálogo de aduanas.</span>
              <button type="button" className="btn btn-sm btn-outline-primary dash-btn" onClick={obtenerAduanas}>
                <FaSyncAlt /> Reintentar
              </button>
            </div>
          )}

          {!loadingAduanas && !errorAduanas && (
            <>
              {preseleccionAplicada && (
                <div className="da-subtitulo">
                  <FaInfoCircle />{" "}
                  <span>
                    {usaAduanasCliente
                      ? "Preseleccionadas según las aduanas ligadas al cliente"
                      : "Preseleccionadas según las aduanas registradas en el prospecto"}
                  </span>
                </div>
              )}

              <SelectorAduanas
                aduanas={aduanas}
                seleccion={aduanasSeleccionadas}
                onCambiar={setAduanasSeleccionadas}
              />

              {patentes.length > 0 && (
                <div className="da-patentes-chips">
                  {patentes.map(p => (
                    <span key={p.patente} className="da-patente-chip" title={p.agente}>
                      <strong>{p.patente}</strong> {unirConY(p.aduanas)}
                    </span>
                  ))}
                </div>
              )}
            </>
          )}

        </div>
      )}

      {/* RESUMEN */}
      <div className="dash-panel da-resumen">

        <div className="da-resumen-datos">
          <span><FaFileAlt /> <strong>{docsSeleccionados.size}</strong> documento(s)</span>
          <span className="da-resumen-total">
            Total: <strong>{totalArchivos.toLocaleString("es-MX")}</strong> archivo(s)
          </span>
          {faltaAduana && (
            <span className="da-resumen-falta">
              <FaInfoCircle /> Falta seleccionar aduana
            </span>
          )}
        </div>

        <button
          type="button"
          className="btn btn-primary dash-btn"
          onClick={generarDocumentos}
          disabled={!puedeGenerar}
        >
          <FaCogs /> Generar documentos
        </button>

      </div>

      {/* GENERADOS */}
      <div className="dash-panel mt-4">

        <div className="dash-panel-header">
          <div>
            <h5 className="dash-panel-titulo">Documentos generados</h5>
            <div className="dash-panel-subtitulo">
              {busquedaGenerados.trim()
                ? `${generadosFiltrados.length} de ${generados.length} archivo(s)`
                : `${generados.length} archivo(s) guardados en el servidor`}
            </div>
          </div>
          <button
            type="button"
            className="btn btn-sm btn-outline-secondary dash-btn"
            onClick={obtenerGenerados}
            disabled={loadingGenerados}
            title="Actualizar documentos generados"
          >
            <FaSyncAlt /> Actualizar
          </button>
        </div>

        {generados.length > 0 && (
          <div className="explorador-buscar docs-buscar mb-3">
            <FaSearch />
            <input
              type="text"
              placeholder="Buscar documento generado..."
              value={busquedaGenerados}
              onChange={(e) => setBusquedaGenerados(e.target.value)}
              aria-label="Buscar documento generado"
            />
          </div>
        )}

        {loadingGenerados ? (
          <div className="dash-vacio">
            <div className="spinner-border text-primary" role="status" />
            <span>Cargando documentos generados…</span>
          </div>
        ) : errorGenerados ? (
          <div className="dash-vacio">
            <FaTimes />
            <span>No se pudieron cargar los documentos generados.</span>
          </div>
        ) : generados.length === 0 ? (
          <div className="dash-vacio">
            <FaFolderOpen />
            <span>Aún no se han generado documentos para este cliente.</span>
          </div>
        ) : generadosFiltrados.length === 0 ? (
          <div className="dash-vacio">
            <FaSearch />
            <span>Ningún documento coincide con “{busquedaGenerados}”.</span>
          </div>
        ) : (
          <div className="docs-lista">
            <table className="table align-middle docs-tabla">
              <thead>
                <tr>
                  <th>Documento</th>
                  <th>Generó</th>
                  <th>Fecha</th>
                  <th className="text-end">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {generadosFiltrados.map((g) => {
                  const archivo = iconoArchivo(g.nombreArchivo);
                  return (
                    <tr key={g.id}>
                      <td>
                        <div className="docs-nombre">
                          <span className={`docs-icono docs-icono-${archivo.clase}`}>
                            {archivo.icono}
                          </span>
                          <div style={{ minWidth: 0 }}>
                            <div className="fw-semibold text-break">{g.nombreArchivo}</div>
                            <small className="docs-ext">{archivo.ext}</small>
                          </div>
                        </div>
                      </td>
                      <td>{g.generadoPor ?? "—"}</td>
                      <td className="text-nowrap">{formatoFecha(g.fechaGeneracion)}</td>
                      <td>
                        <div className="docs-acciones">
                          <button
                            type="button"
                            className="btn btn-sm btn-primary explorador-btn-icono"
                            onClick={() => setGeneradoVista(g)}
                            title="Ver documento"
                            aria-label="Ver documento"
                          >
                            <FaEye />
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-secondary explorador-btn-icono"
                            onClick={() => descargarGenerado(g)}
                            title="Descargar"
                            aria-label="Descargar"
                          >
                            <FaDownload />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

      </div>

      {generadoVista && (
        <VistaPreviaGenerado
          generado={generadoVista}
          onCerrar={() => setGeneradoVista(null)}
        />
      )}

    </>
  );
}

export default GenerarDocumentosCliente;
