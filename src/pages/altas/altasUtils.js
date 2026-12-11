import api from "../../services/api";
import Swal from "sweetalert2";

// Lógica compartida entre la generación masiva (DocumentosAltas)
// y la generación dentro del detalle de un cliente (GenerarDocumentosCliente).

// Documentos (plantillas) disponibles para generar.
// Formato: [{ id, nombre, descripcion?, requiereAduana }]
//   requiereAduana: la plantilla usa aduana/patente (p. ej. carta encomienda)
export const ENDPOINT_DOCUMENTOS = "/altas/documentos-altas";

// Aduanas ligadas a agentes (dbo.prospectosAduanaAgenteOcaso):
//   [{ id (liga), idAduana, idAgente, seccion, aduana, patente, agenteAduanal }]
// Una aduana se repite una vez por cada agente/patente que tenga ligado.
export const ENDPOINT_ADUANAS = `${ENDPOINT_DOCUMENTOS}/aduanas`;

// Aduanas ligadas a cada cliente: { idCliente: [idAduana] } (idAduana del catálogo, no de la liga)
export const ENDPOINT_ADUANAS_CLIENTES = `${ENDPOINT_DOCUMENTOS}/aduanas-clientes`;

// ["Juárez", "Ojinaga", "Palomas"] -> "Juárez, Ojinaga y Palomas"
export const unirConY = (lista) =>
  lista.length <= 1 ? lista.join("") : `${lista.slice(0, -1).join(", ")} y ${lista[lista.length - 1]}`;

export const escaparHtml = (texto) =>
  String(texto).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));

export const listaAvisosHtml = (avisos) =>
  `<ul style="text-align:left;margin:0;padding-left:1.2rem">${avisos
    .map((a) => `<li style="margin-bottom:6px">${escaparHtml(a)}</li>`)
    .join("")}</ul>`;

// Agrupa las ligas aduana-agente seleccionadas por patente: un documento por patente
//   -> [{ patente, agente, aduanas: ["JUAREZ", ...] }]
export const patentesDe = (catalogo, seleccion) => {
  const mapa = new Map();
  catalogo
    .filter(a => seleccion.has(a.id))
    .forEach(a => {
      if (!mapa.has(a.patente)) mapa.set(a.patente, { agente: a.agenteAduanal, nombres: new Set() });
      mapa.get(a.patente).nombres.add(a.aduana);
    });
  return [...mapa.entries()]
    .map(([patente, { agente, nombres }]) => ({ patente, agente, aduanas: [...nombres].sort() }))
    .sort((x, y) => x.patente.localeCompare(y.patente, "es", { numeric: true }));
};

// =========================
// DESCARGA Y AVISOS
// =========================

const descargarArchivo = (blob, nombre) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nombre;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
};

// Content-Disposition: attachment; filename=...; filename*=UTF-8''...
const nombreDesdeEncabezado = (encabezado) => {
  if (!encabezado) return "Documentos Altas.zip";
  const utf8 = /filename\*=UTF-8''([^;]+)/i.exec(encabezado);
  if (utf8) return decodeURIComponent(utf8[1]);
  const simple = /filename="?([^";]+)"?/i.exec(encabezado);
  return simple ? simple[1] : "Documentos Altas.zip";
};

// Documentos omitidos que manda la API (JSON codificado para URL)
const leerAvisos = (encabezado) => {
  if (!encabezado) return [];
  try {
    return JSON.parse(decodeURIComponent(encabezado));
  } catch {
    return [];
  }
};

// Documentos ya generados de un cliente (guardados en files\DocumentosAltas\{idCliente}):
//   [{ id, idDocumentoAlta, documento, nombreArchivo, fechaGeneracion, generadoPor }]
export const endpointGenerados = (idCliente) => `${ENDPOINT_DOCUMENTOS}/generados/${idCliente}`;

// Archivo (Blob) de un documento generado, con el token de la sesión
export const obtenerArchivoGenerado = async (id) => {
  const res = await api.get(`${ENDPOINT_DOCUMENTOS}/generados/descargar/${id}`, {
    responseType: "blob",
  });
  return res.data;
};

// Descarga un documento generado
export const descargarGenerado = async (generado) => {
  try {
    descargarArchivo(await obtenerArchivoGenerado(generado.id), generado.nombreArchivo);
  } catch (error) {
    console.error("Error descargando documento generado", error);
    Swal.fire({
      icon: "error",
      title: "No se pudo descargar",
      text: "El archivo no se encontró en el servidor.",
    });
  }
};

// =========================
// PROGRESO DE LA GENERACIÓN
// =========================

// La API genera todo en una sola petición, así que las etapas del servidor avanzan
// por tiempo estimado (nunca se marcan como terminadas antes de que responda);
// el envío y la descarga sí muestran el avance real.
const ETAPAS_GENERACION = [
  { clave: "enviando", titulo: "Enviando solicitud" },
  { clave: "leyendo", titulo: "Leyendo constancias y expedientes", segundos: 0 },
  { clave: "llenando", titulo: "Llenando plantillas", segundos: 6 },
  { clave: "guardando", titulo: "Guardando en el servidor", segundos: 14 },
  { clave: "descargando", titulo: "Descargando archivo" },
];

const MENSAJES_ESPERA = [
  { desde: 20, texto: "Sigue trabajando: las constancias escaneadas se leen con OCR y pueden tardar." },
  { desde: 45, texto: "Varios clientes o documentos tardan más. No cierres esta ventana." },
  { desde: 90, texto: "Ya casi: el proceso continúa en el servidor, espera un poco más." },
];

const progresoHtml = (detalle) => `
  <div class="gd-progreso">
    ${detalle ? `<div class="gd-progreso-detalle">${escaparHtml(detalle)}</div>` : ""}
    <ol class="gd-etapas">
      ${ETAPAS_GENERACION.map((e) => `
        <li class="gd-etapa gd-pendiente" data-etapa="${e.clave}">
          <span class="gd-etapa-marca"></span>
          <span class="gd-etapa-titulo">${e.titulo}</span>
          <span class="gd-etapa-extra"></span>
        </li>`).join("")}
    </ol>
    <div class="gd-barra"><div class="gd-barra-relleno"></div></div>
    <div class="gd-progreso-pie">
      <span class="gd-tiempo">0 s</span>
      <span class="gd-espera"></span>
    </div>
  </div>`;

const formatoTiempo = (s) => (s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, "0")} s`);

const formatoPeso = (bytes) =>
  bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

// Abre el modal de progreso y devuelve funciones para avanzarlo
const abrirProgreso = (detalle) => {

  let actual = -1;
  let segundos = 0;
  let reloj = null;
  let terminado = false;

  const raiz = () => Swal.getHtmlContainer();

  const pintar = () => {
    const contenedor = raiz();
    if (!contenedor) return;
    contenedor.querySelectorAll(".gd-etapa").forEach((li, i) => {
      li.className = `gd-etapa ${i < actual ? "gd-hecha" : i === actual ? "gd-actual" : "gd-pendiente"}`;
      if (i !== actual) li.querySelector(".gd-etapa-extra").textContent = "";
    });
    // Barra: cada etapa terminada suma su parte; la actual, media parte
    const porcentaje = Math.min(97, ((Math.max(actual, 0) + 0.5) / ETAPAS_GENERACION.length) * 100);
    contenedor.querySelector(".gd-barra-relleno").style.width = `${porcentaje}%`;
  };

  const irA = (clave, extra = "") => {
    const indice = ETAPAS_GENERACION.findIndex((e) => e.clave === clave);
    if (indice > actual) {
      actual = indice;
      pintar();
    }
    const li = raiz()?.querySelector(`[data-etapa="${clave}"] .gd-etapa-extra`);
    if (li && indice === actual) li.textContent = extra;
  };

  // Mientras el servidor trabaja, avanza las etapas estimadas
  const servidorTrabajando = () => {
    if (reloj || terminado) return;
    irA("leyendo");
    reloj = setInterval(() => {
      segundos += 1;
      const contenedor = raiz();
      if (!contenedor) return;
      contenedor.querySelector(".gd-tiempo").textContent = formatoTiempo(segundos);
      const mensaje = [...MENSAJES_ESPERA].reverse().find((m) => segundos >= m.desde);
      contenedor.querySelector(".gd-espera").textContent = mensaje ? mensaje.texto : "";
      const siguiente = ETAPAS_GENERACION.find(
        (e, i) => i > actual && e.segundos !== undefined && segundos >= e.segundos);
      if (siguiente) irA(siguiente.clave);
    }, 1000);
  };

  const detener = () => {
    terminado = true;
    clearInterval(reloj);
    reloj = null;
  };

  Swal.fire({
    title: "Generando documentos…",
    html: progresoHtml(detalle),
    width: 520,
    allowOutsideClick: false,
    allowEscapeKey: false,
    showConfirmButton: false,
    // Respaldo por si el navegador no reporta el avance del envío (cuerpos pequeños)
    didOpen: () => {
      irA("enviando");
      setTimeout(servidorTrabajando, 800);
    },
    willClose: detener,
  });

  return { irA, servidorTrabajando, detener };
};

// =========================
// RESULTADO DE LA GENERACIÓN
// =========================

// Bloque de una lista de avisos: "error" (no se generó) o "revisar" (se generó, revisar datos)
const bloqueAvisosHtml = (tipo, titulo, descripcion, avisos) => `
  <div class="gd-bloque gd-bloque-${tipo}">
    <div class="gd-bloque-titulo">
      <span class="gd-bloque-icono">${tipo === "error" ? "✕" : "!"}</span>
      ${titulo} <span class="gd-bloque-cuenta">${avisos.length}</span>
    </div>
    <div class="gd-bloque-descripcion">${descripcion}</div>
    ${listaAvisosHtml(avisos)}
  </div>`;

const mostrarResultado = (omitidos, revisiones) => {

  if (omitidos.length === 0 && revisiones.length === 0) {
    Swal.fire({
      icon: "success",
      title: "Documentos generados",
      timer: 1800,
      showConfirmButton: false,
    });
    return;
  }

  const bloques = [
    omitidos.length > 0
      ? bloqueAvisosHtml("error", "No se generaron",
          "Estos documentos <strong>no</strong> se descargaron; corrige el motivo y vuelve a generarlos.", omitidos)
      : "",
    revisiones.length > 0
      ? bloqueAvisosHtml("revisar", "Generados, verifica los datos",
          "Estos documentos <strong>sí</strong> se generaron y descargaron; revisa los datos indicados antes de usarlos.", revisiones)
      : "",
  ].join("");

  Swal.fire({
    icon: omitidos.length > 0 ? "warning" : "info",
    title: omitidos.length > 0 ? "Algunos documentos no se generaron" : "Documentos generados con datos por verificar",
    html: `<div class="gd-resultado">${bloques}</div>`,
    width: 680,
    confirmButtonText: "Entendido",
  });
};

// Llama a la API de generación, descarga el archivo (.docx o .zip)
// y muestra el resultado (éxito, documentos omitidos, datos por revisar o error).
// La API además los guarda en el servidor, en la tabla y en el historial del cliente.
// payload: { documentos, clientes, aduanas, aduanasPorCliente }
// detalle (opcional): texto para el modal de progreso, ej. "3 archivo(s) para 2 cliente(s)"
// Devuelve true si se generó al menos un archivo.
export const generarYDescargar = async (payload, detalle) => {

  const progreso = abrirProgreso(detalle);

  try {

    const res = await api.post(`${ENDPOINT_DOCUMENTOS}/generar`, payload, {
      responseType: "blob",
      onUploadProgress: (e) => {
        // Enviado: a partir de aquí el servidor está trabajando
        if (!e.total || e.loaded >= e.total) progreso.servidorTrabajando();
      },
      onDownloadProgress: (e) => {
        progreso.detener();
        const avance = e.total ? ` ${Math.round((e.loaded / e.total) * 100)}%` : "";
        progreso.irA("descargando", `${formatoPeso(e.loaded)}${avance}`);
      },
    });

    progreso.detener();
    descargarArchivo(res.data, nombreDesdeEncabezado(res.headers["content-disposition"]));

    mostrarResultado(
      leerAvisos(res.headers["x-generacion-avisos"]),
      leerAvisos(res.headers["x-generacion-revisiones"]));

    return true;

  } catch (error) {

    progreso.detener();

    // Con responseType "blob" el error JSON también llega como blob
    let mensaje = "No se pudieron generar los documentos.";
    let avisos = [];

    try {
      const data = JSON.parse(await error.response.data.text());
      mensaje = data.message || mensaje;
      avisos = data.avisos || [];
    } catch {
      console.error(error);
    }

    Swal.fire({
      icon: "error",
      title: mensaje,
      html: avisos.length > 0
        ? `<div class="gd-resultado">${bloqueAvisosHtml("error", "No se generaron",
            "Ningún documento se descargó; corrige el motivo y vuelve a generarlos.", avisos)}</div>`
        : undefined,
      width: avisos.length > 0 ? 680 : undefined,
    });

    return false;
  }
};
