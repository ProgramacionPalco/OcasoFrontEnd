import { Fragment, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../services/api";

import { DataGrid } from "@mui/x-data-grid";
import Paginacion from "../../components/Paginacion";
import {
  FaAddressBook,
  FaUsers,
  FaSearch,
  FaPlus,
  FaFileInvoiceDollar,
  FaHourglassHalf,
  FaUserCheck,
  FaExchangeAlt,
  FaUserPlus,
  FaBuilding,
  FaMapMarkerAlt,
  FaTruck,
  FaCalendarCheck,
  FaChevronUp,
  FaSave,
  FaChevronRight,
  FaTimes,
  FaComment,
  FaCheckCircle,
  FaUserClock,
} from "react-icons/fa";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import "dayjs/locale/es";

dayjs.extend(relativeTime);
dayjs.locale("es");

// Quita acentos y pasa a minúsculas para comparar
const normalizar = (texto) =>
  String(texto ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();

// Un filtro coincide si algún campo del prospecto contiene el texto (misma regla de antes)
const coincide = (prospecto, filtro) => {
  const f = normalizar(filtro);
  if (!f) return true;
  return Object.values(prospecto).some((valor) => normalizar(valor).includes(f));
};

// Grupo del estatus (prospección, cotización, intermedio, altas) para color y filtros
const grupoEstatus = (descripcion) => {
  const n = normalizar(descripcion);
  if (n.startsWith("prospec")) return "prospeccion";
  if (n.startsWith("cotiz")) return "cotizacion";
  if (n.startsWith("interm")) return "intermedio";
  if (n.startsWith("alta")) return "altas";
  return "";
};

const claseUrgencia = (nivel) => {
  const n = normalizar(nivel);
  if (n.startsWith("crit")) return "critica";
  if (n.startsWith("alta")) return "alta";
  if (n.startsWith("media")) return "media";
  return "baja";
};

// Estilo del DataGrid alineado al tema (claro y oscuro)
const estiloGridProspectos = {
  border: 0,
  backgroundColor: "transparent",
  fontSize: 14,
  "& .MuiDataGrid-columnHeaders, & .MuiDataGrid-columnHeader": {
    backgroundColor: "var(--bs-tertiary-bg)",
  },
  "& .MuiDataGrid-columnHeaderTitle": {
    fontWeight: 600,
    fontSize: 12,
    textTransform: "uppercase",
    letterSpacing: ".03em",
    color: "var(--bs-secondary-color)",
  },
  "& .MuiDataGrid-cell": {
    borderColor: "var(--bs-border-color-translucent)",
    display: "flex",
    alignItems: "center",
  },
  "& .MuiDataGrid-cell:focus, & .MuiDataGrid-cell:focus-within, & .MuiDataGrid-columnHeader:focus": {
    outline: "none",
  },
  "& .MuiDataGrid-row:hover": {
    backgroundColor: "var(--bs-tertiary-bg)",
  },
  "& .MuiDataGrid-footerContainer": {
    borderColor: "var(--bs-border-color-translucent)",
  },
};

import Select from "react-select";
import makeAnimated from "react-select/animated";

import Swal from "sweetalert2";

import UbicacionSelects from "./components/UbicacionSelects";
import AduanasSelect from "./components/AduanasSelect";

const formProspectoInicial = {
  /* idServicio: "", */
  nombre: "",
  idTipoEmpresa: "",
  /* contacto: "",
  correo: "",
  telefono: "",
  ext: "", */
  tipoContacto: "",
  fechaContacto: "",
  idAduanas: [],
  rutasOperacion: "",
  volumenEstimadoMensual: "",
  mercanciasProductos: "",
  asuntoCorreo: "",
  nivelUrgencia: "",
  comentarios: "",
  idEjecutivo: "",
  tipoOperacion: "",
  logistica: false,
  importador: false,
  idPais: null,
  idEstado: null,
  idCiudad: null,
};

const nuevoContactoInicial = {
  contacto: "",
  correo: "",
  telefono: "",
  extension: "",
};

function Prospectos() {
  /* import del select para seleccion multiple */
  const animatedComponents = makeAnimated();

  /* catalogos */
  const [prospectos, setProspectos] = useState([]);
  const [servicios, setServicios] = useState([]);
  const [ejecutivos, setEjecutivos] = useState([]);
  const [tipoEmpresa, setTipoEmpresa] = useState([]);
  const [estatus, setEstatus] = useState([]);

  /* modales */
  const [modalNuevoProspecto, setModalNuevoProspecto] = useState(false);
  const [modalEstatus, setModalEstatus] = useState(false);

  /* seccion contactos */
  const [seccionContacto, setSeccionContacto] = useState(false);

  /* variables */
  const [loading, setLoading] = useState(true);
  const [busqueda, setBusqueda] = useState("");
  const [filtroEstatus, setFiltroEstatus] = useState("");
  const [filtroEjecutivo, setFiltroEjecutivo] = useState("");
  const [paginado, setPaginado] = useState({ clave: "", page: 0, pageSize: 15 });
  const [btnCotizar, setBtnCotizar] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  /* formularios */
  const [formProspecto, setFormProspecto] = useState(formProspectoInicial);

  const [formEstatus, setFormEstatus] = useState({
    id: "",
    idEstatus: "",
  });

  const [formComentarios, setFormComentarios] = useState({
    idProspecto: "",
    idEstatus: "",
    comentario: "",
  });

  const [formContactos, setFormContactos] = useState([]);

  const [nuevoContacto, setNuevoContacto] = useState(nuevoContactoInicial);

  const [formServicios, setFormServicios] = useState([]);

  const navigate = useNavigate();

  const cerrarModalNuevoProspecto = () => {
    setFormProspecto(formProspectoInicial);
    setFormServicios([]);
    setFormContactos([]);
    setNuevoContacto(nuevoContactoInicial);
    setSeccionContacto(false);
    setModalNuevoProspecto(false);
  };

  const validarProspecto = async () => {
    const camposVacios = [];

    if (!formProspecto.nombre?.trim()) camposVacios.push("Nombre");

    if (!formProspecto.fechaContacto) camposVacios.push("Fecha de contacto");

    if (!formProspecto.idEjecutivo) camposVacios.push("Ejecutivo");

    if (formContactos.length === 0)
      camposVacios.push("Al menos un contacto para registro inicial");

    if (camposVacios.length > 0) {
      /* alert(
        "Los siguientes campos son obligatorios:\n\n" + camposVacios.join("\n"),
      ); */

      await Swal.fire({
        icon: "warning",
        title: "Campos obligatorios",
        html: `Los siguientes campos son obligatorios:<br><br>${camposVacios.join("<br>")}`,
        confirmButtonText: "Aceptar",
        confirmButtonColor: "#830912",
        allowOutsideClick: false,
      });

      return false;
    }

    return true;
  };

  const validarContacto = async () => {
    const camposVacios = [];

    if (!nuevoContacto.contacto) camposVacios.push("Contacto");

    if (!nuevoContacto.correo?.trim() && !nuevoContacto.telefono?.trim()) {
      camposVacios.push("Correo o Teléfono");
    }

    if (camposVacios.length > 0) {
      /*  alert(
        "" +
          .join("\n"),
      ); */

      await Swal.fire({
        icon: "warning",
        title: "Campos obligatorios",
        html: `Campos obligatorios para registro de contacto:<br><br>${camposVacios.join("<br>")}`,
        confirmButtonText: "Aceptar",
        confirmButtonColor: "#830912",
        allowOutsideClick: false,
      });

      return false;
    }

    return true;
  };

  const obtenerProspectos = async () => {
    try {
      const res = await api.post("/ventas/ObtenerProspectos");

      setProspectos(res.data);
    } catch (error) {
      console.error("Error:", error.response?.data);
      console.error("Status:", error.response?.status);
    } finally {
      setLoading(false);
    }
  };

  const obtenerServicios = async () => {
    try {
      const res = await api.post("/ventas/obtenerServicios");

      setServicios(res.data);
    } catch (error) {
      console.error("Error:", error.response?.data);
      console.error("Status:", error.response?.status);
    } finally {
      setLoading(false);
    }
  };

  const obtenerEjecutivos = async () => {
    try {
      const res = await api.get("/catalogos/ejecutivosVentasProspectos");
      setEjecutivos(res.data);
    } catch (error) {
      console.error("Error cargando ejecutivos ventas", error);
    }
  };

  const guardarNuevosProspectos = async () => {
    try {
      const res = await api.post("/ventas/crearProspecto", formProspecto);
      return res.data;
    } catch (error) {
      console.log(error.response?.data);
      return error.response?.data;
    }
  };

  const obtenerTipoEmpresa = async () => {
    try {
      const res = await api.post("/ventas/obtenerTipoEmpresa", formProspecto);
      setTipoEmpresa(res.data);
    } catch (error) {
      console.log(error.response?.data);
    }
  };

  const obtenerEstatus = async (idEstatus) => {
    try {
      const res = await api.post(
        `/ventas/obtenerEstatus?idEstatus=${idEstatus}`,
      );

      setEstatus(res.data);
    } catch (error) {
      console.error("Error:", error.response?.data);
      console.error("Error cargando estatus", error);
    }
  };

  // Búsqueda, estatus y ejecutivo se combinan (antes compartían la misma variable)
  const prospectosFiltrados = prospectos.filter(
    (p) =>
      coincide(p, busqueda) &&
      (!filtroEstatus || grupoEstatus(p.descripcionEstatus) === filtroEstatus) &&
      (!filtroEjecutivo || normalizar(p.nombreEjecutivo).replace(/s+/g, " ") === normalizar(filtroEjecutivo).replace(/s+/g, " ")),
  );

  // Opciones del selector de ejecutivo: con cuántos prospectos tiene cada uno
  const limpiarNombre = (t) => String(t ?? "").replace(/\s+/g, " ").trim();
  const opcionesEjecutivo = ejecutivos
    .map((r) => {
      const nombre = `${r.nombre} ${r.apellidoPaterno ?? ""} ${r.apellidoMaterno ?? ""}`;
      const clave = normalizar(limpiarNombre(nombre));
      return {
        value: nombre,
        label: limpiarNombre(nombre),
        total: prospectos.filter((p) => normalizar(limpiarNombre(p.nombreEjecutivo)) === clave).length,
      };
    })
    .sort((a, b) => b.total - a.total || a.label.localeCompare(b.label, "es"));

  const inicialesDe = (nombre) =>
    limpiarNombre(nombre)
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join("");

  const hayFiltros = Boolean(busqueda || filtroEstatus || filtroEjecutivo);

  // Paginado: al cambiar cualquier filtro se vuelve a la primera página
  const claveFiltros = [busqueda, filtroEstatus, filtroEjecutivo].join("|");
  const totalPaginas = Math.max(1, Math.ceil(prospectosFiltrados.length / paginado.pageSize));
  const paginaActual =
    paginado.clave === claveFiltros ? Math.min(paginado.page, totalPaginas - 1) : 0;
  const cambiarPaginado = (cambios) =>
    setPaginado((prev) => ({ ...prev, page: paginaActual, ...cambios, clave: claveFiltros }));
  const limpiarFiltros = () => {
    setBusqueda("");
    setFiltroEstatus("");
    setFiltroEjecutivo("");
  };

  const actualizarEstatusProspectos = async () => {
    try {
      const res = await api.post(
        "/ventas/actualizarEstatusProspectos",
        formEstatus,
      );
      return res.data;
    } catch (error) {
      console.log(error.response?.data);
      return error.response?.data;
    }
  };

  const registrarComentario = async () => {
    try {
      const res = await api.post(
        "/ventas/registrarComentario",
        formComentarios,
      );
      return res.data;
    } catch (error) {
      console.log(error.response?.data);
      return error.response?.data;
    }
  };

  const agregarContacto = async () => {
    const contacto = {
      id: Date.now(),
      idProspecto: "",
      ...nuevoContacto,
    };

    setFormContactos([...formContactos, contacto]);
  };

  const guardarContactos = async (contactos) => {
    try {
      const res = await api.post("/ventas/crearContacto", contactos);
      return res.data;
    } catch (error) {
      console.log(error.response?.data);
      return error.response?.data;
    }
  };

  const guardarServicios = async (servicios) => {
    try {
      console.log(servicios);

      const res = await api.post("/ventas/crearServicioRegistrado", servicios);
      return res.data;
    } catch (error) {
      console.log(error.response?.data);
      return error.response?.data;
    }
  };

  useEffect(() => {
    obtenerProspectos();
    obtenerEjecutivos();
  }, []);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 991);
    };

    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Abre el modal para cambiar el estatus (misma lógica para tabla y tarjetas)
  const abrirCambioEstatus = async (prospecto) => {
    const idEstatus = prospecto.estatus;

    setFormEstatus({
      ...formEstatus,
      idEstatus: idEstatus,
      id: prospecto.id,
    });

    setFormComentarios({
      ...formComentarios,
      idProspecto: prospecto.id,
      idEstatus: idEstatus,
    });

    /* if (idEstatus >= 4) {
      setBtnCotizar(true);
    } else {
      setBtnCotizar(false);
    } */

    await obtenerEstatus(idEstatus);

    setModalEstatus(true);
  };


  const abrirSeguimiento = (id) => navigate(`/prospectos/prospectoSeguimiento/${id}`);

  // Fecha corta y, debajo, hace cuánto
  const celdaFecha = (valor) =>
    valor ? (
      <div className="prospecto-fecha-celda">
        <span>{dayjs(valor).format("DD/MM/YYYY")}</span>
        <small>{dayjs(valor).fromNow()}</small>
      </div>
    ) : (
      <span className="text-muted">—</span>
    );

  // Pastilla de estatus: grupo con su color + subestatus; al pulsarla se cambia el estatus
  const pastillaEstatus = (p) => (
    <button
      type="button"
      className={`estatus-boton estatus-grupo-${grupoEstatus(p.descripcionEstatus) || "otro"}`}
      title="Cambiar estatus"
      onClick={(e) => {
        e.stopPropagation();
        abrirCambioEstatus(p);
      }}
    >
      <span className="estatus-punto" />
      <span className="estatus-boton-texto">
        <strong>{p.descripcionEstatus}</strong>
        {p.descripcionSubEstatus && <small>{p.descripcionSubEstatus}</small>}
      </span>
      <FaExchangeAlt className="estatus-boton-icono" />
    </button>
  );

  const columns = [
    {
      field: "nombre",
      headerName: "Prospecto",
      flex: 1.6,
      minWidth: 240,
      renderCell: (params) => (
        <button
          type="button"
          className="cliente-nombre prospecto-nombre-btn"
          onClick={() => abrirSeguimiento(params.row.id)}
          title="Abrir seguimiento"
        >
          <span className="cliente-avatar">
            {(params.value || "?").trim().charAt(0).toUpperCase()}
          </span>
          <span style={{ minWidth: 0, lineHeight: 1.25 }}>
            <span className="d-block text-truncate prospecto-nombre">{params.value}</span>
            {params.row.tipoCompañia && (
              <span className="d-block prospecto-tipo text-truncate">{params.row.tipoCompañia}</span>
            )}
          </span>
        </button>
      ),
    },
    {
      field: "descripcionEstatus",
      headerName: "Estatus",
      flex: 1.1,
      minWidth: 190,
      renderCell: (params) => pastillaEstatus(params.row),
    },
    {
      field: "nivelUrgencia",
      headerName: "Urgencia",
      flex: 0.7,
      minWidth: 110,
      renderCell: (params) =>
        params.value ? (
          <span className={`urgencia-pastilla urgencia-${claseUrgencia(params.value)}`}>
            {params.value}
          </span>
        ) : (
          <span className="text-muted">—</span>
        ),
    },
    {
      field: "nombreEjecutivo",
      headerName: "Ejecutivo",
      flex: 1,
      minWidth: 170,
      renderCell: (params) =>
        params.value ? (
          <span className="text-truncate" title={params.value}>{params.value}</span>
        ) : (
          <span className="text-muted">Sin asignar</span>
        ),
    },
    {
      field: "fechaContacto",
      headerName: "Contacto",
      flex: 0.8,
      minWidth: 120,
      renderCell: (params) => celdaFecha(params.row.fechaContacto),
    },
    {
      field: "fechaRegistro",
      headerName: "Registro",
      flex: 0.8,
      minWidth: 120,
      renderCell: (params) => celdaFecha(params.row.fechaRegistro),
    },
    {
      field: "acciones",
      headerName: "",
      sortable: false,
      filterable: false,
      disableColumnMenu: true,
      width: 110,
      align: "right",
      renderCell: (params) => (
        <button
          type="button"
          className="btn btn-sm btn-outline-primary prospecto-abrir"
          onClick={() => abrirSeguimiento(params.row.id)}
        >
          Abrir <FaChevronRight />
        </button>
      ),
    },
  ];

  const columnsContactos = [
    { field: "contacto", headerName: "Contacto", flex: 1, minWidth: 120 },
    { field: "correo", headerName: "Correo", flex: 1, minWidth: 120 },
    { field: "telefono", headerName: "Telefono", flex: 1, minWidth: 120 },
    { field: "extension", headerName: "Extension", flex: 1, minWidth: 120 },
  ];

  const FILTROS_ESTATUS = [
    { valor: "", texto: "Todos", icono: <FaUsers />, tono: "primary" },
    { valor: "prospeccion", texto: "Prospección", icono: <FaSearch />, tono: "info" },
    { valor: "cotizacion", texto: "Cotización", icono: <FaFileInvoiceDollar />, tono: "purple" },
    { valor: "intermedio", texto: "Intermedio", icono: <FaUserClock />, tono: "warning", etiqueta: "Por asignar" },
    { valor: "altas", texto: "Altas", icono: <FaUserCheck />, tono: "success", etiqueta: "Concluido" },
  ];

  const conteoEstatus = (valor) =>
    valor ? prospectos.filter((p) => grupoEstatus(p.descripcionEstatus) === valor).length : prospectos.length;

  return (
    <div className="container-fluid dash">
      <div>

        {/* ========================= */}
        {/* ENCABEZADO (compacto) */}
        {/* ========================= */}

        <div className="dash-hero tareas-hero mb-3">
          <div className="tareas-hero-texto">
            <span className="dash-eyebrow">Ventas</span>
            <div className="tareas-hero-titulo">
              <h2 className="dash-titulo">Tareas</h2>
            </div>
          </div>

          <div className="tareas-hero-acciones">
            <span className="tareas-hero-total">
              <FaUsers /> <strong>{prospectos.length.toLocaleString("es-MX")}</strong> prospectos registrados
            </span>
            <button
              type="button"
              className="btn btn-light dash-btn-hero"
              onClick={async () => {
                await obtenerServicios();
                await obtenerTipoEmpresa();

                setModalNuevoProspecto(true);
              }}
            >
              <FaPlus />
              Nueva tarea
            </button>
          </div>
        </div>

        {/* ========================= */}
        {/* BÚSQUEDA: prospecto + ejecutivo */}
        {/* ========================= */}

        <div className="tareas-busqueda mb-3">
          <div className="tareas-busqueda-campos">
            <label className="tareas-campo tareas-campo-texto">
              <span className="tareas-campo-etiqueta">Buscar prospecto</span>
              <span className="tareas-campo-control">
                <FaSearch className="tareas-campo-icono" />
                <input
                  type="text"
                  placeholder="Nombre, tipo de empresa, urgencia…"
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  onKeyDown={(e) => e.key === "Escape" && setBusqueda("")}
                  aria-label="Buscar prospecto"
                  autoComplete="off"
                />
                {busqueda && (
                  <button
                    type="button"
                    className="tareas-campo-borrar"
                    onClick={() => setBusqueda("")}
                    aria-label="Borrar búsqueda"
                    title="Borrar (Esc)"
                  >
                    <FaTimes />
                  </button>
                )}
              </span>
            </label>

            <div className="tareas-campo tareas-campo-ejecutivo">
              <span className="tareas-campo-etiqueta" id="etiqueta-ejecutivo">Ejecutivo de ventas</span>
              <Select
                className="tareas-select"
                classNamePrefix="rs"
                aria-labelledby="etiqueta-ejecutivo"
                placeholder={<span className="tareas-select-placeholder"><FaUsers /> Todos los ejecutivos</span>}
                isClearable
                isSearchable
                options={opcionesEjecutivo}
                value={opcionesEjecutivo.find((o) => o.value === filtroEjecutivo) ?? null}
                onChange={(opcion) => setFiltroEjecutivo(opcion?.value ?? "")}
                formatOptionLabel={(o, { context }) => (
                  <span className="tareas-opcion">
                    <span className="tareas-opcion-avatar">{inicialesDe(o.label)}</span>
                    <span className="tareas-opcion-nombre">{o.label}</span>
                    {context === "menu" && (
                      <span className={`tareas-opcion-total ${o.total ? "" : "vacio"}`}>{o.total}</span>
                    )}
                  </span>
                )}
                noOptionsMessage={() => "Sin coincidencias"}
                menuPortalTarget={document.body}
                styles={{ menuPortal: (base) => ({ ...base, zIndex: 1060 }) }}
              />
            </div>
          </div>

          <div className="tareas-busqueda-pie">
            <span className="tareas-resultado">
              <strong>{prospectosFiltrados.length.toLocaleString("es-MX")}</strong>
              {hayFiltros ? ` de ${prospectos.length.toLocaleString("es-MX")} prospectos coinciden` : " prospectos en total"}
            </span>

            {hayFiltros && (
              <button type="button" className="tareas-limpiar" onClick={limpiarFiltros}>
                <FaTimes /> Limpiar filtros
              </button>
            )}
          </div>
        </div>

        {/* ========================= */}
        {/* SELECTOR DE ESTATUS: flujo del proceso */}
        {/* ========================= */}

        <div className="tareas-flujo mb-4" role="group" aria-label="Filtrar por estatus">
          <button
            type="button"
            className={`tareas-etapa tareas-etapa-todos ${filtroEstatus === "" ? "activo" : ""}`}
            onClick={() => setFiltroEstatus("")}
            aria-pressed={filtroEstatus === ""}
          >
            <span className="tareas-etapa-icono"><FaUsers /></span>
            <span className="tareas-etapa-texto">
              <span className="tareas-etapa-nombre">Todos</span>
              <span className="tareas-etapa-valor">{conteoEstatus("").toLocaleString("es-MX")}</span>
            </span>
          </button>

          {[
            { titulo: "En proceso", clase: "proceso", etapas: FILTROS_ESTATUS.filter((f) => ["prospeccion", "cotizacion"].includes(f.valor)) },
            { titulo: "Concluidos", clase: "concluido", etapas: FILTROS_ESTATUS.filter((f) => ["intermedio", "altas"].includes(f.valor)) },
          ].map((g) => (
            <div key={g.clase} className={`tareas-grupo tareas-grupo-${g.clase}`}>
              <span className="tareas-grupo-titulo">
                {g.clase === "concluido" ? <FaCheckCircle /> : <FaHourglassHalf />} {g.titulo}
              </span>
              <div className="tareas-grupo-etapas">
                {g.etapas.map((f, i) => (
                  <Fragment key={f.valor}>
                    {i > 0 && <FaChevronRight className="tareas-flecha" aria-hidden="true" />}
                    <button
                      type="button"
                      className={`tareas-etapa tareas-etapa-${f.valor} ${filtroEstatus === f.valor ? "activo" : ""}`}
                      onClick={() => setFiltroEstatus(filtroEstatus === f.valor ? "" : f.valor)}
                      aria-pressed={filtroEstatus === f.valor}
                      title={filtroEstatus === f.valor ? "Ver todos" : `Ver solo ${f.texto.toLowerCase()}`}
                    >
                      <span className={`tareas-etapa-icono dash-tono-${f.tono}`}>{f.icono}</span>
                      <span className="tareas-etapa-texto">
                        <span className="tareas-etapa-nombre">{f.texto}</span>
                        <span className="tareas-etapa-valor">{conteoEstatus(f.valor).toLocaleString("es-MX")}</span>
                      </span>
                      {f.etiqueta && <span className={`tareas-etapa-etiqueta tareas-etiqueta-${f.valor}`}>{f.etiqueta}</span>}
                    </button>
                  </Fragment>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* ========================= */}
        {/* LISTADO */}
        {/* ========================= */}

        <div className="dash-panel p-0 overflow-hidden mb-4">


            {!isMobile ? (
              <>
                {/* TABLA */}

                <div
                  className="table-responsive-custom"
                  style={{
                    width: "100%",
                    overflowX: "auto",
                  }}
                >
                  <div
                    style={{
                      width: "100%",
                      minWidth: 1000,
                    }}
                  >
                    <DataGrid
                      rows={prospectosFiltrados}
                      columns={columns}
                      loading={loading}
                      rowHeight={60}
                      pageSizeOptions={[10, 15, 25, 50, 100]}
                      disableRowSelectionOnClick
                      autoHeight
                      hideFooter
                      paginationModel={{ page: paginaActual, pageSize: paginado.pageSize }}
                      onPaginationModelChange={(m) => cambiarPaginado(m)}
                      initialState={{
                        sorting: {
                          sortModel: [{ field: "fechaRegistro", sort: "desc" }],
                        },
                      }}
                      localeText={{ noRowsLabel: "No hay prospectos para mostrar" }}
                      sx={estiloGridProspectos}
                    />
                  </div>
                </div>
              </>
            ) : (
              <div className="p-3">
                {/* CARDS PARA MÓVIL */}

                {loading && (
                  <div className="dash-vacio">
                    <div className="spinner-border text-primary" role="status" />
                    <span>Cargando prospectos…</span>
                  </div>
                )}

                {!loading && prospectosFiltrados.length === 0 && (
                  <div className="dash-vacio">
                    <FaUsers />
                    <span>No hay prospectos para mostrar.</span>
                  </div>
                )}

                {prospectosFiltrados
                  .slice(paginaActual * paginado.pageSize, (paginaActual + 1) * paginado.pageSize)
                  .map((prospecto) => (
                  <div className="cliente-tarjeta" key={prospecto.id}>

                    <div className="d-flex align-items-start gap-3">
                      <span className="cliente-avatar">
                        {(prospecto.nombre || "?").trim().charAt(0).toUpperCase()}
                      </span>

                      <div className="flex-grow-1" style={{ minWidth: 0 }}>
                        <div className="d-flex justify-content-between align-items-start gap-2">
                          <div className="fw-semibold text-break">{prospecto.nombre}</div>
                          {prospecto.nivelUrgencia && (
                            <span className={`urgencia-pastilla urgencia-${claseUrgencia(prospecto.nivelUrgencia)}`}>
                              {prospecto.nivelUrgencia}
                            </span>
                          )}
                        </div>
                        <div className="small text-muted text-break">{prospecto.tipoCompañia}</div>
                      </div>
                    </div>

                    <div className="prospecto-tarjeta-pie">
                      {pastillaEstatus(prospecto)}
                    </div>

                    <div className="prospecto-tarjeta-datos">
                      <div>
                        <small>Ejecutivo</small>
                        <span>{prospecto.nombreEjecutivo || "Sin asignar"}</span>
                      </div>
                      <div>
                        <small>Contacto</small>
                        <span>{prospecto.fechaContacto ? dayjs(prospecto.fechaContacto).format("DD/MM/YYYY") : "Sin fecha"}</span>
                      </div>
                      <div>
                        <small>Registro</small>
                        <span>{prospecto.fechaRegistro ? dayjs(prospecto.fechaRegistro).format("DD/MM/YYYY") : "Sin fecha"}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      className="btn btn-sm btn-outline-primary w-100 mt-2"
                      onClick={() => abrirSeguimiento(prospecto.id)}
                    >
                      Abrir seguimiento <FaChevronRight />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {!loading && prospectosFiltrados.length > 0 && (
              <Paginacion
                total={prospectosFiltrados.length}
                pagina={paginaActual + 1}
                porPagina={paginado.pageSize}
                onPagina={(p) => cambiarPaginado({ page: p - 1 })}
                onPorPagina={(n) => cambiarPaginado({ page: 0, pageSize: n })}
              />
            )}
        </div>

        {/* MODAL PROSPECTO */}

        {modalNuevoProspecto && (
          <div className="modal-overlay">
            <div className="modal-box-prospectos modal-prospectos modal-nuevo-prospecto">
              <div className="modal-header modal-header-nuevo-prospecto">
                <div className="d-flex align-items-center gap-3">
                  <span className="np-header-icono"><FaUserPlus /></span>
                  <div>
                    <h2>Registrar Prospecto</h2>
                    <small className="np-header-sub">Captura los datos del nuevo prospecto y sus contactos</small>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-close"
                  aria-label="Cerrar"
                  onClick={cerrarModalNuevoProspecto}
                />
              </div>

              <div className="modal-body-nuevo-prospecto">
                <div className="form-grid-nuevo-prospecto">
                  {/* DATOS GENERALES */}
                  <h6 className="seccion-nuevo-prospecto"><FaBuilding /> Datos generales</h6>

                  <div className="form-group full-prospectos">
                    <label>Nombre</label>
                    <input
                      autoComplete="off"
                      value={formProspecto.nombre || ""}
                      onChange={(e) =>
                        setFormProspecto({
                          ...formProspecto,
                          nombre: e.target.value,
                        })
                      }
                    />
                  </div>

                  <div className="form-group span-3-prospectos">
                    <label>Tipo Compañia</label>

                    <select
                      value={formProspecto.idTipoEmpresa}
                      onChange={(e) =>
                        setFormProspecto({
                          ...formProspecto,
                          idTipoEmpresa: parseInt(e.target.value),
                        })
                      }
                    >
                      <option value="">Seleccione tipo empresa</option>

                      {tipoEmpresa.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.tipo}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group span-3-prospectos">
                    <label>Servicio</label>

                    <Select
                      closeMenuOnSelect={false}
                      components={animatedComponents}
                      isMulti
                      placeholder="Seleccione servicio"
                      classNamePrefix="rs"
                      menuPortalTarget={document.body}
                      styles={{
                        menuPortal: (base) => ({ ...base, zIndex: 10000 }),
                      }}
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
                          formProspecto.idServicios?.includes(opcion.value),
                        )}
                      onChange={(opciones) => {
                        const seleccionados = opciones.map((x) => ({
                          idProspecto: "",
                          idServicio: Number(x.value),
                        }));

                        setFormServicios(seleccionados);

                        setFormProspecto({
                          ...formProspecto,
                          idServicios: opciones.map((x) => Number(x.value)),
                        });
                      }}
                    />
                  </div>

                  <div className="form-group span-3-prospectos">
                    <label>Contacto obtenido a travez de</label>

                    <input
                      autoComplete="off"
                      value={formProspecto.tipoContacto || ""}
                      onChange={(e) =>
                        setFormProspecto({
                          ...formProspecto,
                          tipoContacto: e.target.value,
                        })
                      }
                    />
                  </div>

                  <div className="form-group span-3-prospectos">
                    <label>Asunto Correo</label>

                    <input
                      autoComplete="off"
                      value={formProspecto.asuntoCorreo || ""}
                      onChange={(e) =>
                        setFormProspecto({
                          ...formProspecto,
                          asuntoCorreo: e.target.value,
                        })
                      }
                    />
                  </div>

                  {/* UBICACION */}
                  <h6 className="seccion-nuevo-prospecto"><FaMapMarkerAlt /> Ubicación</h6>

                  <UbicacionSelects
                    idPais={formProspecto.idPais}
                    idEstado={formProspecto.idEstado}
                    idCiudad={formProspecto.idCiudad}
                    onChange={(cambios) =>
                      setFormProspecto((prev) => ({ ...prev, ...cambios }))
                    }
                  />

                  {/* OPERACION */}
                  <h6 className="seccion-nuevo-prospecto"><FaTruck /> Operación</h6>

                  <div className="form-group span-2-prospectos">
                    <label>Tipo Operacion</label>

                    <input
                      autoComplete="off"
                      value={formProspecto.tipoOperacion || ""}
                      onChange={(e) =>
                        setFormProspecto({
                          ...formProspecto,
                          tipoOperacion: e.target.value,
                        })
                      }
                    />
                  </div>

                  <div className="form-group span-2-prospectos">
                    <label>Aduanas</label>

                    <AduanasSelect
                      value={formProspecto.idAduanas}
                      onChange={(idAduanas) =>
                        setFormProspecto((prev) => ({ ...prev, idAduanas }))
                      }
                    />
                  </div>

                  <div className="form-group span-2-prospectos">
                    <label>Rutas Operacion</label>

                    <input
                      autoComplete="off"
                      value={formProspecto.rutasOperacion || ""}
                      onChange={(e) =>
                        setFormProspecto({
                          ...formProspecto,
                          rutasOperacion: e.target.value,
                        })
                      }
                    />
                  </div>

                  <div className="form-group full-prospectos">
                    <label>Mercancias Productos</label>

                    <input
                      autoComplete="off"
                      value={formProspecto.mercanciasProductos || ""}
                      onChange={(e) =>
                        setFormProspecto({
                          ...formProspecto,
                          mercanciasProductos: e.target.value,
                        })
                      }
                    />
                  </div>

                  <div className="form-group span-2-prospectos">
                    <label>Volumen Estimado Mensual</label>

                    <input
                      autoComplete="off"
                      value={formProspecto.volumenEstimadoMensual || ""}
                      onChange={(e) =>
                        setFormProspecto({
                          ...formProspecto,
                          volumenEstimadoMensual: e.target.value,
                        })
                      }
                    />
                  </div>

                  <div className="form-group span-2-prospectos">
                    <label>Nivel Urgencia</label>

                    <select
                      value={formProspecto.nivelUrgencia}
                      onChange={(e) =>
                        setFormProspecto({
                          ...formProspecto,
                          nivelUrgencia: e.target.value,
                        })
                      }
                    >
                      <option value="">Seleccione nivel de urgencia</option>

                      <option key="Baja"> Baja </option>
                      <option key="Media"> Media </option>
                      <option key="Alta"> Alta </option>
                      <option key="Critica"> Critica </option>
                    </select>
                  </div>

                  {/* fuera de .form-group para no heredar el padding de los inputs */}
                  <div className="checks-nuevo-prospecto d-flex flex-wrap align-items-center gap-4">
                    <div className="form-check m-0">
                      <input
                        className="form-check-input"
                        type="checkbox"
                        id="chkLogistica"
                        checked={formProspecto.logistica}
                        onChange={(e) =>
                          setFormProspecto({
                            ...formProspecto,
                            logistica: e.target.checked,
                          })
                        }
                      />
                      <label className="form-check-label" htmlFor="chkLogistica">
                        Logística
                      </label>
                    </div>

                    <div className="form-check m-0">
                      <input
                        className="form-check-input"
                        type="checkbox"
                        id="chkImportador"
                        checked={formProspecto.importador}
                        onChange={(e) =>
                          setFormProspecto({
                            ...formProspecto,
                            importador: e.target.checked,
                          })
                        }
                      />
                      <label className="form-check-label" htmlFor="chkImportador">
                        Importador
                      </label>
                    </div>
                  </div>

                  {/* SEGUIMIENTO */}
                  <h6 className="seccion-nuevo-prospecto"><FaCalendarCheck /> Seguimiento</h6>

                  <div className="form-group span-3-prospectos">
                    <label>Ejecutivo de ventas</label>

                    <select
                      value={formProspecto.idEjecutivo}
                      onChange={(e) =>
                        setFormProspecto({
                          ...formProspecto,
                          idEjecutivo: e.target.value,
                        })
                      }
                    >
                      <option value="">Seleccione ejecutivo ventas</option>

                      {ejecutivos.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.nombre} {r.apellidoPaterno ?? ""}{" "}
                          {r.apellidoMaterno ?? ""}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group span-3-prospectos">
                    <label>Fecha Contacto</label>

                    <input
                      type="datetime-local"
                      autoComplete="off"
                      value={formProspecto.fechaContacto || ""}
                      onChange={(e) =>
                        setFormProspecto({
                          ...formProspecto,
                          fechaContacto: e.target.value,
                        })
                      }
                    />
                  </div>

                  <div className="form-group full-prospectos">
                    <label>Comentarios</label>

                    <textarea
                      rows={2}
                      autoComplete="off"
                      value={formProspecto.comentarios || ""}
                      onChange={(e) =>
                        setFormProspecto({
                          ...formProspecto,
                          comentarios: e.target.value,
                        })
                      }
                    />
                  </div>

                  {/* CONTACTOS */}
                  <div className="seccion-nuevo-prospecto d-flex justify-content-between align-items-center gap-2">
                    <h6 className="m-0">
                      <FaAddressBook /> Contactos
                      <span className="np-contador">{formContactos.length}</span>
                    </h6>

                    <button
                      type="button"
                      className={`btn btn-sm np-btn ${
                        seccionContacto ? "btn-outline-secondary" : "btn-outline-primary"
                      }`}
                      onClick={() => setSeccionContacto(!seccionContacto)}
                    >
                      {seccionContacto ? <FaChevronUp /> : <FaPlus />}
                      {seccionContacto ? "Ocultar formulario" : "Agregar contacto"}
                    </button>
                  </div>

                  {seccionContacto && (
                    <>
                      <div className="form-group span-3-prospectos">
                        <label>Contacto</label>
                        <input
                          autoComplete="off"
                          value={nuevoContacto.contacto}
                          onChange={(e) =>
                            setNuevoContacto({
                              ...nuevoContacto,
                              contacto: e.target.value,
                            })
                          }
                        />
                      </div>

                      <div className="form-group span-3-prospectos">
                        <label>Correo</label>
                        <input
                          type="email"
                          autoComplete="off"
                          value={nuevoContacto.correo}
                          onChange={(e) =>
                            setNuevoContacto({
                              ...nuevoContacto,
                              correo: e.target.value,
                            })
                          }
                        />
                      </div>

                      <div className="form-group span-2-prospectos">
                        <label>Telefono</label>

                        <input
                          autoComplete="off"
                          value={nuevoContacto.telefono}
                          onChange={(e) =>
                            setNuevoContacto({
                              ...nuevoContacto,
                              telefono: e.target.value,
                            })
                          }
                        />
                      </div>

                      <div className="form-group span-2-prospectos">
                        <label>Ext</label>

                        <input
                          autoComplete="off"
                          value={nuevoContacto.extension}
                          onChange={(e) =>
                            setNuevoContacto({
                              ...nuevoContacto,
                              extension: e.target.value,
                            })
                          }
                        />
                      </div>

                      <div className="form-group span-2-prospectos justify-content-end">
                        <button
                          type="button"
                          className="btn btn-primary np-btn w-100"
                          onClick={async () => {
                            if (!(await validarContacto())) return;

                            await agregarContacto();
                          }}
                        >
                          <FaPlus /> Agregar contacto a prospecto
                        </button>
                      </div>
                    </>
                  )}

                  {formContactos.length > 0 && (
                    <div className="form-group full-prospectos">
                      {!isMobile ? (
                        <div className="np-tabla">
                        <DataGrid
                          rows={formContactos}
                          columns={columnsContactos}
                          loading={loading}
                          pageSizeOptions={[5, 10, 25, 50]}
                          disableRowSelectionOnClick
                          initialState={{
                            pagination: {
                              paginationModel: { pageSize: 30 },
                            },
                          }}
                          autoHeight
                          sx={estiloGridProspectos}
                        />
                        </div>
                      ) : (
                        <>
                          {/* CARDS DE CONTACTOS PARA MÓVIL */}
                          <div className="row g-3">
                            {formContactos.map((contacto, index) => (
                              <div
                                className="col-12"
                                key={contacto.id ?? index}
                              >
                                <div className="card shadow-sm border-0 rounded-3 np-contacto-card">
                                  <div className="card-body">
                                    <div className="d-flex align-items-center gap-2 mb-3">
                                      <div className="cliente-avatar">
                                        <FaAddressBook size={16} />
                                      </div>

                                      <div style={{ minWidth: 0 }}>
                                        <h6 className="fw-bold mb-0 text-break">
                                          {contacto.contacto || "Sin nombre"}
                                        </h6>
                                        <small className="text-muted">
                                          Contacto registrado
                                        </small>
                                      </div>
                                    </div>

                                    <hr />

                                    <div className="mb-3">
                                      <small className="text-muted d-block">
                                        Correo electrónico
                                      </small>
                                      <span className="text-break">
                                        {contacto.correo || "Sin correo"}
                                      </span>
                                    </div>

                                    <div className="row g-2">
                                      <div className="col-8">
                                        <small className="text-muted d-block">
                                          Teléfono
                                        </small>
                                        <span>
                                          {contacto.telefono || "Sin teléfono"}
                                        </span>
                                      </div>

                                      <div className="col-4">
                                        <small className="text-muted d-block">
                                          Extensión
                                        </small>
                                        <span>
                                          {contacto.extension || "N/A"}
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  )}

                  {formContactos.length === 0 && !seccionContacto && (
                    <div className="np-vacio">
                      <FaAddressBook />
                      No hay contactos registrados.
                    </div>
                  )}
                </div>
              </div>

              <div className="modal-footer-prospectos modal-footer-nuevo-prospecto">
                <button
                  className="btn btn-outline-secondary np-btn"
                  onClick={cerrarModalNuevoProspecto}
                >
                  Cancelar
                </button>

                <button
                  className="btn btn-primary np-btn"
                  onClick={async () => {
                    if (!(await validarProspecto())) return;

                    const resultado = await guardarNuevosProspectos();

                    if (typeof resultado === "number") {
                      const contactos = formContactos.map((contacto) => ({
                        ...contacto,
                        idProspecto: resultado,
                      }));

                      const servicios = formServicios.map((servicio) => ({
                        ...servicio,
                        idProspecto: resultado,
                      }));

                      await guardarContactos(contactos);

                      if (servicios.length > 0) {
                        await guardarServicios(servicios);
                      }

                      /* alert("Prospecto creado exitosamente"); */
                      await Swal.fire({
                        icon: "success",
                        title: "Prospecto creado exitosamente",
                        confirmButtonText: "Aceptar",
                        confirmButtonColor: "#28a745",
                        allowOutsideClick: false,
                      });

                      cerrarModalNuevoProspecto();
                      await obtenerProspectos();
                    } else {
                      /* alert(resultado); */
                      await Swal.fire({
                        icon: "warning",
                        title: "Aviso",
                        html: `${resultado}`,
                        confirmButtonText: "Aceptar",
                        confirmButtonColor: "#830912",
                        allowOutsideClick: false,
                      });
                    }
                  }}
                >
                  <FaSave /> Guardar prospecto
                </button>
              </div>
            </div>
          </div>
        )}

        {/* MODAL ESTATUS */}
        {modalEstatus && (() => {
          const actual = prospectos.find((p) => p.id === formEstatus.id);
          const cerrarModalEstatus = async () => {
            await obtenerProspectos();
            setModalEstatus(false);
          };
          return (
          <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && cerrarModalEstatus()}>
            <div className="modal-box-prospectos modal-prospectos modal-estatus-prospecto">
              <div className="me-header">
                <div style={{ minWidth: 0 }}>
                  <h2 className="me-titulo">Cambiar estatus</h2>
                  {actual && (
                    <div className="me-sub">
                      <strong className="text-truncate">{actual.nombre}</strong>
                      <span className={`me-actual estatus-grupo-${grupoEstatus(actual.descripcionEstatus) || "otro"}`}>
                        <span className="estatus-punto" />
                        Actual: {actual.descripcionEstatus}
                        {actual.descripcionSubEstatus && ` · ${actual.descripcionSubEstatus}`}
                      </span>
                    </div>
                  )}
                </div>
                <button type="button" className="me-cerrar" onClick={cerrarModalEstatus} aria-label="Cerrar">
                  <FaTimes />
                </button>
              </div>

              <div className="me-cuerpo">
                {/* 1. NUEVO ESTATUS */}
                <div className="me-paso">
                  <label className="me-etiqueta" htmlFor="me-estatus">
                    <span className="me-numero">1</span> Nuevo estatus
                  </label>
                  <select
                    id="me-estatus"
                    className="form-select"
                    value={formEstatus.idEstatus}
                    onChange={(e) => {
                      const idEstatus = Number(e.target.value);

                      setFormEstatus({
                        ...formEstatus,
                        idEstatus: idEstatus,
                      });

                      setFormComentarios({
                        ...formComentarios,
                        idEstatus: idEstatus,
                      });
                    }}
                  >
                    <option value="">Seleccione estatus de prospección</option>

                    {estatus.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.descripcionSubEstatus}
                      </option>
                    ))}
                  </select>
                </div>

                {/* 2. COMENTARIO (opcional) */}
                <div className="me-paso">
                  <label className="me-etiqueta" htmlFor="me-comentario">
                    <span className="me-numero">2</span> Comentario <small>(opcional, se guarda en el estatus elegido)</small>
                  </label>
                  <div className="me-comentario">
                    <textarea
                      id="me-comentario"
                      className="form-control"
                      rows={2}
                      placeholder="Escribe un comentario del seguimiento…"
                      value={formComentarios.comentario || ""}
                      onChange={(e) =>
                        setFormComentarios((prev) => ({
                          ...prev,
                          comentario: e.target.value,
                        }))
                      }
                    />
                    <button
                      type="button"
                      className="btn btn-outline-primary"
                      disabled={!formComentarios.comentario?.trim()}
                      onClick={async () => {
                        const resultado = await registrarComentario();

                        if (resultado !== "Comentario registrado exitosamente") {
                          await Swal.fire({
                            icon: "warning",
                            title: "Aviso",
                            html: `${resultado}`,
                            confirmButtonText: "Aceptar",
                            confirmButtonColor: "#830912",
                            allowOutsideClick: false,
                          });
                        } else {
                          setFormComentarios((prev) => ({
                            ...prev,
                            comentario: "",
                          }));
                          await Swal.fire({
                            icon: "success",
                            html: `${resultado}`,
                            confirmButtonText: "Aceptar",
                            confirmButtonColor: "#28a745",
                            allowOutsideClick: false,
                          });
                        }
                      }}
                    >
                      <FaComment /> Guardar comentario
                    </button>
                  </div>
                </div>
              </div>

              <div className="me-pie">
                <button
                  type="button"
                  className="btn btn-link me-link"
                  onClick={() => abrirSeguimiento(formEstatus.id)}
                >
                  Ir al seguimiento y cotización <FaChevronRight />
                </button>

                <div className="d-flex gap-2">
                  <button type="button" className="btn btn-outline-secondary" onClick={cerrarModalEstatus}>
                    Cancelar
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={!formEstatus.idEstatus}
                    onClick={async () => {
                      const resultado = await actualizarEstatusProspectos();

                      if (
                        resultado !==
                        "Estatus del prospecto actualizado exitosamente"
                      ) {
                        await Swal.fire({
                          icon: "warning",
                          title: "Aviso",
                          html: `${resultado}`,
                          confirmButtonText: "Aceptar",
                          confirmButtonColor: "#830912",
                          allowOutsideClick: false,
                        });
                      } else {
                        await Swal.fire({
                          icon: "success",
                          html: `${resultado}`,
                          confirmButtonText: "Aceptar",
                          confirmButtonColor: "#28a745",
                          allowOutsideClick: false,
                        });

                        if (formEstatus.idEstatus >= 4) {
                          setBtnCotizar(true);
                        } else {
                          setBtnCotizar(false);
                          setModalEstatus(false);
                          await obtenerProspectos();
                        }
                      }
                    }}
                  >
                    Actualizar estatus
                  </button>
                </div>
              </div>
            </div>
          </div>
          );
        })()}
      </div>
    </div>
  );
}

export default Prospectos;
