import { useEffect, useRef, useState } from "react";
import { FaDownload, FaEye, FaTimes } from "react-icons/fa";

import { obtenerArchivoGenerado, descargarGenerado } from "./altasUtils";

/*
 * Vista previa de un documento de altas generado (Word o Excel) dentro de la página.
 *  - Word (.docx): docx-preview, conserva el formato del documento
 *  - Excel (.xlsx): SheetJS, cada hoja como tabla
 * Las librerías se cargan solo al abrir la vista previa.
 * Props: generado ({ id, nombreArchivo }), onCerrar
 */
// Tope de seguridad para la vista previa de Excel
const MAX_FILAS = 2000;
const MAX_COLUMNAS = 100;

// Las plantillas suelen declarar rangos enormes (ej. A1:XFD168 = 2.7 millones de celdas)
// y miles de celdas combinadas por dar formato a filas completas; dibujarlo todo congela
// el navegador. Se recorta la hoja a las celdas que existen y se ajustan las combinadas.
const recortarHoja = (XLSX, hoja) => {
  let maxR = -1;
  let maxC = -1;
  for (const clave of Object.keys(hoja)) {
    if (clave[0] === "!") continue;
    const { r, c } = XLSX.utils.decode_cell(clave);
    if (r > maxR) maxR = r;
    if (c > maxC) maxC = c;
  }
  if (maxR < 0) return { hoja: { ...hoja, "!ref": "A1:A1", "!merges": [] }, recortada: false };

  const recortada = maxR >= MAX_FILAS || maxC >= MAX_COLUMNAS;
  maxR = Math.min(maxR, MAX_FILAS - 1);
  maxC = Math.min(maxC, MAX_COLUMNAS - 1);

  return {
    hoja: {
      ...hoja,
      "!ref": XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: maxR, c: maxC } }),
      "!merges": (hoja["!merges"] || [])
        .filter(m => m.s.r <= maxR && m.s.c <= maxC)
        .map(m => ({ s: m.s, e: { r: Math.min(m.e.r, maxR), c: Math.min(m.e.c, maxC) } }))
        .filter(m => m.e.r > m.s.r || m.e.c > m.s.c),
    },
    recortada,
  };
};

function VistaPreviaGenerado({ generado, onCerrar }) {

  const contenedorWord = useRef(null);

  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [hojas, setHojas] = useState([]);        // Excel: [{ nombre, html }]
  const [hojaActiva, setHojaActiva] = useState(0);

  const extension = (generado.nombreArchivo || "").split(".").pop().toLowerCase();
  const esWord = extension === "docx";
  const esExcel = extension === "xlsx" || extension === "xls";

  useEffect(() => {
    let cancelado = false;

    const cargar = async () => {
      setCargando(true);
      setError("");
      setHojas([]);
      setHojaActiva(0);

      try {
        if (!esWord && !esExcel)
          throw new Error("Este tipo de archivo no tiene vista previa; descárgalo para abrirlo.");

        const archivo = await obtenerArchivoGenerado(generado.id);
        if (cancelado) return;

        if (esWord) {
          const { renderAsync } = await import("docx-preview");
          if (cancelado || !contenedorWord.current) return;
          contenedorWord.current.innerHTML = "";
          await renderAsync(archivo, contenedorWord.current, null, {
            className: "docx",
            inWrapper: true,
            ignoreLastRenderedPageBreak: true,
          });
        } else {
          const XLSX = await import("xlsx");
          const libro = XLSX.read(await archivo.arrayBuffer(), { type: "array" });
          if (cancelado) return;
          setHojas(libro.SheetNames.map((nombre) => {
            const { hoja, recortada } = recortarHoja(XLSX, libro.Sheets[nombre]);
            return {
              nombre,
              recortada,
              html: XLSX.utils.sheet_to_html(hoja, { header: "", footer: "" }),
            };
          }));
        }
      } catch (e) {
        console.error("Error en la vista previa", e);
        if (!cancelado)
          setError(e?.message?.startsWith("Este tipo") ? e.message : "No se pudo abrir el documento.");
      } finally {
        if (!cancelado) setCargando(false);
      }
    };

    cargar();
    return () => { cancelado = true; };
  }, [generado.id, esWord, esExcel]);

  // Cerrar con Escape
  useEffect(() => {
    const alPresionar = (e) => e.key === "Escape" && onCerrar();
    window.addEventListener("keydown", alPresionar);
    return () => window.removeEventListener("keydown", alPresionar);
  }, [onCerrar]);

  return (
    <>
      <div
        className="modal show d-block"
        tabIndex="-1"
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.target === e.currentTarget && onCerrar()}
      >
        <div className="modal-dialog modal-xl modal-dialog-centered">
          <div className="modal-content">

            <div className="modal-header">
              <div className="d-flex align-items-center gap-2" style={{ minWidth: 0 }}>
                <span className="explorador-modal-icono dash-tono-primary"><FaEye /></span>
                <h5 className="modal-title text-truncate" title={generado.nombreArchivo}>
                  {generado.nombreArchivo}
                </h5>
              </div>
              <div className="d-flex align-items-center gap-2 ms-2">
                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary dash-btn"
                  onClick={() => descargarGenerado(generado)}
                >
                  <FaDownload /> Descargar
                </button>
                <button type="button" className="btn-close" aria-label="Cerrar" onClick={onCerrar} />
              </div>
            </div>

            {esExcel && hojas.length > 1 && (
              <div className="vista-hojas">
                {hojas.map((h, i) => (
                  <button
                    type="button"
                    key={h.nombre}
                    className={`vista-hoja ${i === hojaActiva ? "activa" : ""}`}
                    onClick={() => setHojaActiva(i)}
                  >
                    {h.nombre}
                  </button>
                ))}
              </div>
            )}

            <div className="modal-body vista-doc-body">

              {cargando && (
                <div className="dash-vacio">
                  <div className="spinner-border text-primary" role="status" />
                  <span>Abriendo documento…</span>
                </div>
              )}

              {!cargando && error && (
                <div className="dash-vacio">
                  <FaTimes />
                  <span>{error}</span>
                </div>
              )}

              {/* Word: docx-preview dibuja aquí (debe existir desde el inicio) */}
              {esWord && (
                <div
                  ref={contenedorWord}
                  className="vista-word"
                  style={{ display: cargando || error ? "none" : "block" }}
                />
              )}

              {esExcel && !cargando && !error && hojas[hojaActiva]?.recortada && (
                <div className="alert alert-warning m-3 mb-0 py-2">
                  La hoja es muy grande: solo se muestran las primeras {MAX_FILAS} filas y {MAX_COLUMNAS} columnas.
                  Descárgala para verla completa.
                </div>
              )}

              {esExcel && !cargando && !error && hojas[hojaActiva] && (
                <div
                  className="vista-excel"
                  dangerouslySetInnerHTML={{ __html: hojas[hojaActiva].html }}
                />
              )}

            </div>

          </div>
        </div>
      </div>
      <div className="modal-backdrop show" />
    </>
  );
}

export default VistaPreviaGenerado;
