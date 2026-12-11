import { useEffect, useState } from "react";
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
} from "react-icons/fa";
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

      <div className="detalle-tabs mb-4" role="tablist">
        {PESTANAS.map((p) => (
          <button
            key={p.clave}
            type="button"
            role="tab"
            aria-selected={tabActiva === p.clave}
            className={`detalle-tab ${tabActiva === p.clave ? "activo" : ""}`}
            onClick={() => cambiarPestana(p.clave)}
          >
            {p.icono}
            {p.texto}
            {p.cuenta > 0 && <span className="detalle-tab-cuenta">{p.cuenta}</span>}
          </button>
        ))}
      </div>

      {/*TabInformación*/}
      {tabActiva === "info" && (
        <>
          {resumen && (
            <div className="row g-3 mb-4">

              {/* PROGRESO DEL EXPEDIENTE */}
              <div className="col-12 col-lg-6">
                <div className="dash-kpi h-100">
                  <div className="dash-kpi-top">
                    <span className="dash-kpi-label">Expediente completo</span>
                    <span className={`dash-kpi-icono dash-tono-${tonoExpediente}`}>
                      <FaClipboardCheck />
                    </span>
                  </div>
                  <div className="dash-kpi-valor">
                    {porcentajeExpediente}<small>%</small>
                  </div>
                  <div className="dash-barra detalle-barra-grande">
                    <div
                      className={`dash-barra-relleno dash-bg-${tonoExpediente}`}
                      style={{ width: `${porcentajeExpediente}%` }}
                    />
                  </div>
                  <div className="dash-kpi-pie">
                    {porcentajeExpediente >= 80
                      ? "Expediente en buen estado"
                      : porcentajeExpediente >= 50
                        ? "Faltan algunos documentos"
                        : "Expediente con faltantes importantes"}
                  </div>
                </div>
              </div>

              {/* INDICADORES */}
              <div className="col-4 col-lg-2">
                <div className="dash-kpi h-100 detalle-mini">
                  <span className="dash-kpi-icono dash-tono-primary"><FaAddressBook /></span>
                  <div className="dash-kpi-valor">{resumen.contactos}</div>
                  <div className="dash-kpi-label">Contactos</div>
                </div>
              </div>

              <div className="col-4 col-lg-2">
                <div className="dash-kpi h-100 detalle-mini">
                  <span className="dash-kpi-icono dash-tono-info"><FaFileAlt /></span>
                  <div className="dash-kpi-valor">
                    {resumen.documentosSubidos}<small>/{resumen.documentosObligatorios}</small>
                  </div>
                  <div className="dash-kpi-label">Documentos</div>
                </div>
              </div>

              <div className="col-4 col-lg-2">
                <div className="dash-kpi h-100 detalle-mini">
                  <span className="dash-kpi-icono dash-tono-danger"><FaExclamationTriangle /></span>
                  <div className="dash-kpi-valor text-danger">
                    {resumen.documentosVencidos ?? 0}
                  </div>
                  <div className="dash-kpi-label">Vencidos</div>
                </div>
              </div>

            </div>
          )}

          {/* INFORMACIÓN GENERAL */}
          <div className="card shadow-sm p-4 mb-4">
            <div className="d-flex justify-content-between align-items-center mb-4">
              <h5 className="mb-0">Información General</h5>

              {!modoEdicion && permisoModulo("/clientes")?.puedeEditar && (
                <button
                  className="btn btn-outline-primary btn-sm"
                  onClick={() => setModoEdicion(true)}
                >
                  Editar
                </button>
              )}

              {modoEdicion && (
                <div className="d-flex gap-2">
                  <button
                    className="btn btn-success btn-sm"
                    onClick={guardarCambios}
                  >
                    Guardar
                  </button>

                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      setModoEdicion(false);
                      setClienteEditado(cliente);
                    }}
                  >
                    Cancelar
                  </button>
                </div>
              )}
            </div>

            <div className="row mb-4">
              <div className="col-md-3">
                <strong>RFC</strong>
                {modoEdicion ? (
                  <input
                    className="form-control"
                    value={clienteEditado.rfc || ""}
                    onChange={(e) =>
                      setClienteEditado({
                        ...clienteEditado,
                        rfc: e.target.value,
                      })
                    }
                  />
                ) : (
                  <div>{cliente.rfc}</div>
                )}
              </div>

              <div className="col-md-3">
                <strong>Tipo de operaciones</strong>
                {modoEdicion ? (
                  <select
                    className="form-select"
                    value={clienteEditado.tipoClienteId || ""}
                    onChange={(e) =>
                      setClienteEditado({
                        ...clienteEditado,
                        tipoClienteId: e.target.value,
                      })
                    }
                  >
                    <option value="1">Importación</option>
                    <option value="2">Exportación</option>
                    <option value="3">Ambos</option>
                  </select>
                ) : (
                  <div>
                    {cliente.tipoClienteId === 1
                      ? "Importación"
                      : cliente.tipoClienteId === 2
                        ? "Exportación"
                        : cliente.tipoClienteId === 3
                          ? "Ambos"
                          : "-"}
                  </div>
                )}
              </div>

              <div className="col-md-3">
                <strong>Estado</strong>
                <div>
                  {modoEdicion ? (
                    <input
                      type="checkbox"
                      checked={clienteEditado.activo === 1}
                      onChange={(e) =>
                        setClienteEditado({
                          ...clienteEditado,
                          activo: e.target.checked ? 1 : 0,
                        })
                      }
                    />
                  ) : (
                    <span
                      className={`badge px-3 py-2 ${
                        cliente.servicioPalco === 1
                          ? "bg-success"
                          : "bg-secondary"
                      }`}
                    >
                      {cliente.servicioPalco === 1 ? "Activo" : "Sin servicio"}
                    </span>
                  )}
                </div>
              </div>

              <div className="col-md-3">
                <strong>Tipo de cliente</strong>
                <div>
                  {modoEdicion ? (
                    <select
                      className="form-select"
                      value={clienteEditado.personaFM || ""}
                      onChange={(e) =>
                        setClienteEditado({
                          ...clienteEditado,
                          personaFM: e.target.value,
                        })
                      }
                    >
                      <option value="M">Persona Moral</option>
                      <option value="F">Persona Física</option>
                    </select>
                  ) : (
                    <span
                      className={`badge ${cliente.personaFM === "F" ? "bg-info" : "bg-dark"}`}
                    >
                      {cliente.personaFM === "F"
                        ? "Persona Física"
                        : "Persona Moral"}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <hr />

            <h6 className="mb-3">Dirección</h6>

            <div className="row">
              <div className="col-md-4">
                <strong>Calle</strong>
                {modoEdicion ? (
                  <input
                    className="form-control"
                    value={clienteEditado.calle || ""}
                    onChange={(e) =>
                      setClienteEditado({
                        ...clienteEditado,
                        calle: e.target.value,
                      })
                    }
                  />
                ) : (
                  <div>{cliente.calle ?? "-"}</div>
                )}
              </div>

              <div className="col-md-2">
                <strong>Número Exterior</strong>
                {modoEdicion ? (
                  <input
                    className="form-control"
                    value={clienteEditado.numero || ""}
                    onChange={(e) =>
                      setClienteEditado({
                        ...clienteEditado,
                        numero: e.target.value,
                      })
                    }
                  />
                ) : (
                  <div>{cliente.numero ?? "-"}</div>
                )}
              </div>

              <div className="col-md-2">
                <strong>Número Interior</strong>
                {modoEdicion ? (
                  <input
                    className="form-control"
                    value={clienteEditado.numeroInterior || ""}
                    onChange={(e) =>
                      setClienteEditado({
                        ...clienteEditado,
                        numeroInterior: e.target.value,
                      })
                    }
                  />
                ) : (
                  <div>{cliente.numeroInterior ?? "-"}</div>
                )}
              </div>

              <div className="col-md-4">
                <strong>Colonia</strong>
                {modoEdicion ? (
                  <input
                    className="form-control"
                    value={clienteEditado.colonia || ""}
                    onChange={(e) =>
                      setClienteEditado({
                        ...clienteEditado,
                        colonia: e.target.value,
                      })
                    }
                  />
                ) : (
                  <div>{cliente.colonia ?? "-"}</div>
                )}
              </div>

              <div className="col-md-3">
                <strong>Código Postal</strong>
                {modoEdicion ? (
                  <input
                    className="form-control"
                    value={clienteEditado.cp || ""}
                    onChange={(e) =>
                      setClienteEditado({
                        ...clienteEditado,
                        cp: e.target.value,
                      })
                    }
                  />
                ) : (
                  <div>{cliente.cp ?? "-"}</div>
                )}
              </div>

              <div className="col-md-3">
                <strong>Ciudad</strong>
                {modoEdicion ? (
                  <input
                    className="form-control"
                    value={clienteEditado.ciudad || ""}
                    onChange={(e) =>
                      setClienteEditado({
                        ...clienteEditado,
                        ciudad: e.target.value,
                      })
                    }
                  />
                ) : (
                  <div>{cliente.ciudad ?? "-"}</div>
                )}
              </div>

              <div className="col-md-3">
                <strong>Estado</strong>
                {modoEdicion ? (
                  <input
                    className="form-control"
                    value={clienteEditado.estado || ""}
                    onChange={(e) =>
                      setClienteEditado({
                        ...clienteEditado,
                        estado: e.target.value,
                      })
                    }
                  />
                ) : (
                  <div>{cliente.estado ?? "-"}</div>
                )}
              </div>

              <div className="col-md-3">
                <strong>País</strong>
                {modoEdicion ? (
                  <input
                    className="form-control"
                    value={clienteEditado.pais || ""}
                    onChange={(e) =>
                      setClienteEditado({
                        ...clienteEditado,
                        pais: e.target.value,
                      })
                    }
                  />
                ) : (
                  <div>{cliente.pais ?? "-"}</div>
                )}
              </div>
            </div>
          </div>

          {/* INFORMACIÓN PROCESOS PALCO */}
          <div className="card shadow-sm p-4 mb-4">
            <h5 className="mb-4">Información procesos Grupo Palco</h5>

            <div className="row mb-4">
              {/* EJECUTIVO OPERACIONES */}
              <div className="col-md-6">
                <strong>Ejecutivo de operaciones</strong>

                <div className="d-flex align-items-center mt-2">
                  <div className="flex-shrink-0"
                    style={{
                      width: "45px",
                      height: "45px",
                      borderRadius: "50%",
                      background: "#3A3839",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontWeight: "bold",
                      color: "#fff",
                    }}
                  >
                    {cliente.ejecutivoNombreOp?.charAt(0) || "?"}
                  </div>

                  <div className="ms-3" style={{ minWidth: 0 }}>
                    {modoEdicion ? (
                      <select
                        className="form-select"
                        value={clienteEditado.idEjecutivo || ""}
                        onChange={(e) =>
                          setClienteEditado({
                            ...clienteEditado,
                            idEjecutivo: parseInt(e.target.value),
                          })
                        }
                      >
                        <option value="">No asignado</option>

                        {catalogoEjecutivos.map((e) => (
                          <option key={e.id} value={e.id}>
                            {e.nombre}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <>
                        <div className="fw-bold">
                          {cliente.ejecutivoNombreOp || "No asignado"}
                        </div>

                        <div className="text-muted small">
                          Ejecutivo de operaciones
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* EJECUTIVO ALTAS */}
              <div className="col-md-6">
                <strong>Ejecutivo de altas</strong>

                <div className="d-flex align-items-center mt-2">
                  <div className="flex-shrink-0"
                    style={{
                      width: "45px",
                      height: "45px",
                      borderRadius: "50%",
                      background: "#FFCC33",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontWeight: "bold",
                      color: "#3A3839",
                    }}
                  >
                    {cliente.ejecutivoNombreVenta?.charAt(0) || "?"}
                  </div>

                  <div className="ms-3" style={{ minWidth: 0 }}>
                    <div className="fw-bold">
                      {modoEdicion ? (
                        <select
                          className="form-select"
                          value={clienteEditado.ejecutivoVentaId || ""}
                          onChange={(e) =>
                            setClienteEditado({
                              ...clienteEditado,
                              ejecutivoVentaId: parseInt(e.target.value),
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
                        <div className="fw-bold">
                          {cliente.ejecutivoNombreVenta || "No asignado"}
                        </div>
                      )}
                    </div>

                    <div className="text-muted small">Ejecutivo de altas</div>
                  </div>
                </div>
              </div>
            </div>

            <hr />

            <h6 className="mb-3">Empresas con las que tiene servicios</h6>

            <div className="row mb-4">
              <div className="col-md-3">
                <strong>Palco Consorcio</strong>
                <div>
                  {modoEdicion ? (
                    <div className="form-check form-switch">
                      <input
                        className="form-check-input"
                        type="checkbox"
                        checked={clienteEditado.servicioPalco === 1}
                        onChange={(e) =>
                          setClienteEditado({
                            ...clienteEditado,
                            servicioPalco: e.target.checked ? 1 : 0,
                          })
                        }
                      />

                      <label className="form-check-label">
                        Palco Consorcio
                      </label>
                    </div>
                  ) : (
                    <span
                      className={`badge px-3 py-2 ${
                        cliente.servicioPalco === 1
                          ? "bg-success"
                          : "bg-secondary"
                      }`}
                    >
                      {cliente.servicioPalco === 1 ? "Activo" : "Sin servicio"}
                    </span>
                  )}
                </div>
              </div>
              <div className="col-md-3">
                <strong>Servicios Logisticos Palco</strong>
                <div>
                  <div className="form-check form-switch">
                    <input
                      className="form-check-input"
                      type="checkbox"
                      checked={clienteEditado.servicioSLP === 1}
                      onChange={(e) =>
                        setClienteEditado({
                          ...clienteEditado,
                          servicioSLP: e.target.checked ? 1 : 0,
                        })
                      }
                    />

                    <label className="form-check-label">
                      Servicios Logísticos Palco
                    </label>
                  </div>
                </div>
              </div>
              <div className="col-md-3">
                <strong>S.G.L. Maya</strong>
                <div>
                  <div className="form-check form-switch">
                    <input
                      className="form-check-input"
                      type="checkbox"
                      checked={clienteEditado.servicioMAYA === 1}
                      onChange={(e) =>
                        setClienteEditado({
                          ...clienteEditado,
                          servicioMAYA: e.target.checked ? 1 : 0,
                        })
                      }
                    />

                    <label className="form-check-label">S.G.L. Maya</label>
                  </div>
                </div>
              </div>
              <div className="col-md-3">
                <strong>Ola Logistics</strong>
                <div>
                  <div className="form-check form-switch">
                    <input
                      className="form-check-input"
                      type="checkbox"
                      checked={clienteEditado.servicioOla === 1}
                      onChange={(e) =>
                        setClienteEditado({
                          ...clienteEditado,
                          servicioOla: e.target.checked ? 1 : 0,
                        })
                      }
                    />

                    <label className="form-check-label">Ola Logistics</label>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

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
      {tabActiva === "documentos" && (
        <>
          {/* AGREGAR DOCUMENTO */}
          <div className="card p-3 mb-4">
            <h5>Agregar Documento</h5>

            <select
              className="form-select mb-2"
              value={nuevoDoc.idDocumento}
              onChange={(e) =>
                setNuevoDoc({ ...nuevoDoc, idDocumento: e.target.value })
              }
            >
              <option value="">Seleccione documento</option>
              {/**
                            {catalogoDocs.map(doc=>(
                            <option key={doc.id} value={doc.id}>
                            {doc.nombreDocumento}
                            </option>
                            ))}
                            **/}

              {catalogoDocs
                .filter((doc) => {
                  const esCotizacionDoc = doc.nombreDocumento
                    ?.toLowerCase()
                    .normalize("NFD")
                    .replace(/[\u0300-\u036f]/g, "")
                    .includes("cotizacion");

                  // VENTAS -> SOLO COTIZACIONES
                  if (puedeSubirCotizaciones && !puedeSubirDocumentos) {
                    return esCotizacionDoc;
                  }

                  // ALTAS -> TODO MENOS COTIZACIONES
                  if (puedeSubirDocumentos) {
                    return true;
                  }

                  // ADMIN O AMBOS
                  return true;
                })
                .map((doc) => (
                  <option key={doc.id} value={doc.id}>
                    {doc.nombreDocumento}
                  </option>
                ))}
            </select>

            <input
              type="date"
              className="form-control mb-3"
              onChange={(e) =>
                setNuevoDoc({ ...nuevoDoc, fechaVencimiento: e.target.value })
              }
            />

            <div className="form-check mb-2">
              <input
                type="checkbox"
                className="form-check-input"
                id="noAplica"
                checked={noAplica}
                onChange={(e) => setNoAplica(e.target.checked)}
              />

              <label className="form-check-label">
                Documento no aplica (generar justificación)
              </label>
            </div>
            {/**    
                        {!modoEdicion && permisoModulo("/clientes")?.puedeEditar && (
                                                    
                            <UploadDocumentos
                                clienteId={id}
                                idDocumento={nuevoDoc.idDocumento}
                                fechaVencimiento={nuevoDoc.fechaVencimiento}
                                noAplica={noAplica}
                                onUploadComplete={()=>{
                                recargarCliente();
                                setNuevoDoc({
                                idDocumento:"",
                                fechaVencimiento:""
                                });
                                    setNoAplica(false);
                                }}
                            />
                        )}
                        **/}
            {!modoEdicion && (
              <>
                {/* DOCUMENTO SELECCIONADO */}
                {(() => {
                  const documentoSeleccionado = catalogoDocs.find(
                    (x) => x.id == nuevoDoc.idDocumento,
                  );

                  const esCotizacion = documentoSeleccionado?.nombreDocumento
                    ?.toLowerCase()
                    .normalize("NFD")
                    .replace(/[\u0300-\u036f]/g, "")
                    .includes("cotizacion");

                  // SIN DOCUMENTO SELECCIONADO
                  if (!nuevoDoc.idDocumento) {
                    return (
                      <UploadDocumentos
                        clienteId={id}
                        idDocumento={nuevoDoc.idDocumento}
                        fechaVencimiento={nuevoDoc.fechaVencimiento}
                        noAplica={noAplica}
                        puedeEditar={
                          !modoEdicion &&
                          permisoModulo("/clientes")?.puedeEditar
                        }
                        onUploadComplete={() => {
                          recargarCliente();

                          setNuevoDoc({
                            idDocumento: "",
                            fechaVencimiento: "",
                          });

                          setNoAplica(false);
                        }}
                      />
                    );
                  }

                  // COTIZACIONES -> SOLO VENTAS
                  if (esCotizacion && puedeSubirCotizaciones) {
                    return (
                      <UploadDocumentos
                        clienteId={id}
                        idDocumento={nuevoDoc.idDocumento}
                        fechaVencimiento={nuevoDoc.fechaVencimiento}
                        noAplica={noAplica}
                        puedeEditar={
                          !modoEdicion &&
                          permisoModulo("/clientes")?.puedeEditar
                        }
                        onUploadComplete={() => {
                          recargarCliente();

                          setNuevoDoc({
                            idDocumento: "",
                            fechaVencimiento: "",
                          });

                          setNoAplica(false);
                        }}
                      />
                    );
                  }

                  // DOCUMENTOS NORMALES -> ALTAS
                  if (!esCotizacion && puedeSubirDocumentos) {
                    return (
                      <UploadDocumentos
                        clienteId={id}
                        idDocumento={nuevoDoc.idDocumento}
                        fechaVencimiento={nuevoDoc.fechaVencimiento}
                        noAplica={noAplica}
                        puedeEditar={
                          !modoEdicion &&
                          permisoModulo("/clientes")?.puedeEditar
                        }
                        onUploadComplete={() => {
                          recargarCliente();

                          setNuevoDoc({
                            idDocumento: "",
                            fechaVencimiento: "",
                          });

                          setNoAplica(false);
                        }}
                      />
                    );
                  }

                  // SIN PERMISOS
                  return (
                    <div className="alert alert-warning mt-3 mb-0">
                      No tienes permisos para subir este tipo de documento.
                    </div>
                  );
                })()}
              </>
            )}
          </div>

          {/* DOCUMENTOS SUBIDOS */}
          <div className="card p-3 mb-4">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="mb-0">Documentos Subidos</h5>
              {cliente.documentos?.length > 0 && (
                <span className="dash-chip">{cliente.documentos.length} documentos</span>
              )}
            </div>

            {!cliente.documentos?.length ? (
              <div className="dash-vacio">
                <FaFolderOpen />
                <span>No hay documentos.</span>
              </div>
            ) : (
              <div className="docs-lista">
              <table className="table align-middle docs-tabla">
                <thead>
                  <tr>
                    <th>Documento</th>
                    <th>Vencimiento</th>
                    <th>Estado</th>
                    <th className="text-end">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {cliente.documentos.map((d) => {
                    const venc = estadoVencimiento(d.fechaVencimiento);
                    const archivo = tipoArchivo(d.rutaDocumento);
                    return (
                    <tr key={d.id}>
                      <td>
                        <div className="docs-nombre">
                          <span className={`docs-icono docs-icono-${archivo.clase}`}>
                            {archivo.icono}
                          </span>
                          <div style={{ minWidth: 0 }}>
                            <div className="fw-semibold text-break">
                              {d.nombreDocumento ?? `Documento ${d.idDocumento}`}
                            </div>
                            <small className="docs-ext">{archivo.ext}</small>
                          </div>
                        </div>
                      </td>
                      <td>
                        {d.fechaVencimiento ? (
                          <div className="docs-vence">
                            <span className="docs-fecha">
                              {new Date(d.fechaVencimiento).toLocaleDateString()}
                            </span>
                            <span className={`docs-dias docs-dias-${venc.tono}`}>
                              {venc.texto}
                            </span>
                          </div>
                        ) : (
                          <span className="text-muted">Sin vencimiento</span>
                        )}
                      </td>
                      <td>
                        {d.noAplica ? (
                          <span className="estatus-pastilla estatus-borrador">
                            <span className="estatus-punto" />
                            Justificado
                          </span>
                        ) : (
                          <span className="estatus-pastilla estatus-activo">
                            <span className="estatus-punto" />
                            Documento vigente
                          </span>
                        )}
                      </td>
                      <td>
                        <div className="docs-acciones">
                        <button
                          className="btn btn-sm btn-primary explorador-btn-icono"
                          title="Ver documento"
                          aria-label="Ver documento"
                          onClick={() => {
                            const url = `${api.defaults.baseURL}/documentos/ver?ruta=${encodeURIComponent(d.rutaDocumento)}`;

                            const extension = d.rutaDocumento
                              .split(".")
                              .pop()
                              .toLowerCase();

                            if (extension === "pdf") {
                              setDocPreview(url);
                            } else if (
                              extension === "doc" ||
                              extension === "docx" ||
                              extension === "xls" ||
                              extension === "xlsx"
                            ) {
                              window.open(
                                `${api.defaults.baseURL}/altas/clientes/documentos/descargar/${d.id}`,
                                "_blank",
                              );
                            } else {
                              window.open(url, "_blank");
                            }
                          }}
                        >
                          <FaEye />
                        </button>
                        <a
                          className="btn btn-sm btn-outline-secondary explorador-btn-icono"
                          href={`${api.defaults.baseURL}/altas/clientes/documentos/descargar/${d.id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Descargar"
                          aria-label="Descargar"
                        >
                          <FaDownload />
                        </a>

                        <button
                          className="btn btn-sm btn-outline-secondary explorador-btn-icono"
                          onClick={() => verHistorialDocumento(d.idDocumento)}
                          title="Historial de versiones"
                          aria-label="Historial de versiones"
                        >
                          <FaHistory />
                        </button>

                        {!modoEdicion &&
                          permisoModulo("/clientes")?.puedeEditar && (
                            <button
                              className="btn btn-sm btn-outline-danger explorador-btn-icono"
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

          {/* DOCUMENTOS REQUERIDOS */}
          {(() => {
            const subidos = docsRequeridos.filter((d) => d.subido && !d.vencido).length;
            const vencidos = docsRequeridos.filter((d) => d.vencido).length;
            const pendientes = docsRequeridos.length - subidos - vencidos;
            const pct = docsRequeridos.length
              ? Math.round((subidos / docsRequeridos.length) * 100)
              : 0;

            return (
          <div className="card p-3">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="mb-0">
                Documentos Requeridos ({docsRequeridos.length})
              </h5>
              <div className="docs-resumen">
                <span className="docs-resumen-item docs-dias-ok"><FaCheckCircle /> {subidos}</span>
                <span className="docs-resumen-item docs-dias-pendiente"><FaClock /> {pendientes}</span>
                <span className="docs-resumen-item docs-dias-vencido"><FaTimesCircle /> {vencidos}</span>
              </div>
            </div>

            {docsRequeridos.length > 0 && (
              <div className="docs-progreso mb-3">
                <div className="dash-barra">
                  <div className="dash-barra-relleno dash-bg-success" style={{ width: `${pct}%` }} />
                </div>
                <small>{pct}% de los documentos requeridos están al día</small>
              </div>
            )}

            <div className="docs-requeridos">
              {docsRequeridos.map((doc) => {
                let icono;
                let color;
                let estado;
                if (doc.vencido) {
                  icono = <FaTimesCircle />;
                  color = "danger";
                  estado = "Vencido";
                } else if (doc.subido) {
                  icono = <FaCheckCircle />;
                  color = "success";
                  estado = "Subido";
                } else {
                  icono = <FaClock />;
                  color = "secondary";
                  estado = "Pendiente";
                }
                return (
                  <div className={`docs-requerido docs-requerido-${color}`} key={doc.id}>
                    <span className="docs-requerido-icono">{icono}</span>
                    <div style={{ minWidth: 0 }}>
                      <div className="fw-semibold text-break">{doc.nombre}</div>
                      <small>{estado}</small>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
            );
          })()}
        </>
      )}
      {/*TabHistorial*/}
      {tabActiva === "historial" && (
        <div className="card p-4">
          <h5 className="mb-4">Historial del Expediente</h5>

          {eventos.length === 0 ? (
            <p className="text-muted">No hay movimientos registrados.</p>
          ) : (
            <div className="timeline-container">
              {eventos.map((e, index) => {
                let icon = "📄";
                let color = "#0d6efd";

                if (e.tipo === "contacto") {
                  icon = "👤";
                  color = "#6f42c1";
                }

                if (e.tipo === "cliente") {
                  icon = "✔";
                  color = "#198754";
                }

                return (
                  <div key={index} className="timeline-row">
                    <div className="timeline-dot" style={{ background: color }}>
                      {icon}
                    </div>

                    <div className="timeline-card">
                      <div className="d-flex justify-content-between">
                        <div className="fw-semibold">{e.texto}</div>

                        <small className="text-muted">
                          {dayjs(e.fecha).fromNow()}
                        </small>
                      </div>

                      <div className="text-muted small mt-1">
                        <span className="timeline-user">
                          {e.usuario?.charAt(0).toUpperCase()}
                        </span>

                        {e.usuario}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
      {/*TabProspeccion*/}
      {tabActiva === "prospeccion" && (
        <div className="card p-4">
          <h5 className="mb-4">Datos de prospeccion</h5>

          {!prospectoPorCliente?.idProspecto ? (
            <>
              <div
                className="alert alert-warning d-flex align-items-center"
                role="alert"
              >
                <svg
                  className="bi flex-shrink-0 me-2"
                  role="img"
                  aria-label="Warning:"
                >
                  <use xlink:href="#exclamation-triangle-fill" />
                </svg>
                <div>
                  Este cliente no contiene informacion procedente de
                  prospeccion.
                </div>
              </div>
            </>
          ) : (
            <div className="row">
              <div className="col-md-3 my-4">
                <strong>Nombre del prospecto</strong>
                <div>{prospecto.nombre || ""}</div>
              </div>
              <div className="col-md-3 my-4">
                <strong>Servicio</strong>
                <div>
                  <Select
                    readOnly
                    closeMenuOnSelect={false}
                    isMulti
                    placeholder="Seleccione servicio"
                    options={servicios.map((r) => ({
                      value: r.id,
                      label: r.servicio,
                    }))}
                    value={servicios
                      .map((r) => ({
                        value: r.id,
                        label: r.servicio,
                      }))
                      .filter((opcion) =>
                        (serviciosRegistrados ?? [])
                          .map((x) => x.idServicio)
                          .includes(opcion.value),
                      )}
                  />
                </div>
              </div>
              <div className="col-md-3 my-4">
                <strong>Tipo Compañia</strong>
                <div>
                  <select disabled value={prospecto.idTipoEmpresa}>
                    <option value="">Seleccione tipo empresa</option>

                    {tipoEmpresa.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.tipo}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="col-md-3 my-4">
                <strong>Aduanas</strong>
                <div>{prospecto.aduanas || ""}</div>
              </div>
              <div className="col-md-3">
                <strong>Tipo Contacto</strong>
                <div>{prospecto.tipoContacto || ""}</div>
              </div>
              <div className="col-md-3">
                <strong>Nivel Urgencia</strong>
                <div>{prospecto.nivelUrgencia || ""}</div>
              </div>
            </div>
          )}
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
