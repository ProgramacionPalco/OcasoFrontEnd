import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import api from "../../services/api";
import ContactoForm from "../../components/ContactoForm";
import MainLayout from "../../layouts/MainLayout";
import UploadDocumentos from "../../components/UploadDocumentos";
import { FaCheckCircle, FaTimesCircle, FaClock } from "react-icons/fa";
import {
  FaUserPlus,
  FaFileUpload,
  FaDownload,
  FaHistory,
  FaExclamationTriangle,
  FaInfoCircle,
  FaAddressBook,
  FaFolderOpen,
  FaChartLine,
  FaUserTie,
  FaBan,
  FaClipboardCheck,
  FaFileAlt,
  FaEye,
  FaTrashAlt,
  FaFilePdf,
  FaFileWord,
  FaFileExcel,
  FaFileImage,
  FaEnvelope,
  FaPhoneAlt,
  FaMobileAlt,
  FaFileSignature,
  FaSearch,
  FaBuilding,
  FaHandshake,
  FaTruck,
  FaShippingFast,
  FaFileImport,
  FaConciergeBell,
  FaWarehouse,
  FaIdCard,
  FaMapMarkerAlt,
  FaEdit,
  FaSave,
  FaUsers,
  FaCalendarCheck,
} from "react-icons/fa";
import GenerarDocumentosCliente from "../altas/GenerarDocumentosCliente";
import AduanasSelect from "../prospectos/components/AduanasSelect";
import HistorialCliente from "./components/HistorialCliente";
import Swal from "sweetalert2";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import "dayjs/locale/es";
import Select from "react-select";
import { alertaError, alertaExito, mensajeDeError } from "../../utils/alertas";

dayjs.extend(relativeTime);
dayjs.locale("es");
// ==============================
// Helpers visuales de documentos
// ==============================
const estadoVencimiento = (fecha) => {
  if (!fecha) return { tono: "sin", texto: "" };
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  const f = new Date(fecha);
  f.setHours(0, 0, 0, 0);
  const dias = Math.round((f - hoy) / 86400000);
  if (dias < 0) return { tono: "vencido", texto: "Vencido" };
  if (dias === 0) return { tono: "proximo", texto: "Vence hoy" };
  if (dias <= 30) return { tono: "proximo", texto: `${dias} días` };
  return { tono: "ok", texto: `${dias} días` };
};

const iniciales = (nombre) =>
  (nombre || "?")
    .trim()
    .split(/s+/)
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase())
    .join("");

const tipoArchivo = (ruta) => {
  const ext = (ruta || "").split(".").pop().toLowerCase();
  if (ext === "pdf") return { clase: "pdf", icono: <FaFilePdf />, ext: "PDF" };
  if (ext === "doc" || ext === "docx") return { clase: "word", icono: <FaFileWord />, ext: ext.toUpperCase() };
  if (ext === "xls" || ext === "xlsx") return { clase: "excel", icono: <FaFileExcel />, ext: ext.toUpperCase() };
  if (["jpg", "jpeg", "png", "gif", "webp"].includes(ext)) return { clase: "imagen", icono: <FaFileImage />, ext: ext.toUpperCase() };
  return { clase: "otro", icono: <FaFileAlt />, ext: ext ? ext.toUpperCase() : "ARCHIVO" };
};

const FILE_SERVER = "http://192.168.1.234:9099";

// Minúsculas y sin acentos, para buscar "constancia" y encontrar "Constáncia"
const normalizarTexto = (texto) =>
  (texto || "")
    .toString()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");

const coincideBusqueda = (texto, busqueda) =>
  normalizarTexto(texto).includes(normalizarTexto(busqueda).trim());

const FILTROS_REQUERIDOS = [
  { valor: "todos", texto: "Todos" },
  { valor: "pendiente", texto: "Pendientes" },
  { valor: "vencido", texto: "Vencidos" },
  { valor: "subido", texto: "Subidos" },
];

const estadoRequerido = (doc) =>
  doc.vencido ? "vencido" : doc.subido ? "subido" : "pendiente";

// ==============================
// Helpers de la pestaña Datos prospección
// ==============================

// Lista de chips; si no hay elementos muestra un guion
// =========================
// Pestaña Información
// =========================

const TIPOS_OPERACION = { 1: "Importación", 2: "Exportación", 3: "Ambos" };

const CAMPOS_DIRECCION = [
  { campo: "calle", etiqueta: "Calle", col: "col-md-6" },
  { campo: "numero", etiqueta: "Número exterior", col: "col-6 col-md-3" },
  { campo: "numeroInterior", etiqueta: "Número interior", col: "col-6 col-md-3" },
  { campo: "colonia", etiqueta: "Colonia", col: "col-md-6" },
  { campo: "cp", etiqueta: "Código postal", col: "col-6 col-md-2" },
  { campo: "ciudad", etiqueta: "Ciudad", col: "col-6 col-md-4" },
  { campo: "estado", etiqueta: "Estado", col: "col-6 col-md-6" },
  { campo: "pais", etiqueta: "País", col: "col-6 col-md-6" },
];

const EMPRESAS_SERVICIO = [
  { campo: "servicioPalco", nombre: "Palco Consorcio" },
  { campo: "servicioSLP", nombre: "Servicios Logísticos Palco" },
  { campo: "servicioMAYA", nombre: "S.G.L. Maya" },
  { campo: "servicioOla", nombre: "Ola Logistics" },
];

const nombreAduana = (a) => (a.seccion ? `${a.seccion} - ${a.nombre}` : a.nombre);

// Valor de texto o guion si está vacío
const textoOVacio = (valor) =>
  valor !== null && valor !== undefined && String(valor).trim() !== ""
    ? valor
    : <span className="text-muted">—</span>;

function Chips({ items }) {
  if (!items?.length) return <span className="text-muted">—</span>;
  return (
    <div className="pros-chips">
      {items.map((t) => (
        <span key={t} className="pros-chip">{t}</span>
      ))}
    </div>
  );
}

// Nivel de urgencia con el color de las pastillas de estatus
const claseUrgencia = (nivel) => {
  const n = normalizarTexto(nivel);
  if (n.includes("alta") || n.includes("urgente")) return "estatus-negado";
  if (n.includes("media")) return "estatus-borrador";
  if (n.includes("baja")) return "estatus-activo";
  return "estatus-borrador";
};

// Booleano como pastilla Sí/No (null = sin dato)
const SiNo = ({ valor }) =>
  valor === null || valor === undefined ? <span className="text-muted">—</span> : (
    <span className={`estatus-pastilla ${valor ? "estatus-activo" : "estatus-borrador"}`}>
      <span className="estatus-punto" />
      {valor ? "Sí" : "No"}
    </span>
  );

const obtenerHistorial = async () => {
  const res = await api.get(`/altas/clientes/${id}/historial`);

  setEventos(res.data);
};

function DetalleCliente() {
  const { id } = useParams();
  const [cliente, setCliente] = useState(null);
  const [loading, setLoading] = useState(true);
  const [mostrarForm, setMostrarForm] = useState(false);
  const [permisos, setPermisos] = useState([]);
  const [historialDocs, setHistorialDocs] = useState([]);
  const [mostrarHistorial, setMostrarHistorial] = useState(false);
  const [resumen, setResumen] = useState({
    contactos: 0,
    documentosSubidos: 0,
    documentosObligatorios: 0,
    porcentajeCompleto: 0,
  });
  const [nuevoDoc, setNuevoDoc] = useState({
    idDocumento: "",
    fechaVencimiento: null,
  });
  const [mostrarModalServicio, setMostrarModalServicio] = useState(false);
  const [motivoNegacion, setMotivoNegacion] = useState("");
  const [comentarioReactivacion, setComentarioReactivacion] = useState("");

  //console.log(permisos);
  const permisoModulo = (ruta) => {
    return permisos.find((p) => p.ruta?.toLowerCase() === ruta.toLowerCase());
  };

  const puedeSubirDocumentos = permisoModulo("/clientes")?.puedeCrear;

  const puedeSubirCotizaciones = permisoModulo("/cotizaciones")?.puedeCrear;

  const [modoEdicion, setModoEdicion] = useState(false);
  const [clienteEditado, setClienteEditado] = useState({});
  const [catalogoDocs, setCatalogoDocs] = useState([]);
  const [docsRequeridos, setDocsRequeridos] = useState([]);
  const [tabActiva, setTabActiva] = useState("info");
  const [docPreview, setDocPreview] = useState(null);
  const [eventos, setEventos] = useState([]);
  const tieneContactos = cliente?.contactos?.length > 0;
  const [catalogoEjecutivos, setCatalogoEjecutivos] = useState([]);
  const [catalogoEjecutivosVentas, setCatalogoEjecutivosVentas] = useState([]);
  const [noAplica, setNoAplica] = useState(false);

  // Pestaña Documentos: un solo buscador para subidos y requeridos, filtros rápidos y panel de carga plegable
  const [busquedaDocs, setBusquedaDocs] = useState("");
  const [filtroSubidos, setFiltroSubidos] = useState("todos");
  const [filtroRequeridos, setFiltroRequeridos] = useState("todos");
  const [busquedaRequeridos, setBusquedaRequeridos] = useState("");
  const [mostrarCarga, setMostrarCarga] = useState(false);
  const agregarDocRef = useRef(null);
  const subidosRef = useRef(null);

  const [prospectoPorCliente, setProspectoPorCliente] = useState({
    id: "",
    idProspecto: "",
    idCliente: "",
    fechaRegistro: "",
  });

  const [prospecto, setProspecto] = useState({
    id: "",
    nombre: "",
    idTipoEmpresa: "",
    tipoContacto: "",
    fechaContacto: "",
    aduanas: "",
    rutasOperacion: "",
    volumenEstimadoMensual: "",
    mercanciasProductos: "",
    asuntoCorreo: "",
    nivelUrgencia: "",
    comentarios: "",
    idEjecutivo: "",
    idEjecutivoAltas: "",
    tipoOperacion: "",
    fechaRegistro: "",
    idEstatus: "",
  });
  const [tipoEmpresa, setTipoEmpresa] = useState([]);

  const [serviciosRegistrados, setServiciosRegistrados] = useState(null);
  const [servicios, setServicios] = useState([]);

  const verHistorialDocumento = async (idDocumento) => {
    try {
      const res = await api.get(
        `/altas/clientes/${id}/documentos/${idDocumento}/historial`,
      );

      setHistorialDocs(res.data);
      setMostrarHistorial(true);
    } catch (error) {
      console.error("Error cargando historial del documento", error);

      Swal.fire({
        icon: "error",
        title: "Error",
        text: "No se pudo cargar el historial del documento",
      });
    }
  };

  const descargarExpediente = async () => {
    try {
      const response = await api.get(
        `/altas/clientes/${id}/descargar-expediente`,
        {
          responseType: "blob",
        },
      );

      const blob = new Blob([response.data], {
        type: "application/zip",
      });

      const url = window.URL.createObjectURL(blob);

      const link = document.createElement("a");

      link.href = url;

      const disposition = response.headers["content-disposition"];

      let nombre = "expediente.zip";

      if (disposition) {
        const match = disposition.match(/filename="(.+)"/);

        if (match?.[1]) {
          nombre = match[1];
        }
      }

      link.setAttribute("download", nombre);

      document.body.appendChild(link);

      link.click();

      link.remove();
    } catch (error) {
      console.error(error);

      Swal.fire({
        icon: "error",
        title: "Error",
        text: "No se pudo descargar el expediente",
      });
    }
  };

  const descargarDocumento = (idDocumento) => {
    window.open(
      `${api.defaults.baseURL}/altas/clientes/documentos/descargar/${idDocumento}`,
      "_blank",
    );
  };

  const eliminarDocumento = async (idDocumento) => {
    const confirm = await Swal.fire({
      title: "¿Eliminar documento?",
      text: "El documento se eliminará del expediente",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Sí, eliminar",
    });

    if (!confirm.isConfirmed) return;

    try {
      const res = await api.delete(`/altas/clientes/documentos/${idDocumento}`);

      //console.log(res); // para ver la respuesta real

      if (res.status >= 200 && res.status < 300) {
        Swal.fire({
          icon: "success",
          title: "Documento eliminado",
        });

        await recargarCliente();
      }
    } catch (err) {
      console.log(err);

      Swal.fire({
        icon: "error",
        title: "Error al eliminar documento",
        text: err.response?.data?.message || "Error inesperado",
      });
    }
  };

  const obtenerDetalle = async () => {
    try {
      const res = await api.get(`/altas/clientes/${id}`);

      setCliente(res.data);
      setClienteEditado({
        ...res.data,
        activo: res.data.activo ?? 1,
      }); // ← importante para edición
    } catch (error) {
      console.error("Error cargando detalle", error);
    } finally {
      setLoading(false);
    }
  };

  const cambiarEstatus = async () => {
    try {
      await api.put(`/altas/clientes/${id}/estatus`, {
        nuevoEstadoId: 3,
      });

      alertaExito("Cliente activado", "El cliente se activó correctamente.");
      recargarCliente();
    } catch (error) {
      alertaError("No se pudo activar", mensajeDeError(error, "No fue posible activar el cliente."));
    }
  };

  const cambiarCampo = (campo, valor) =>
    setClienteEditado((prev) => ({ ...prev, [campo]: valor }));

  const guardarCambios = async () => {
    try {
      const payload = {
        RFC: clienteEditado.rfc,

        TipoClienteId: clienteEditado.tipoClienteId
          ? parseInt(clienteEditado.tipoClienteId)
          : null,

        activo: clienteEditado.activo === 1 ? 1 : 0,

        personaFM: clienteEditado.personaFM,

        calle: clienteEditado.calle,
        numero: clienteEditado.numero,
        numeroInterior: clienteEditado.numeroInterior,
        colonia: clienteEditado.colonia,
        cp: clienteEditado.cp,
        ciudad: clienteEditado.ciudad,
        estado: clienteEditado.estado,
        pais: clienteEditado.pais,

        idEjecutivo: clienteEditado.idEjecutivo
          ? parseInt(clienteEditado.idEjecutivo)
          : null,

        ejecutivoVentaId: clienteEditado.ejecutivoVentaId
          ? parseInt(clienteEditado.ejecutivoVentaId)
          : null,

        servicioPalco: clienteEditado.servicioPalco ?? 0,
        servicioSLP: clienteEditado.servicioSLP ?? 0,
        servicioMAYA: clienteEditado.servicioMAYA ?? 0,
        servicioOla: clienteEditado.servicioOla ?? 0,

        idRazon: clienteEditado.idRazon ?? 1,

        idAduanas: clienteEditado.idAduanas ?? [],
      };

      //console.log("Payload enviado:", payload);

      await api.put(`/altas/clientes/${id}`, payload);

      await recargarCliente();

      setModoEdicion(false);

      Swal.fire({
        icon: "success",
        title: "Cliente actualizado",
        text: "La información del cliente se guardó correctamente.",
        confirmButtonColor: "#3085d6",
        confirmButtonText: "Aceptar",
      });
    } catch (error) {
      //console.error("Error actualización:", error.response?.data);

      Swal.fire({
        icon: "error",
        title: "Error",
        text: "No se pudo actualizar el cliente.",
        confirmButtonColor: "#d33",
      });
    }
  };

  const negarServicio = async () => {
    if (!motivoNegacion.trim()) {
      Swal.fire({
        icon: "warning",
        title: "Motivo requerido",
        text: "Debe indicar por qué se negó el servicio",
      });

      return;
    }

    try {
      await api.put(`/altas/clientes/${id}/negar-servicio`, {
        motivo: motivoNegacion,
      });

      setMostrarModalServicio(false);

      await recargarCliente();

      await cargarHistorial();

      Swal.fire({
        icon: "success",
        title: "Servicio negado",
      });
    } catch {
      Swal.fire({
        icon: "error",
        title: "Error",
        text: "No se pudo actualizar",
      });
    }
  };

  const reactivarServicio = async () => {
    const confirm = await Swal.fire({
      title: "Reactivar cliente",

      text: "¿Desea habilitar nuevamente este expediente?",

      icon: "question",

      showCancelButton: true,

      confirmButtonText: "Reactivar",
    });

    if (!confirm.isConfirmed) return;

    try {
      await api.put(`/altas/clientes/${id}/reactivar-servicio`);

      await recargarCliente();

      await cargarHistorial();

      Swal.fire({
        icon: "success",
        title: "Cliente reactivado",
      });
    } catch {
      Swal.fire({
        icon: "error",
        title: "Error",
      });
    }
  };

  const obtenerResumen = async () => {
    try {
      const res = await api.get(`/altas/clientes/${id}/resumen`);
      setResumen(res.data);
    } catch (error) {
      console.error("Error cargando resumen", error);
    }
  };
  const verDocumento = (ruta) => {
    const url = `${import.meta.env.VITE_API_URL}/documentos/ver?ruta=${encodeURIComponent(ruta)}`;
    window.open(url, "_blank");
  };

  const obtenerCatalogoDocs = async () => {
    try {
      const res = await api.get("/catalogos/documentos?page=1&pageSize=100");
      setCatalogoDocs(res.data.data);
    } catch (error) {
      console.error("Error cargando catálogo documentos", error);
    }
  };

  const obtenerDocsRequeridos = async () => {
    try {
      const res = await api.get(`/altas/clientes/${id}/documentos-requeridos`);
      setDocsRequeridos(res.data);
    } catch (error) {
      console.error("Error cargando documentos requeridos", error);
    }
  };

  const recargarCliente = async () => {
    const [clienteRes, resumenRes, docsReqRes] = await Promise.all([
      api.get(`/altas/clientes/${id}`),
      api.get(`/altas/clientes/${id}/resumen`),
      api.get(`/altas/clientes/${id}/documentos-requeridos`),
    ]);

    setCliente(clienteRes.data);
    setClienteEditado(clienteRes.data);
    setResumen(resumenRes.data);
    setDocsRequeridos(docsReqRes.data);
  };

  const cargarHistorial = async () => {
    try {
      const res = await api.get(`/altas/clientes/${id}/historial`);

      setEventos(res.data);
    } catch (error) {
      console.error("Error cargando historial", error);
    }
  };

  const obtenerProspectoPorCliente = async () => {
    try {
      const res = await api.post(
        `/ventas/obtenerProspectoPorCliente/?idCliente=${id}`,
      );

      setProspectoPorCliente(res.data);
    } catch (error) {
      console.error("Error cargando id prospecto", error);
    }
  };

  const obtenerProspecto = async () => {
    try {
      const res = await api.post(
        `/ventas/ObtenerProspectosById/?id=${prospectoPorCliente.idProspecto}`,
      );

      setProspecto(res.data);
    } catch (error) {
      console.error("Status:", error.response?.status);
      console.error("Error API:", error.response?.data);
      console.error("Errors:", error.response?.data?.errors);
    }
  };

  const obtenerServiciosRegistrados = async () => {
    try {
      const id = Number(prospecto.id);
      const res = await api.post(
        `/ventas/obtenerServiciosRegistrados/?idProspecto=${prospectoPorCliente.idProspecto}`,
      );

      setServiciosRegistrados(res.data);
    } catch (error) {
      console.error("Status:", error.response?.status);
      console.error("Error API:", error.response?.data);
      console.error("Errors:", error.response?.data?.errors);
    }
  };

  const obtenerServicios = async () => {
    try {
      const res = await api.post("/ventas/obtenerServicios");

      setServicios(res.data);
    } catch (error) {
      console.error("Error:", error.response?.data);
      console.error("Status:", error.response?.status);
    }
  };

  const obtenerTipoEmpresa = async () => {
    try {
      const res = await api.post("/ventas/obtenerTipoEmpresa");
      setTipoEmpresa(res.data);
    } catch (error) {
      console.log(error.response?.data);
    }
  };

  useEffect(() => {
    const cargarDatos = async () => {
      try {
        const [
          clienteRes,
          resumenRes,
          docsRes,
          requeridosRes,
          ejecutivosRes,
          ejecutivosVentasRes,
          permisosRes,
        ] = await Promise.all([
          api.get(`/altas/clientes/${id}`),
          api.get(`/altas/clientes/${id}/resumen`),
          api.get("/catalogos/documentos?page=1&pageSize=100"),
          api.get(`/altas/clientes/${id}/documentos-requeridos`),
          api.get("/catalogos/ejecutivos"),
          api.get("/catalogos/ejecutivosVentas"),
          api.get("/seguridad/mis-permisos"),
        ]);

        setCliente(clienteRes.data);
        setClienteEditado(clienteRes.data);
        setResumen(resumenRes.data);
        setCatalogoDocs(docsRes.data.data);
        setDocsRequeridos(requeridosRes.data);
        setCatalogoEjecutivos(ejecutivosRes.data);
        setCatalogoEjecutivosVentas(ejecutivosVentasRes.data);
        setPermisos(permisosRes.data);
      } catch (error) {
        console.error("Error cargando datos", error);
      } finally {
        setLoading(false);
      }
    };

    cargarDatos();
    obtenerProspectoPorCliente();
  }, [id]);

  if (loading) {
    return (
      <div className="container-fluid dash">
        <div className="dash-panel">
          <div className="dash-vacio">
            <div className="spinner-border text-primary" role="status" />
            <span>Cargando expediente…</span>
          </div>
        </div>
      </div>
    );
  }

  if (!cliente) {
    return (
      <div className="container-fluid dash">
        <div className="dash-panel">
          <div className="dash-vacio">
            <FaExclamationTriangle />
            <span>No se encontró el cliente.</span>
          </div>
        </div>
      </div>
    );
  }

  const inicial = (txt) => (txt || "?").trim().charAt(0).toUpperCase();

  const porcentajeExpediente = Number(resumen?.porcentajeCompleto || 0);
  const tonoExpediente =
    porcentajeExpediente >= 80 ? "success" : porcentajeExpediente >= 50 ? "warning" : "danger";

  const PESTANAS = [
    { clave: "info", texto: "Información", icono: <FaInfoCircle /> },
    { clave: "contactos", texto: "Contactos", icono: <FaAddressBook />, cuenta: resumen?.contactos },
    { clave: "documentos", texto: "Documentos", icono: <FaFolderOpen /> },
    // Misma regla de permiso que la generación masiva (menú Altas → Documentos)
    ...(permisoModulo("/altas/documentos")?.puedeVer
      ? [{ clave: "documentosAltas", texto: "Documentos altas", icono: <FaFileSignature /> }]
      : []),
    { clave: "historial", texto: "Historial", icono: <FaHistory /> },
    { clave: "prospeccion", texto: "Datos prospección", icono: <FaChartLine /> },
  ];

  const cambiarPestana = (clave) => {
    if (clave === "historial") {
      setTabActiva("historial");
      cargarHistorial();
      return;
    }
    if (clave === "prospeccion") {
      if (prospectoPorCliente?.idProspecto) {
        obtenerProspecto();
        obtenerServicios();
        obtenerTipoEmpresa();
        obtenerServiciosRegistrados();
      }
      setTabActiva("prospeccion");
      return;
    }
    setTabActiva(clave);
  };

  return (
    <div className="container-fluid dash detalle-cliente">

      {/* ========================= */}
      {/* ENCABEZADO DEL CLIENTE */}
      {/* ========================= */}

      <div className="detalle-hero mb-4">

        <div className="detalle-hero-cuerpo">

          <div className="detalle-identidad">

            <span className="detalle-avatar">{inicial(cliente.razonSocial)}</span>

            <div style={{ minWidth: 0 }}>
              <span className="dash-eyebrow">Expediente de cliente · #{cliente.id ?? id}</span>
              <h2 className="detalle-nombre text-break">{cliente.razonSocial}</h2>

              <div className="detalle-chips">
                <span className="detalle-chip detalle-chip-rfc">RFC {cliente.rfc}</span>

                {cliente.servicioNegado ? (
                  <span className="detalle-chip detalle-chip-negado">
                    <span className="estatus-punto" /> Servicio negado
                  </span>
                ) : cliente.estadoClienteId === 3 ? (
                  <span className="detalle-chip detalle-chip-activo">
                    <span className="estatus-punto" /> Activo
                  </span>
                ) : (
                  <span className="detalle-chip detalle-chip-borrador">
                    <span className="estatus-punto" /> Borrador
                  </span>
                )}

                <span className="detalle-chip">
                  {cliente.personaFM === "F" ? "Persona Física" : "Persona Moral"}
                </span>
              </div>
            </div>

          </div>

          <div className="detalle-ejecutivos">

            {/* Ejecutivo altas */}
            <div className="detalle-ejecutivo">
              <span className="detalle-ejecutivo-avatar">
                <FaUserTie />
              </span>
              <div style={{ minWidth: 0 }}>
                <div className="detalle-ejecutivo-rol">Ejecutivo de altas</div>
                <div className="detalle-ejecutivo-nombre">
                  {modoEdicion ? (
                    <select
                      className="form-select form-select-sm"
                      value={clienteEditado.ejecutivoVentaId || ""}
                      onChange={(e) =>
                        setClienteEditado({
                          ...clienteEditado,
                          ejecutivoVentaId: e.target.value,
                        })
                      }
                    >
                      <option value="">No asignado</option>

                      {catalogoEjecutivosVentas.map((e) => (
                        <option key={e.id} value={e.id}>
                          {e.nombre}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <span>{cliente.ejecutivoNombreVenta || "No asignado"}</span>
                  )}
                </div>
              </div>
            </div>

            {/* Ejecutivo ventas */}
            <div className="detalle-ejecutivo">
              <span className="detalle-ejecutivo-avatar">
                <FaChartLine />
              </span>
              <div style={{ minWidth: 0 }}>
                <div className="detalle-ejecutivo-rol">Ejecutivo de ventas</div>
                <div className="detalle-ejecutivo-nombre">
                  {modoEdicion ? (
                    <select className="form-select form-select-sm">
                      <option value="">No asignado</option>
                    </select>
                  ) : (
                    <span>{cliente.ejecutivoNombreVentasProspecto || "No asignado"}</span>
                  )}
                </div>
              </div>
            </div>

          </div>

        </div>

        {cliente.estadoClienteId !== 3 && (
          <div className="detalle-hero-pie">
            <span>
              <FaClock /> Este cliente está en borrador. Actívalo cuando el expediente esté completo.
            </span>
            <button className="btn btn-success dash-btn" onClick={cambiarEstatus}>
              <FaCheckCircle /> Activar cliente
            </button>
          </div>
        )}

      </div>

      {/* ========================= */}
      {/* ALERTA CONTACTOS */}
      {/* ========================= */}

      {!tieneContactos && (
        <div className="dash-aviso mb-4">
          <span className="dash-aviso-icono"><FaExclamationTriangle /></span>
          <div className="dash-aviso-texto">
            <strong>Cliente incompleto</strong>
            <span>Debe registrar al menos un contacto para continuar con el expediente.</span>
          </div>
        </div>
      )}

      {/* ========================= */}
      {/* ACCIONES RÁPIDAS */}
      {/* ========================= */}

      <div className="detalle-acciones mb-3">

        <button
          className="btn btn-primary dash-btn"
          onClick={() => {
            setTabActiva("contactos");
            setMostrarForm(true);
          }}
        >
          <FaUserPlus />
          Nuevo contacto
        </button>

        <button
          className="btn btn-outline-primary dash-btn"
          disabled={!tieneContactos}
          onClick={() => {
            if (!tieneContactos) {
              Swal.fire({
                icon: "warning",
                title: "Contacto requerido",
                text: "Debe registrar al menos un contacto antes de subir documentos.",
              });

              return;
            }

            setTabActiva("documentos");
          }}
        >
          <FaFileUpload />
          Subir documento
        </button>

        <button className="btn btn-outline-success dash-btn" onClick={descargarExpediente}>
          <FaDownload />
          Descargar expediente
        </button>

        <button
          className="btn btn-outline-secondary dash-btn"
          onClick={() => {
            setTabActiva("historial");
            cargarHistorial();
          }}
        >
          <FaHistory />
          Historial
        </button>

        {!modoEdicion &&
          permisoModulo("/clientes")?.puedeEditar &&
          (!cliente?.servicioNegado ? (
            <button
              className="btn btn-outline-danger dash-btn detalle-accion-derecha"
              onClick={() => {
                setMotivoNegacion("");
                setMostrarModalServicio(true);
              }}
            >
              <FaBan />
              Negar servicio
            </button>
          ) : (
            <button
              className="btn btn-success dash-btn detalle-accion-derecha"
              onClick={reactivarServicio}
            >
              <FaCheckCircle />
              Reactivar cliente
            </button>
          ))}

      </div>

      {/* ========================= */}
      {/* PESTAÑAS */}
      {/* ========================= */}

      {/* Mismo estilo que la navegación del seguimiento de prospectos */}
      <div className="ps-pestanas mb-4" role="tablist">
        {PESTANAS.map((p) => (
          <button
            key={p.clave}
            type="button"
            role="tab"
            aria-selected={tabActiva === p.clave}
            className={`ps-pestana ${tabActiva === p.clave ? "activo" : ""}`}
            onClick={() => cambiarPestana(p.clave)}
          >
            {p.icono}
            <span>{p.texto}</span>
            {p.cuenta > 0 && <span className="ps-pestana-cuenta">{p.cuenta}</span>}
          </button>
        ))}
      </div>

      {/*TabInformación*/}
      {tabActiva === "info" && (() => {
        // CreadoEn llega como 0001-01-01 si no hay dato
        const creado = cliente.creadoEn && dayjs(cliente.creadoEn).year() > 1900 ? dayjs(cliente.creadoEn) : null;
        const ultimo = cliente.ultimoMovimiento;
        const fechaUltimo = ultimo ? dayjs(ultimo.fecha) : null;
        const puedeEditarInfo = permisoModulo("/clientes")?.puedeEditar;
        const datos = modoEdicion ? clienteEditado : cliente;

        // Dirección en una sola línea para leerla de corrido
        const direccion = [
          [cliente.calle, cliente.numero && `#${cliente.numero}`, cliente.numeroInterior && `Int. ${cliente.numeroInterior}`]
            .filter(Boolean).join(" "),
          cliente.colonia && `Col. ${cliente.colonia}`,
          cliente.cp && `C.P. ${cliente.cp}`,
          [cliente.ciudad, cliente.estado].filter(Boolean).join(", "),
          cliente.pais,
        ].filter((t) => t && String(t).trim()).join(" · ");

        const empresasActivas = EMPRESAS_SERVICIO.filter(({ campo }) => datos[campo] === 1).length;

        return (
        <>
          {/* ===== RESUMEN: fechas protagonistas + indicadores secundarios ===== */}
          <div className="info-resumen mb-4">
            <div className="info-fechas">
              <div className="info-fecha">
                <span className="info-fecha-icono info-fecha-icono-alta"><FaCalendarCheck /></span>
                <div className="info-fecha-texto">
                  <span className="info-fecha-etiqueta">Cliente desde</span>
                  {creado ? (
                    <>
                      <span className="info-fecha-valor">{creado.format("D [de] MMMM [de] YYYY")}</span>
                      <span className="info-fecha-sub">
                        {creado.fromNow()}
                        {cliente.creadoPor && <> · por {cliente.creadoPor}</>}
                      </span>
                    </>
                  ) : (
                    <span className="info-fecha-valor info-fecha-vacia">Sin fecha registrada</span>
                  )}
                </div>
              </div>

              <button
                type="button"
                className="info-fecha info-fecha-link"
                onClick={() => cambiarPestana("historial")}
                title="Ver historial completo"
              >
                <span className="info-fecha-icono info-fecha-icono-mov"><FaHistory /></span>
                <div className="info-fecha-texto">
                  <span className="info-fecha-etiqueta">Último movimiento</span>
                  {fechaUltimo ? (
                    <>
                      <span className="info-fecha-valor">
                        {fechaUltimo.format("D [de] MMMM [de] YYYY")}
                        <small> · {fechaUltimo.fromNow()}</small>
                      </span>
                      <span className="info-fecha-sub" title={ultimo.texto}>
                        {ultimo.texto}
                        {ultimo.usuario && <> · {ultimo.usuario}</>}
                      </span>
                    </>
                  ) : (
                    <span className="info-fecha-valor info-fecha-vacia">Sin movimientos registrados</span>
                  )}
                </div>
              </button>
            </div>

            {resumen && (
              <div className="info-indicadores">
                <div className="info-exp" title="Avance del expediente">
                  <div
                    className={`info-exp-anillo info-exp-${tonoExpediente}`}
                    style={{ "--pct": porcentajeExpediente }}
                    role="img"
                    aria-label={`Expediente ${porcentajeExpediente}% completo`}
                  >
                    <span>{porcentajeExpediente}%</span>
                  </div>
                  <div className="info-exp-texto">
                    <span className="info-exp-titulo">Expediente</span>
                    <span className={`info-exp-estado info-exp-estado-${tonoExpediente}`}>
                      {porcentajeExpediente >= 80
                        ? "En buen estado"
                        : porcentajeExpediente >= 50
                          ? "Faltan documentos"
                          : "Faltantes importantes"}
                    </span>
                  </div>
                </div>

                <div className="info-stats">
                  <div className="info-stat">
                    <strong>{resumen.contactos}</strong>
                    <span><FaAddressBook /> Contactos</span>
                  </div>
                  <div className="info-stat">
                    <strong>{resumen.documentosSubidos}<small>/{resumen.documentosObligatorios}</small></strong>
                    <span><FaFileAlt /> Documentos</span>
                  </div>
                  <div className={`info-stat ${(resumen.documentosVencidos ?? 0) > 0 ? "info-stat-alerta" : ""}`}>
                    <strong>{resumen.documentosVencidos ?? 0}</strong>
                    <span><FaExclamationTriangle /> Vencidos</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* ===== BARRA DE EDICIÓN ===== */}
          {modoEdicion && (
            <div className="info-edicion-barra mb-3">
              <span><FaEdit /> Estás editando la información del cliente. Los cambios se aplican al presionar Guardar.</span>
              <div className="d-flex gap-2">
                <button className="btn btn-success btn-sm dash-btn" onClick={guardarCambios}>
                  <FaSave /> Guardar
                </button>
                <button
                  className="btn btn-outline-secondary btn-sm dash-btn"
                  onClick={() => {
                    setModoEdicion(false);
                    setClienteEditado(cliente);
                  }}
                >
                  Cancelar
                </button>
              </div>
            </div>
          )}

          <div className="row g-4">
            {/* ===== COLUMNA PRINCIPAL: datos, aduanas, dirección ===== */}
            <div className="col-lg-8">
              <div className={`card info-card info-panel ${modoEdicion ? "info-editando" : ""}`}>

                <div className="info-panel-header">
                  <h5 className="mb-0">Información general</h5>
                  {!modoEdicion && puedeEditarInfo && (
                    <button
                      className="btn btn-outline-primary btn-sm dash-btn"
                      onClick={() => setModoEdicion(true)}
                    >
                      <FaEdit /> Editar
                    </button>
                  )}
                </div>

                {/* DATOS DEL CLIENTE */}
                <section className="info-bloque">
                  <h6 className="info-bloque-titulo"><FaIdCard /> Datos del cliente</h6>
                  <dl className="info-dl">
                    <div className="info-dl-fila">
                      <dt>RFC</dt>
                      <dd>
                        {modoEdicion ? (
                          <input
                            className="form-control form-control-sm"
                            value={clienteEditado.rfc || ""}
                            onChange={(e) => cambiarCampo("rfc", e.target.value)}
                          />
                        ) : (
                          <span className="info-rfc">{textoOVacio(cliente.rfc)}</span>
                        )}
                      </dd>
                    </div>

                    <div className="info-dl-fila">
                      <dt>Tipo de cliente</dt>
                      <dd>
                        {modoEdicion ? (
                          <select
                            className="form-select form-select-sm"
                            value={clienteEditado.personaFM || ""}
                            onChange={(e) => cambiarCampo("personaFM", e.target.value)}
                          >
                            <option value="M">Persona Moral</option>
                            <option value="F">Persona Física</option>
                          </select>
                        ) : (
                          cliente.personaFM === "F" ? "Persona Física" : "Persona Moral"
                        )}
                      </dd>
                    </div>

                    <div className="info-dl-fila">
                      <dt>Tipo de operaciones</dt>
                      <dd>
                        {modoEdicion ? (
                          <select
                            className="form-select form-select-sm"
                            value={clienteEditado.tipoClienteId || ""}
                            onChange={(e) => cambiarCampo("tipoClienteId", e.target.value)}
                          >
                            <option value="1">Importación</option>
                            <option value="2">Exportación</option>
                            <option value="3">Ambos</option>
                          </select>
                        ) : (
                          textoOVacio(TIPOS_OPERACION[cliente.tipoClienteId])
                        )}
                      </dd>
                    </div>

                    <div className="info-dl-fila">
                      <dt>Estatus</dt>
                      <dd>
                        {modoEdicion ? (
                          <div className="form-check form-switch mb-0">
                            <input
                              className="form-check-input"
                              type="checkbox"
                              id="info-activo"
                              checked={clienteEditado.activo === 1}
                              onChange={(e) => cambiarCampo("activo", e.target.checked ? 1 : 0)}
                            />
                            <label className="form-check-label" htmlFor="info-activo">Activo</label>
                          </div>
                        ) : (
                          <span className={`estatus-pastilla ${cliente.servicioPalco === 1 ? "estatus-activo" : "estatus-borrador"}`}>
                            <span className="estatus-punto" />
                            {cliente.servicioPalco === 1 ? "Activo" : "Sin servicio"}
                          </span>
                        )}
                      </dd>
                    </div>
                  </dl>
                </section>

                {/* ADUANAS */}
                <section className="info-bloque">
                  <h6 className="info-bloque-titulo">
                    <FaWarehouse /> Aduanas ligadas
                    <span className="info-bloque-cuenta">
                      {(modoEdicion ? clienteEditado.idAduanas?.length : cliente.aduanas?.length) || 0}
                    </span>
                  </h6>
                  {modoEdicion ? (
                    <AduanasSelect
                      value={clienteEditado.idAduanas ?? []}
                      onChange={(ids) => cambiarCampo("idAduanas", ids)}
                    />
                  ) : cliente.aduanas?.length > 0 ? (
                    <div className="pros-chips">
                      {cliente.aduanas.map((a) => (
                        <span key={a.id} className="pros-chip">{nombreAduana(a)}</span>
                      ))}
                    </div>
                  ) : (
                    <div className="info-vacio">
                      Sin aduanas ligadas.
                      {puedeEditarInfo && " Usa Editar para agregarlas."}
                    </div>
                  )}
                </section>

                {/* DIRECCIÓN */}
                <section className="info-bloque">
                  <h6 className="info-bloque-titulo"><FaMapMarkerAlt /> Dirección</h6>
                  {modoEdicion ? (
                    <div className="row g-2">
                      {CAMPOS_DIRECCION.map(({ campo, etiqueta, col }) => (
                        <div key={campo} className={col}>
                          <label className="info-input-etiqueta">{etiqueta}</label>
                          <input
                            className="form-control form-control-sm"
                            value={clienteEditado[campo] || ""}
                            onChange={(e) => cambiarCampo(campo, e.target.value)}
                          />
                        </div>
                      ))}
                    </div>
                  ) : direccion ? (
                    <p className="info-direccion">{direccion}</p>
                  ) : (
                    <div className="info-vacio">Sin dirección registrada.</div>
                  )}
                </section>
              </div>
            </div>

            {/* ===== COLUMNA LATERAL: Grupo Palco ===== */}
            <div className="col-lg-4">
              <div className={`card info-card info-panel ${modoEdicion ? "info-editando" : ""}`}>
                <div className="info-panel-header">
                  <h5 className="mb-0">Grupo Palco</h5>
                </div>

                {/* EJECUTIVOS */}
                <section className="info-bloque">
                  <h6 className="info-bloque-titulo"><FaUsers /> Ejecutivos asignados</h6>

                  <div className="info-persona">
                    <span className="info-avatar info-avatar-op">
                      {cliente.ejecutivoNombreOp?.charAt(0) || "?"}
                    </span>
                    <div className="info-persona-texto">
                      <span className="info-persona-rol">Operaciones</span>
                      {modoEdicion ? (
                        <select
                          className="form-select form-select-sm"
                          value={clienteEditado.idEjecutivo || ""}
                          onChange={(e) =>
                            cambiarCampo("idEjecutivo", e.target.value ? parseInt(e.target.value) : null)
                          }
                        >
                          <option value="">No asignado</option>
                          {catalogoEjecutivos.map((e) => (
                            <option key={e.id} value={e.id}>{e.nombre}</option>
                          ))}
                        </select>
                      ) : (
                        <span className="info-persona-nombre">
                          {cliente.ejecutivoNombreOp || <span className="text-muted fw-normal">No asignado</span>}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="info-persona">
                    <span className="info-avatar info-avatar-altas">
                      {cliente.ejecutivoNombreVenta?.trim().charAt(0) || "?"}
                    </span>
                    <div className="info-persona-texto">
                      <span className="info-persona-rol">Altas</span>
                      {modoEdicion ? (
                        <select
                          className="form-select form-select-sm"
                          value={clienteEditado.ejecutivoVentaId || ""}
                          onChange={(e) =>
                            cambiarCampo("ejecutivoVentaId", e.target.value ? parseInt(e.target.value) : null)
                          }
                        >
                          <option value="">No asignado</option>
                          {catalogoEjecutivosVentas.map((e) => (
                            <option key={e.id} value={e.id}>{e.nombre}</option>
                          ))}
                        </select>
                      ) : (
                        <span className="info-persona-nombre">
                          {cliente.ejecutivoNombreVenta?.trim() || <span className="text-muted fw-normal">No asignado</span>}
                        </span>
                      )}
                    </div>
                  </div>
                </section>

                {/* EMPRESAS CON SERVICIO */}
                <section className="info-bloque">
                  <h6 className="info-bloque-titulo">
                    <FaHandshake /> Empresas con servicio
                    <span className="info-bloque-cuenta">{empresasActivas} de {EMPRESAS_SERVICIO.length}</span>
                  </h6>

                  <ul className="info-empresas-lista">
                    {EMPRESAS_SERVICIO.map(({ campo, nombre }) => {
                      const activa = datos[campo] === 1;
                      return (
                        <li key={campo} className={`info-empresa-fila ${activa ? "activa" : ""}`}>
                          {modoEdicion ? (
                            <label className="info-empresa-fila-editable">
                              <span className="form-check form-switch mb-0">
                                <input
                                  className="form-check-input"
                                  type="checkbox"
                                  checked={activa}
                                  onChange={(e) => cambiarCampo(campo, e.target.checked ? 1 : 0)}
                                />
                              </span>
                              {nombre}
                            </label>
                          ) : (
                            <>
                              <span className="info-empresa-fila-icono">
                                {activa ? <FaCheckCircle /> : <FaTimesCircle />}
                              </span>
                              <span className="info-empresa-fila-nombre">{nombre}</span>
                              <span className="info-empresa-fila-estado">{activa ? "Con servicio" : "Sin servicio"}</span>
                            </>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </section>
              </div>
            </div>
          </div>
        </>
        );
      })()}

      {/*TabContactos*/}
      {tabActiva === "contactos" && (
        <>
          {/* CONTACTOS */}
          <div className="card p-3 mb-4">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <div className="d-flex align-items-center gap-2">
                <h5 className="mb-0">Contactos</h5>
                {cliente.contactos?.length > 0 && (
                  <span className="dash-chip">{cliente.contactos.length}</span>
                )}
              </div>

              {permisoModulo("/clientes")?.puedeCrear && (
                <button
                  className="btn btn-primary dash-btn"
                  onClick={() => setMostrarForm(true)}
                >
                  <FaUserPlus /> Agregar contacto
                </button>
              )}
            </div>

            {mostrarForm && (
              <ContactoForm
                clienteId={id}
                onClose={() => setMostrarForm(false)}
                onSuccess={() => {
                  recargarCliente();
                  setMostrarForm(false);
                }}
              />
            )}

            {!cliente.contactos?.length ? (
              <div className="dash-vacio">
                <FaAddressBook />
                <span>No hay contactos.</span>
              </div>
            ) : (
              <div className="docs-lista">
              <table className="table align-middle docs-tabla">
                <thead>
                  <tr>
                    <th>Contacto</th>
                    <th>Correo</th>
                    <th>Teléfonos</th>
                    <th className="text-end">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {cliente.contactos.map((c) => (
                    <tr key={c.id}>
                      <td>
                        <div className="docs-nombre">
                          <span className="contacto-avatar">
                            {iniciales(c.nombreContacto)}
                          </span>
                          <div style={{ minWidth: 0 }}>
                            <div className="fw-semibold text-break">{c.nombreContacto}</div>
                            {(c.puesto || c.area) && (
                              <div className="contacto-cargo">
                                {c.puesto}
                                {c.puesto && c.area && <span className="contacto-sep">·</span>}
                                {c.area}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td>
                        {c.correoContacto ? (
                          <a className="contacto-dato" href={`mailto:${c.correoContacto}`}>
                            <FaEnvelope />
                            <span className="text-break">{c.correoContacto}</span>
                          </a>
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </td>
                      <td>
                        <div className="contacto-telefonos">
                          {c.numeroOficina && (
                            <a className="contacto-dato" href={`tel:${c.numeroOficina}`} title="Teléfono de oficina">
                              <FaPhoneAlt />
                              <span>
                                {c.numeroOficina}
                                {c.ext && <span className="contacto-ext">ext. {c.ext}</span>}
                              </span>
                            </a>
                          )}
                          {c.telefonoContacto && (
                            <a className="contacto-dato" href={`tel:${c.telefonoContacto}`} title="Celular">
                              <FaMobileAlt />
                              <span>{c.telefonoContacto}</span>
                            </a>
                          )}
                          {!c.numeroOficina && !c.telefonoContacto && (
                            <span className="text-muted">—</span>
                          )}
                        </div>
                      </td>
                      <td>
                        <div className="docs-acciones">
                        {permisoModulo("/clientes")?.puedeEliminar && (
                          <button
                            className="btn btn-sm btn-outline-danger explorador-btn-icono"
                            title="Eliminar contacto"
                            aria-label="Eliminar contacto"
                            onClick={async () => {
                              const confirm = await Swal.fire({
                                title: "Eliminar contacto",
                                text: "¿Desea eliminar este contacto?",
                                icon: "warning",
                                showCancelButton: true,
                                confirmButtonText: "Eliminar",
                                cancelButtonText: "Cancelar",
                              });

                              if (!confirm.isConfirmed) return;

                              try {
                                await api.delete(
                                  `/altas/clientes/contactos/${c.id}`,
                                );

                                await recargarCliente();

                                Swal.fire({
                                  icon: "success",
                                  title: "Contacto eliminado",
                                });
                              } catch {
                                Swal.fire({
                                  icon: "error",
                                  title: "Error",
                                  text: "No se pudo eliminar el contacto",
                                });
                              }
                            }}
                          >
                            <FaTrashAlt />
                          </button>
                        )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            )}
          </div>
        </>
      )}

      {/*TabDocumentos*/}
      {tabActiva === "documentos" && (() => {
        const documentosSubidos = cliente.documentos ?? [];
        const busqueda = busquedaDocs.trim();

        // ===== Subidos: búsqueda + filtro rápido =====
        const estadoSubido = (d) => {
          if (d.noAplica) return "justificado";
          const venc = estadoVencimiento(d.fechaVencimiento);
          return venc.tono === "vencido" ? "vencido" : venc.tono === "proximo" ? "proximo" : "vigente";
        };
        const conteoSubidos = documentosSubidos.reduce((acc, d) => {
          acc[estadoSubido(d)] = (acc[estadoSubido(d)] ?? 0) + 1;
          return acc;
        }, {});
        const FILTROS_SUBIDOS = [
          { valor: "todos", texto: "Todos", cuenta: documentosSubidos.length },
          { valor: "proximo", texto: "Por vencer", cuenta: conteoSubidos.proximo ?? 0, tono: "proximo" },
          { valor: "vencido", texto: "Vencidos", cuenta: conteoSubidos.vencido ?? 0, tono: "vencido" },
          { valor: "justificado", texto: "Justificados", cuenta: conteoSubidos.justificado ?? 0 },
        ];
        const subidosFiltrados = documentosSubidos.filter(
          (d) =>
            coincideBusqueda(d.nombreDocumento ?? `Documento ${d.idDocumento}`, busqueda) &&
            (filtroSubidos === "todos" || estadoSubido(d) === filtroSubidos),
        );

        // ===== Requeridos: resumen, filtro por estado y agrupados =====
        const alDia = docsRequeridos.filter((d) => d.subido && !d.vencido).length;
        const vencidos = docsRequeridos.filter((d) => d.vencido).length;
        const pendientes = docsRequeridos.length - alDia - vencidos;
        const pct = docsRequeridos.length ? Math.round((alDia / docsRequeridos.length) * 100) : 0;
        const requeridosFiltrados = docsRequeridos.filter(
          (d) =>
            coincideBusqueda(d.nombre, busqueda) &&
            coincideBusqueda(d.nombre, busquedaRequeridos) &&
            (filtroRequeridos === "todos" || estadoRequerido(d) === filtroRequeridos),
        );
        const GRUPOS_REQUERIDOS = [
          { estado: "vencido", titulo: "Vencidos", icono: <FaTimesCircle />, tono: "danger" },
          { estado: "pendiente", titulo: "Pendientes", icono: <FaClock />, tono: "warning" },
          { estado: "subido", titulo: "Al día", icono: <FaCheckCircle />, tono: "success" },
        ];

        const puedeSubir = !modoEdicion && permisoModulo("/clientes")?.puedeEditar;
        const cargaAbierta = mostrarCarga || documentosSubidos.length === 0;

        // Requerido pendiente/vencido → abre el panel de carga con ese documento seleccionado
        const seleccionarParaSubir = (doc) => {
          setNuevoDoc({ ...nuevoDoc, idDocumento: String(doc.id) });
          setMostrarCarga(true);
          setTimeout(() => agregarDocRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 0);
        };

        // Requerido al día → lo busca en la lista de subidos
        const verEnSubidos = (doc) => {
          setBusquedaDocs(doc.nombre);
          setFiltroSubidos("todos");
          subidosRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        };

        const limpiarCarga = () => {
          recargarCliente();
          setNuevoDoc({ idDocumento: "", fechaVencimiento: "" });
          setNoAplica(false);
        };

        // Permiso según el tipo de documento elegido (cotizaciones → ventas; resto → altas)
        const documentoSeleccionado = catalogoDocs.find((x) => x.id == nuevoDoc.idDocumento);
        const esCotizacion = normalizarTexto(documentoSeleccionado?.nombreDocumento).includes("cotizacion");
        const permitidoTipo =
          !nuevoDoc.idDocumento || (esCotizacion ? puedeSubirCotizaciones : puedeSubirDocumentos);

        const abrirDocumento = (d) => {
          const url = `${api.defaults.baseURL}/documentos/ver?ruta=${encodeURIComponent(d.rutaDocumento)}`;
          const extension = d.rutaDocumento.split(".").pop().toLowerCase();
          if (extension === "pdf") {
            setDocPreview(url);
          } else if (["doc", "docx", "xls", "xlsx"].includes(extension)) {
            window.open(`${api.defaults.baseURL}/altas/clientes/documentos/descargar/${d.id}`, "_blank");
          } else {
            window.open(url, "_blank");
          }
        };

        return (
        <>
          {/* ========== BARRA DE BÚSQUEDA (prioridad) ========== */}
          <div className="docs-barra mb-3">
            <div className="explorador-buscar docs-barra-buscar">
              <FaSearch />
              <input
                type="text"
                placeholder="Buscar en los documentos del cliente…"
                value={busquedaDocs}
                onChange={(e) => setBusquedaDocs(e.target.value)}
                onKeyDown={(e) => e.key === "Escape" && setBusquedaDocs("")}
                aria-label="Buscar documentos"
                autoFocus
              />
              {busquedaDocs && (
                <button
                  type="button"
                  className="pc-limpiar"
                  onClick={() => setBusquedaDocs("")}
                  title="Limpiar búsqueda (Esc)"
                  aria-label="Limpiar búsqueda"
                >
                  <FaTimesCircle />
                </button>
              )}
            </div>

            <div className="docs-barra-info">
              {busqueda ? (
                <span>
                  <strong>{subidosFiltrados.length}</strong> subido{subidosFiltrados.length === 1 ? "" : "s"} ·{" "}
                  <strong>{requeridosFiltrados.length}</strong> requerido{requeridosFiltrados.length === 1 ? "" : "s"} coinciden
                </span>
              ) : (
                <span>Busca en documentos subidos y requeridos a la vez</span>
              )}
            </div>

            {!modoEdicion && (
              <button
                type="button"
                className={`btn ${cargaAbierta ? "btn-outline-secondary" : "btn-primary"} docs-barra-btn`}
                onClick={() => setMostrarCarga(!cargaAbierta)}
                disabled={documentosSubidos.length === 0}
                aria-expanded={cargaAbierta}
              >
                {cargaAbierta ? <><FaTimesCircle /> Cerrar carga</> : <><FaFileUpload /> Subir documento</>}
              </button>
            )}
          </div>

          {/* ========== PANEL DE CARGA (plegable) ========== */}
          {cargaAbierta && !modoEdicion && (
            <div className="card docs-carga mb-3" ref={agregarDocRef}>
              <div className="docs-carga-titulo">
                <span className="docs-carga-icono"><FaFileUpload /></span>
                <div>
                  <h5 className="mb-0">Subir documento</h5>
                  <small>Elige el tipo de documento, su vencimiento y arrastra los archivos</small>
                </div>
              </div>

              <div className="row g-3">
                <div className="col-lg-4">
                  <label className="form-label docs-carga-label">Tipo de documento</label>
                  {(() => {
                    const idsSubidos = new Set(documentosSubidos.map((d) => Number(d.idDocumento)));
                    const opciones = catalogoDocs
                      .filter((doc) => {
                        // VENTAS -> SOLO COTIZACIONES; ALTAS / ADMIN -> TODOS
                        if (puedeSubirCotizaciones && !puedeSubirDocumentos) {
                          return normalizarTexto(doc.nombreDocumento).includes("cotizacion");
                        }
                        return true;
                      })
                      .map((doc) => ({
                        value: String(doc.id),
                        label: doc.nombreDocumento,
                        subido: idsSubidos.has(Number(doc.id)),
                      }));

                    return (
                      <Select
                        classNamePrefix="rs"
                        placeholder="Buscar documento…"
                        isClearable
                        isSearchable
                        options={opciones}
                        value={opciones.find((o) => o.value === String(nuevoDoc.idDocumento)) ?? null}
                        onChange={(opcion) =>
                          setNuevoDoc({ ...nuevoDoc, idDocumento: opcion ? opcion.value : "" })
                        }
                        // Búsqueda sin acentos ni mayúsculas
                        filterOption={(opcion, texto) => coincideBusqueda(opcion.label, texto)}
                        formatOptionLabel={(opcion, { context }) =>
                          context === "menu" && opcion.subido ? (
                            <span className="d-flex justify-content-between gap-2">
                              <span>{opcion.label}</span>
                              <small className="text-success text-nowrap">
                                <FaCheckCircle /> ya subido
                              </small>
                            </span>
                          ) : (
                            opcion.label
                          )
                        }
                        noOptionsMessage={() => "Ningún documento coincide"}
                        menuPortalTarget={document.body}
                        styles={{ menuPortal: (base) => ({ ...base, zIndex: 10000 }) }}
                      />
                    );
                  })()}

                  <label className="form-label docs-carga-label mt-3" htmlFor="docs-vencimiento">
                    Fecha de vencimiento
                  </label>
                  <input
                    id="docs-vencimiento"
                    type="date"
                    className="form-control"
                    value={nuevoDoc.fechaVencimiento ?? ""}
                    onChange={(e) => setNuevoDoc({ ...nuevoDoc, fechaVencimiento: e.target.value })}
                  />

                  <div className="form-check form-switch mt-3">
                    <input
                      type="checkbox"
                      className="form-check-input"
                      id="noAplica"
                      checked={noAplica}
                      onChange={(e) => setNoAplica(e.target.checked)}
                    />
                    <label className="form-check-label" htmlFor="noAplica">
                      Documento no aplica (generar justificación)
                    </label>
                  </div>
                </div>

                <div className="col-lg-8">
                  {permitidoTipo ? (
                    <UploadDocumentos
                      clienteId={id}
                      idDocumento={nuevoDoc.idDocumento}
                      fechaVencimiento={nuevoDoc.fechaVencimiento}
                      noAplica={noAplica}
                      puedeEditar={puedeSubir}
                      onUploadComplete={limpiarCarga}
                    />
                  ) : (
                    <div className="alert alert-warning mb-0">
                      No tienes permisos para subir este tipo de documento.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          <div className="row g-3">
            {/* ========== DOCUMENTOS SUBIDOS ========== */}
            <div className="col-lg-8 col-xxl-9" ref={subidosRef}>
              <div className="card p-3 h-100">
                <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
                  <h5 className="mb-0">
                    <FaFolderOpen className="me-2 text-primary" />
                    Documentos subidos
                  </h5>
                  {documentosSubidos.length > 0 && (
                    <div className="docs-filtros" role="group" aria-label="Filtrar documentos subidos">
                      {FILTROS_SUBIDOS.map((f) => (
                        <button
                          key={f.valor}
                          type="button"
                          className={`docs-filtro ${f.tono ? `docs-filtro-${f.tono}` : ""} ${filtroSubidos === f.valor ? "activo" : ""}`}
                          onClick={() => setFiltroSubidos(f.valor)}
                          disabled={f.valor !== "todos" && f.cuenta === 0}
                          aria-pressed={filtroSubidos === f.valor}
                        >
                          {f.texto}
                          <span className="docs-filtro-cuenta">{f.cuenta}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {!documentosSubidos.length ? (
                  <div className="dash-vacio">
                    <FaFolderOpen />
                    <span>Aún no hay documentos. Usa el panel de arriba para subir el primero.</span>
                  </div>
                ) : subidosFiltrados.length === 0 ? (
                  <div className="dash-vacio">
                    <FaSearch />
                    <span>
                      Ningún documento subido coincide
                      {busqueda && <> con “{busqueda}”</>}.
                    </span>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-secondary mt-2"
                      onClick={() => {
                        setBusquedaDocs("");
                        setFiltroSubidos("todos");
                      }}
                    >
                      Quitar filtros
                    </button>
                  </div>
                ) : (
                  <div className="docs-lista docs-lista-compacta">
                    <table className="table align-middle docs-tabla docs-tabla-compacta">
                      <thead>
                        <tr>
                          <th>Documento</th>
                          <th>Vencimiento</th>
                          <th className="text-end">Acciones</th>
                        </tr>
                      </thead>
                      <tbody>
                        {subidosFiltrados.map((d) => {
                          const venc = estadoVencimiento(d.fechaVencimiento);
                          const archivo = tipoArchivo(d.rutaDocumento);
                          return (
                            <tr key={d.id}>
                              <td>
                                <div className="docs-nombre">
                                  <span className={`docs-icono docs-icono-${archivo.clase}`}>{archivo.icono}</span>
                                  <div style={{ minWidth: 0 }}>
                                    <button
                                      type="button"
                                      className="docs-nombre-btn"
                                      onClick={() => abrirDocumento(d)}
                                      title="Ver documento"
                                    >
                                      {d.nombreDocumento ?? `Documento ${d.idDocumento}`}
                                    </button>
                                    <div className="docs-meta">
                                      <span className="docs-ext">{archivo.ext}</span>
                                      {d.noAplica ? (
                                        <span className="docs-etiqueta docs-etiqueta-justificado">Justificado</span>
                                      ) : venc.tono !== "vencido" ? (
                                        <span className="docs-etiqueta docs-etiqueta-vigente">Vigente</span>
                                      ) : null}
                                    </div>
                                  </div>
                                </div>
                              </td>
                              <td>
                                {d.fechaVencimiento ? (
                                  <div className="docs-vence docs-vence-linea">
                                    <span className="docs-fecha">
                                      {new Date(d.fechaVencimiento).toLocaleDateString()}
                                    </span>
                                    <span className={`docs-dias docs-dias-${venc.tono}`}>{venc.texto}</span>
                                  </div>
                                ) : (
                                  <span className="text-muted small">Sin vencimiento</span>
                                )}
                              </td>
                              <td>
                                <div className="docs-acc">
                                  <div className="docs-acc-grupo" role="group" aria-label="Acciones del documento">
                                    <button
                                      type="button"
                                      className="docs-acc-btn docs-acc-principal"
                                      title="Ver documento"
                                      aria-label="Ver documento"
                                      onClick={() => abrirDocumento(d)}
                                    >
                                      <FaEye /> <span>Ver</span>
                                    </button>
                                    <a
                                      className="docs-acc-btn"
                                      href={`${api.defaults.baseURL}/altas/clientes/documentos/descargar/${d.id}`}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      title="Descargar"
                                      aria-label="Descargar"
                                    >
                                      <FaDownload />
                                    </a>
                                    <button
                                      type="button"
                                      className="docs-acc-btn"
                                      onClick={() => verHistorialDocumento(d.idDocumento)}
                                      title="Historial de versiones"
                                      aria-label="Historial de versiones"
                                    >
                                      <FaHistory />
                                    </button>
                                  </div>
                                  {puedeSubir && (
                                    <button
                                      type="button"
                                      className="docs-acc-btn docs-acc-eliminar"
                                      onClick={() => eliminarDocumento(d.id)}
                                      title="Eliminar"
                                      aria-label="Eliminar"
                                    >
                                      <FaTrashAlt />
                                    </button>
                                  )}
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
            </div>

            {/* ========== DOCUMENTOS REQUERIDOS ========== */}
            <div className="col-lg-4 col-xxl-3">
              <div className="card p-3 h-100 docs-req-panel">
                <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-2">
                  <h5 className="mb-0">
                    <FaClipboardCheck className="me-2 text-primary" />
                    Documentos requeridos
                  </h5>
                  {docsRequeridos.length > 0 && (
                    <span className="docs-req-avance-chip" title={`${alDia} de ${docsRequeridos.length} al día`}>
                      {alDia}/{docsRequeridos.length} · {pct}%
                    </span>
                  )}
                </div>

                {docsRequeridos.length === 0 ? (
                  <div className="dash-vacio">
                    <FaClipboardCheck />
                    <span>Sin documentos requeridos.</span>
                  </div>
                ) : (
                  <>
                    <div className="docs-req-avance mb-3">
                      <div className="dash-barra">
                        <div className="dash-barra-relleno dash-bg-success" style={{ width: `${pct}%` }} />
                      </div>
                    </div>

                    {/* Mismos filtros rápidos que en documentos subidos */}
                    <div className="docs-filtros mb-2" role="group" aria-label="Filtrar documentos requeridos">
                      {[
                        { estado: "todos", texto: "Todos", n: docsRequeridos.length },
                        { estado: "subido", texto: "Al día", n: alDia, tono: "ok" },
                        { estado: "pendiente", texto: "Pendientes", n: pendientes, tono: "proximo" },
                        { estado: "vencido", texto: "Vencidos", n: vencidos, tono: "vencido" },
                      ].map((f) => (
                        <button
                          key={f.estado}
                          type="button"
                          className={`docs-filtro ${f.tono ? `docs-filtro-${f.tono}` : ""} ${filtroRequeridos === f.estado ? "activo" : ""}`}
                          onClick={() => setFiltroRequeridos(f.estado)}
                          disabled={f.estado !== "todos" && f.n === 0}
                          aria-pressed={filtroRequeridos === f.estado}
                        >
                          {f.texto}
                          <span className="docs-filtro-cuenta">{f.n}</span>
                        </button>
                      ))}
                    </div>

                    <div className="explorador-buscar docs-req-buscar">
                      <FaSearch />
                      <input
                        type="text"
                        placeholder="Buscar requerido…"
                        value={busquedaRequeridos}
                        onChange={(e) => setBusquedaRequeridos(e.target.value)}
                        onKeyDown={(e) => e.key === "Escape" && setBusquedaRequeridos("")}
                        aria-label="Buscar documento requerido"
                      />
                      {busquedaRequeridos && (
                        <button
                          type="button"
                          className="pc-limpiar"
                          onClick={() => setBusquedaRequeridos("")}
                          aria-label="Limpiar búsqueda de requeridos"
                        >
                          <FaTimesCircle />
                        </button>
                      )}
                    </div>

                    <div className="docs-lista docs-req-lista">
                      {requeridosFiltrados.length === 0 ? (
                        <div className="dash-vacio">
                          <FaSearch />
                          <span>Ningún documento requerido coincide.</span>
                        </div>
                      ) : (
                        GRUPOS_REQUERIDOS.map((g) => {
                          const docs = requeridosFiltrados.filter((d) => estadoRequerido(d) === g.estado);
                          if (docs.length === 0) return null;
                          return (
                            <div key={g.estado} className={`docs-req-grupo docs-req-grupo-${g.tono}`}>
                              <div className="docs-req-grupo-titulo">
                                {g.icono} {g.titulo} <span>{docs.length}</span>
                              </div>
                              {docs.map((doc) => {
                                const accionable = puedeSubir && g.estado !== "subido";
                                return (
                                  <div key={doc.id} className="docs-req-item">
                                    <span className="docs-req-item-nombre">{doc.nombre}</span>
                                    {accionable ? (
                                      <button
                                        type="button"
                                        className={`docs-acc-btn docs-req-accion docs-req-accion-${g.tono}`}
                                        onClick={() => seleccionarParaSubir(doc)}
                                        title={g.estado === "vencido" ? "Subir versión vigente" : "Subir documento"}
                                      >
                                        <FaFileUpload /> {g.estado === "vencido" ? "Renovar" : "Subir"}
                                      </button>
                                    ) : g.estado === "subido" ? (
                                      <button
                                        type="button"
                                        className="docs-acc-btn docs-req-accion docs-req-accion-success"
                                        onClick={() => verEnSubidos(doc)}
                                        title="Buscarlo en los documentos subidos"
                                      >
                                        <FaEye /> Ver
                                      </button>
                                    ) : null}
                                  </div>
                                );
                              })}
                            </div>
                          );
                        })
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </>
        );
      })()}
      {/*TabDocumentosAltas*/}
      {tabActiva === "documentosAltas" && (
        <GenerarDocumentosCliente
          idCliente={cliente.id ?? id}
          idProspecto={prospectoPorCliente?.idProspecto || null}
          idAduanasCliente={cliente.idAduanas ?? []}
        />
      )}
      {/*TabHistorial*/}
      {tabActiva === "historial" && <HistorialCliente eventos={eventos} />}
      {/*TabProspeccion*/}
      {tabActiva === "prospeccion" && (
        <div className="card p-4">
          <h5 className="mb-4">Datos de prospección</h5>

          {!prospectoPorCliente?.idProspecto ? (
            <div className="dash-vacio">
              <FaChartLine />
              <span>Este cliente no contiene información procedente de prospección.</span>
            </div>
          ) : (() => {
            const nombresServicios = servicios
              .filter((s) =>
                (serviciosRegistrados ?? []).some((r) => r.idServicio === s.id),
              )
              .map((s) => s.servicio);

            // La API manda las aduanas ligadas como "07 - JUAREZ, 24 - NUEVO LAREDO"
            const nombresAduanas = (prospecto.aduanas || "")
              .split(",")
              .map((a) => a.trim())
              .filter(Boolean);

            const tipoCompania = tipoEmpresa.find(
              (t) => String(t.id) === String(prospecto.idTipoEmpresa),
            )?.tipo;

            return (
              <>
                {/* ENCABEZADO: nombre, tipo de compañía y urgencia */}
                <div className="pros-hero">
                  <span className="pros-avatar">{inicial(prospecto.nombre)}</span>

                  <div className="pros-hero-texto">
                    <span className="pros-etiqueta">Nombre del prospecto</span>
                    <div className="pros-nombre text-break">{prospecto.nombre || "—"}</div>
                    <span className="pros-hero-sub">
                      <FaBuilding /> {tipoCompania || "Sin tipo de compañía"}
                    </span>
                  </div>

                  <div className="pros-hero-urgencia">
                    <span className="pros-etiqueta">Nivel de urgencia</span>
                    {prospecto.nivelUrgencia ? (
                      <span className={`estatus-pastilla ${claseUrgencia(prospecto.nivelUrgencia)}`}>
                        <span className="estatus-punto" />
                        {prospecto.nivelUrgencia}
                      </span>
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                  </div>
                </div>

                {/* DATOS OPERATIVOS */}
                <div className="pros-tiles">
                  {[
                    { etiqueta: "Tipo de contacto", icono: <FaHandshake />, tono: "purple", valor: prospecto.tipoContacto },
                    { etiqueta: "Tipo de operación", icono: <FaTruck />, tono: "info", valor: prospecto.tipoOperacion },
                    { etiqueta: "Logística", icono: <FaShippingFast />, tono: "warning", valor: <SiNo valor={prospecto.logistica} /> },
                    { etiqueta: "Importador", icono: <FaFileImport />, tono: "success", valor: <SiNo valor={prospecto.importador} /> },
                  ].map((t) => (
                    <div key={t.etiqueta} className="pros-tile">
                      <span className={`dash-kpi-icono dash-tono-${t.tono}`}>{t.icono}</span>
                      <div style={{ minWidth: 0 }}>
                        <span className="pros-etiqueta">{t.etiqueta}</span>
                        <div className="pros-tile-valor text-break">
                          {t.valor ?? <span className="text-muted">—</span>}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* SERVICIOS Y ADUANAS */}
                <div className="row g-3">
                  {[
                    { titulo: "Servicios", icono: <FaConciergeBell />, tono: "primary", items: nombresServicios },
                    { titulo: "Aduanas", icono: <FaWarehouse />, tono: "info", items: nombresAduanas },
                  ].map((s) => (
                    <div key={s.titulo} className="col-12 col-lg-6">
                      <div className="pros-panel">
                        <div className="pros-panel-header">
                          <span className={`dash-kpi-icono dash-tono-${s.tono}`}>{s.icono}</span>
                          <span className="pros-panel-titulo">{s.titulo}</span>
                          <span className="dash-chip ms-auto">{s.items.length}</span>
                        </div>
                        <Chips items={s.items} />
                      </div>
                    </div>
                  ))}
                </div>
              </>
            );
          })()}
        </div>
      )}

      {mostrarHistorial && (
        <div
          className="modal fade show d-block"
          style={{ background: "rgba(0,0,0,0.5)" }}
        >
          <div className="modal-dialog modal-lg modal-dialog-scrollable">
            <div className="modal-content">
              <div className="modal-header">
                <div className="d-flex align-items-center gap-3">
                  <span className="explorador-modal-icono dash-tono-primary"><FaHistory /></span>
                  <h5 className="mb-0">Historial del documento</h5>
                </div>

                <button
                  className="btn-close"
                  onClick={() => setMostrarHistorial(false)}
                ></button>
              </div>

              <div className="modal-body">
                <div className="docs-lista">
                <table className="table align-middle docs-tabla">
                  <thead>
                    <tr>
                      <th>Versión</th>
                      <th>Fecha subida</th>
                      <th>Vence</th>
                      <th>Usuario</th>
                      <th></th>
                    </tr>
                  </thead>

                  <tbody>
                    {historialDocs.map((doc, index) => (
                      <tr key={doc.id}>
                        <td><span className="explorador-version">v{historialDocs.length - index}</span>{index === 0 && <span className="docs-actual">Actual</span>}</td>

                        <td>{new Date(doc.creadoEn).toLocaleDateString()}</td>

                        <td>
                          {doc.fechaVencimiento
                            ? new Date(
                                doc.fechaVencimiento,
                              ).toLocaleDateString()
                            : "-"}
                        </td>

                        <td>{doc.creadoPor}</td>

                        <td>
                          <button
                            className="btn btn-outline-primary btn-sm dash-btn-tabla"
                            onClick={() => descargarDocumento(doc.id)}
                          >
                            <FaDownload /> Descargar
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {mostrarModalServicio && (
        <div
          className="modal fade show d-block"
          style={{
            background: "rgba(0,0,0,.5)",
          }}
        >
          <div className="modal-dialog">
            <div className="modal-content">
              <div className="modal-header">
                <h5>Negar servicio</h5>

                <button
                  className="btn-close"
                  onClick={() => setMostrarModalServicio(false)}
                />
              </div>

              <div className="modal-body">
                <div className="alert alert-warning">
                  El expediente permanecerá almacenado pero el cliente aparecerá
                  con estatus Servicio Negado.
                </div>

                <label>Motivo</label>

                <textarea
                  className="form-control"
                  rows="5"
                  value={motivoNegacion}
                  onChange={(e) => setMotivoNegacion(e.target.value)}
                />
              </div>

              <div className="modal-footer">
                <button
                  className="btn btn-secondary"
                  onClick={() => setMostrarModalServicio(false)}
                >
                  Cancelar
                </button>

                <button className="btn btn-danger" onClick={negarServicio}>
                  Guardar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {docPreview && (
        <div className="modal show d-block" tabIndex="-1">
          <div className="modal-dialog modal-xl">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Vista previa del documento</h5>

                <button
                  className="btn-close"
                  onClick={() => setDocPreview(null)}
                ></button>
              </div>

              <div className="modal-body" style={{ height: "80vh" }}>
                <iframe
                  src={docPreview}
                  width="100%"
                  height="100%"
                  style={{ border: "none" }}
                  title="Documento"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default DetalleCliente;
