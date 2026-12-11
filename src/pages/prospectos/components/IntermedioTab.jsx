import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../../services/api";

import Select from "react-select";
import makeAnimated from "react-select/animated";
import {
  FaAddressBook,
  FaUserTie,
  FaUserPlus,
  FaLink,
  FaExchangeAlt,
  FaSyncAlt,
  FaTimes,
  FaSave,
  FaCheckCircle,
  FaBuilding,
  FaUserClock,
} from "react-icons/fa";

import { DataGrid } from "@mui/x-data-grid";
import { Button } from "@mui/material";

import Swal from "sweetalert2";
import ModalCambioEstatus from "./ModalCambioEstatus";
import { estiloGridSeguimiento } from "./estiloGridSeguimiento";

function IntermedioTab({
  prospecto: prospectoInicial,
  onProspectoActualizado,
}) {
  const navigate = useNavigate();

  /* catalogos */
  const [prospecto, setProspecto] = useState(prospectoInicial);
  const [formEstatus, setFormEstatus] = useState({
    id: "",
    idEstatus: "",
  });
  const [formComentarios, setFormComentarios] = useState({
    idProspecto: "",
    idEstatus: "",
    comentario: "",
  });
  const [estatus, setEstatus] = useState([]);
  const [formContactos, setFormContactos] = useState([]);
  const [formClientes, setFormClientes] = useState([]);
  const [formContactosNuevos, setFormContactosNuevos] = useState([]);
  const [nuevoContacto, setNuevoContacto] = useState({
    contacto: "",
    correo: "",
    telefono: "",
    extension: "",
  });
  const [ejecutivos, setEjecutivos] = useState([]);
  const [formEjecutivoAltas, setFormEjecutivoAltas] = useState({
    id: "",
    idEjecutivoAltas: "",
    idEstatus: "",
  });
  const [clientes, setClientes] = useState([]);
  const [clientesRegistrados, setClientesRegistrados] = useState([]);
  const [clienteALigar, setClienteALigar] = useState(null);
  const [cargandoClientes, setCargandoClientes] = useState(false);
  const [ligando, setLigando] = useState(false);

  /* modales */
  const [modalEstatus, setModalEstatus] = useState(false);
  const [modalEjecutivos, setModalEjecutivos] = useState(false);
  const [modalLigarCliente, setModalLigarCliente] = useState(false);

  /* variables */
  const [loading, setLoading] = useState(true);
  const [seccionContacto, setSeccionContacto] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  const obtenerEstatus = async () => {
    try {
      const res = await api.post(`/ventas/obtenerEstatus?idEstatus=${10}`);

      setEstatus(res.data);
    } catch (error) {
      console.error("Error:", error.response?.data);
      console.error("Error cargando estatus", error);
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

  const actualizarEstatusProspectos = async () => {
    try {
      const res = await api.post(
        "/ventas/actualizarEstatusProspectos",
        formEstatus,
      );

      await onProspectoActualizado();

      return res.data;
    } catch (error) {
      console.log(error.response?.data);
      return error.response?.data;
    }
  };

  const obtenerContactos = async () => {
    try {
      const res = await api.post(
        `/ventas/obtenerContactos?idProspecto=${prospecto.id}`,
      );
      setFormContactos(res.data);
    } catch (error) {
      console.error("Error:", error.response?.data);
      console.error("Error cargando estatus", error);
    }
  };

  const validarContacto = async () => {
    const camposVacios = [];

    if (!nuevoContacto.contacto) camposVacios.push("Contacto");

    if (!nuevoContacto.correo?.trim() && !nuevoContacto.telefono?.trim()) {
      camposVacios.push("Correo o Teléfono");
    }

    if (camposVacios.length > 0) {
      /* alert(
        "Campos obligatorios para registro de contacto:\n\n" +
          camposVacios.join("\n"),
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

  const agregarContacto = () => {
    const contacto = {
      id: Date.now(),
      ...nuevoContacto,
    };

    setFormContactosNuevos((prev) => [...prev, contacto]);

    return contacto;
  };

  const guardarContactos = async (contactos) => {
    try {
      console.log(contactos);

      const res = await api.post("/ventas/crearContacto", contactos);
      return res.data;
    } catch (error) {
      console.log(error.response?.data);
      return error.response?.data;
    }
  };

  const obtenerEjecutivos = async () => {
    try {
      const res = await api.get("/catalogos/ejecutivosVentas");
      setEjecutivos(res.data);
    } catch (error) {
      console.error("Error cargando ejecutivos ventas", error);
    }
  };

  const actualizarEjecutivo = async () => {
    try {
      const res = await api.post(
        "/ventas/actualizarEjecutivo",
        formEjecutivoAltas,
      );

      await onProspectoActualizado();

      return res.data;
    } catch (error) {
      console.log(error.response?.data);
      return error.response?.data;
    }
  };

  const ObtenerClientesPorProspecto = async () => {
    try {
      const res = await api.get(
        `/altas/clientes/ObtenerClientesPorProspecto?idProspecto=${prospecto.id}`,
      );
      setClientes(res.data);
    } catch (error) {
      console.error("Error cargando clientes", error);
    }
  };

  const obtenerClientesRegistrados = async () => {
    setCargandoClientes(true);
    try {
      const res = await api.get("/altas/clientes");
      setClientesRegistrados(res.data ?? []);
    } catch (error) {
      console.error("Error cargando clientes registrados", error);
    } finally {
      setCargandoClientes(false);
    }
  };

  const ligarClienteProspecto = async () => {
    try {
      const res = await api.post(
        `/ventas/registrarClienteProspecto?idProspecto=${prospecto.id}&idCliente=${clienteALigar.value}`,
      );
      return res.data;
    } catch (error) {
      console.log(error.response?.data);
      return error.response?.data;
    }
  };

  const abrirModalLigarCliente = async () => {
    setClienteALigar(null);
    setModalLigarCliente(true);
    await obtenerClientesRegistrados();
  };

  /* pasa el prospecto a estatus 12 (igual que al registrar cliente nuevo) */
  const actualizarEstatusProspectoAltas = async () => {
    try {
      const res = await api.post("/ventas/actualizarEstatusProspectos", {
        id: prospecto.id,
        idEstatus: 12,
      });
      return res.data;
    } catch (error) {
      console.log(error.response?.data);
      return error.response?.data;
    }
  };

  /* copia los contactos de prospección al cliente ligado */
  const enviarContactosACliente = async (clienteId) => {
    let enviados = 0;

    for (const contacto of formContactos) {
      try {
        await api.post(`/altas/clientes/${clienteId}/contactos`, {
          nombreContacto: contacto.contacto ?? "",
          correoContacto: contacto.correo ?? "",
          telefonoContacto: contacto.telefono ?? "",
          ext: contacto.extension ?? "",
          area: "",
          puesto: "",
          numeroOficina: "",
        });
        enviados++;
      } catch (error) {
        console.error("Error enviando contacto al cliente", error);
      }
    }

    return enviados;
  };

  const historialContactosProspecto = async (clienteId, texto) => {
    try {
      const res = await api.post(
        `/altas/clientes/historialContactosProspecto?clienteId=${clienteId}&texto=${encodeURIComponent(texto)}`,
      );
      return res.data;
    } catch (error) {
      console.log(error.response?.data);
      return error.response?.data;
    }
  };

  const registrarEstatusHistorial = async (idEstatus = 11) => {
    try {
      const estatusHistorialObj = {
        idProspecto: prospecto.id,
        idEstatus,
      };

      const res = await api.post(
        "/ventas/registrarEstatusHistorial",
        estatusHistorialObj,
      );

      return res.data;
    } catch (error) {
      console.log(error.response?.data);
      return error.response?.data;
    }
  };

  const ejecutivoAltas = ejecutivos.find(
    (e) => Number(e.id) === Number(prospecto.idEjecutivoAltas),
  );

  const tieneEjecutivoAltas =
    prospecto.idEjecutivoAltas != null && prospecto.idEjecutivoAltas !== "";

  const nombreEjecutivoAltas = ejecutivoAltas
    ? [
        ejecutivoAltas.nombre,
        ejecutivoAltas.apellidoPaterno,
        ejecutivoAltas.apellidoMaterno,
      ]
        .filter(Boolean)
        .join(" ")
    : "";

  const inicialesEjecutivo = nombreEjecutivoAltas
    .split(" ")
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

  // clientes que aún no están ligados a este prospecto
  const idsClientesLigados = new Set(clientes.map((c) => Number(c.id)));
  const opcionesClientes = clientesRegistrados
    .filter((c) => !idsClientesLigados.has(Number(c.id)))
    .map((c) => ({
      value: c.id,
      label: `${c.razonSocial ?? "Sin razón social"} — ${c.rfc ?? "Sin RFC"}`,
    }));

  const columnsContactos = [
    { field: "contacto", headerName: "Contacto", flex: 1, minWidth: 120 },
    { field: "correo", headerName: "Correo", flex: 1, minWidth: 120 },
    { field: "telefono", headerName: "Telefono", flex: 1, minWidth: 120 },
    { field: "extension", headerName: "Extension", flex: 1, minWidth: 120 },
  ];

  const columnsClientes = [
    { field: "id", headerName: "ID", width: 90 },

    { field: "rfc", headerName: "RFC", flex: 1, minWidth: 180 },

    {
      field: "razonSocial",
      headerName: "Razón Social",
      flex: 2,
      minWidth: 350,
    },
    {
      field: "motivoServicioNegado",
      headerName: "Motivo",
      flex: 2,
      minWidth: 250,

      renderCell: (params) => {
        if (!params.row.servicioNegado) {
          return "-";
        }

        return (
          <div
            style={{
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
            title={params.value}
          >
            {params.value}
          </div>
        );
      },
    },
    {
      field: "estatus",
      headerName: "Estatus",
      width: 140,
      renderCell: (params) => {
        if (params.row.servicioNegado) {
          return (
            <div title={params.row.motivoServicioNegado}>
              <span className="badge bg-danger">Servicio negado</span>
            </div>
          );
        }

        if (params.row.estadoClienteId === 3) {
          return <span className="badge bg-success">Activo</span>;
        }

        return <span className="badge bg-warning text-dark">Borrador</span>;
      },
    },
    {
      field: "acciones",
      headerName: "Acciones",
      width: 140,
      sortable: false,
      filterable: false,
      renderCell: (params) => (
        <Button
          variant="outlined"
          size="small"
          onClick={() => navigate(`/clientes/${params.row.id}`)}
        >
          Ver
        </Button>
      ),
    },
  ];

  useEffect(() => {
    if (prospectoInicial?.id) {
      setProspecto(prospectoInicial);
    }
  }, [prospectoInicial]);

  useEffect(() => {
    if (prospecto?.id) {
      obtenerContactos();
      setLoading(false);
      obtenerEjecutivos();
      ObtenerClientesPorProspecto();
    }
  }, [prospecto?.id]);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 991);
    };

    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  if (!prospectoInicial?.id) {
    return (
      <div className="container-fluid py-4">
        <div className="text-center">
          <div className="spinner-border text-primary"></div>
          <p className="mt-3">Cargando prospecto...</p>
        </div>
      </div>
    );
  }

  const avisar = (resultado) =>
    Swal.fire({
      icon: "warning",
      title: "Aviso",
      html: `${resultado}`,
      confirmButtonText: "Aceptar",
      confirmButtonColor: "#830912",
      allowOutsideClick: false,
    });

  const exito = (html) =>
    Swal.fire({
      icon: "success",
      html,
      confirmButtonText: "Aceptar",
      confirmButtonColor: "#28a745",
      allowOutsideClick: false,
    });

  const abrirModalEstatus = async () => {
    await obtenerEstatus();

    setFormEstatus({
      ...formEstatus,
      idEstatus: prospecto.idEstatus,
      id: prospecto.id,
    });

    setFormComentarios({
      ...formComentarios,
      idProspecto: prospecto.id,
      idEstatus: prospecto.idEstatus,
    });

    setModalEstatus(true);
  };

  const guardarContacto = async () => {
    if (!(await validarContacto())) return;

    const nuevo = agregarContacto();

    const contactos = [...formContactosNuevos, nuevo].map((contacto) => ({
      ...contacto,
      idProspecto: prospecto.id,
    }));

    const resultado = await guardarContactos(contactos);

    if (resultado == "Todos los contactos fueron registrados exitosamente") {
      await exito(`${resultado}`);
      await obtenerContactos();

      setFormContactosNuevos([]); // limpia la lista
      setNuevoContacto({
        // limpia los inputs
        contacto: "",
        correo: "",
        telefono: "",
        extension: "",
      });
    } else {
      await avisar(resultado);
    }
  };

  const guardarComentario = async () => {
    const resultado = await registrarComentario();

    if (resultado !== "Comentario registrado exitosamente") {
      await avisar(resultado);
    } else {
      setFormComentarios((prev) => ({
        ...prev,
        comentario: "",
      }));
      await exito(`${resultado}`);
    }
  };

  const guardarEstatus = async () => {
    const resultado = await actualizarEstatusProspectos();

    if (resultado !== "Estatus del prospecto actualizado exitosamente") {
      await avisar(resultado);
    } else {
      await exito(`${resultado}`);
      setModalEstatus(false);
    }
  };

  const abrirModalEjecutivo = () => {
    setFormEjecutivoAltas({
      ...formEjecutivoAltas,
      id: prospecto.id,
      idEjecutivoAltas: prospecto.idEjecutivoAltas ?? "",
      idEstatus: 11,
    });

    setModalEjecutivos(true);
  };

  const guardarEjecutivo = async () => {
    const resultado = await actualizarEjecutivo();

    if (resultado !== "Ejecutivo y estatus del prospecto actualizados exitosamente") {
      await avisar(resultado);
    } else {
      await registrarEstatusHistorial();

      await exito(`Ejecutivo asignado al prospecto correctamente`);
      setModalEjecutivos(false);
    }
  };

  const ligarCliente = async () => {
    setLigando(true);
    const resultado = await ligarClienteProspecto();
    let enviados = 0;

    if (resultado === "Cliente registrado exitosamente") {
      const clienteId = clienteALigar.value;

      /* mismas funciones que al registrar cliente nuevo */
      enviados = await enviarContactosACliente(clienteId);
      const texto = `Se guardaron ${enviados} contacto's, desde prospección`;

      await actualizarEstatusProspectoAltas();
      await registrarEstatusHistorial(12);
      await historialContactosProspecto(clienteId, texto);
    }

    setLigando(false);

    if (resultado !== "Cliente registrado exitosamente") {
      await avisar(resultado ?? "No se pudo ligar el cliente");
    } else {
      await ObtenerClientesPorProspecto();
      setModalLigarCliente(false);
      await exito(
        `Cliente ligado al prospecto correctamente.<br>Se enviaron ${enviados} de ${formContactos.length} contacto(s) de prospección al cliente.`,
      );
      await onProspectoActualizado();
    }
  };

  // Guía del proceso: qué está hecho y qué sigue
  const pasosGuia = [
    {
      titulo: "Contactos",
      detalle: formContactos.length
        ? `${formContactos.length} ${formContactos.length === 1 ? "registrado" : "registrados"}`
        : "Agrega al menos uno",
      hecho: formContactos.length > 0,
    },
    {
      titulo: "Ejecutivo de altas",
      detalle: tieneEjecutivoAltas ? nombreEjecutivoAltas || "Asignado" : "Por asignar",
      hecho: tieneEjecutivoAltas,
    },
    {
      titulo: "Cliente",
      detalle: clientes.length
        ? `${clientes.length} ${clientes.length === 1 ? "ligado" : "ligados"}`
        : "Ligar o registrar",
      hecho: clientes.length > 0,
    },
  ];
  const siguiente = pasosGuia.findIndex((p) => !p.hecho);

  return (
    <div className="dash-panel ps-panel">
      {/* ===== ENCABEZADO DE LA PESTAÑA ===== */}
      <div className="ps-panel-header">
        <div className="d-flex align-items-center gap-3" style={{ minWidth: 0 }}>
          <span className="ps-panel-icono ps-panel-icono-ambar">
            <FaUserClock />
          </span>
          <div style={{ minWidth: 0 }}>
            <h4 className="ps-panel-titulo">Intermedio</h4>
            <p className="ps-panel-sub">Contactos, ejecutivo de altas y cliente</p>
          </div>
        </div>

        <div className="ps-panel-acciones">
          <button
            type="button"
            className="btn btn-primary btn-sm d-inline-flex align-items-center gap-2"
            onClick={abrirModalEstatus}
          >
            <FaSyncAlt /> Actualizar estatus
          </button>
        </div>
      </div>

      {/* ===== GUÍA DEL PROCESO ===== */}
      <ol className="ps-guia">
        {pasosGuia.map((p, i) => (
          <li
            key={p.titulo}
            className={`ps-guia-paso ${p.hecho ? "hecho" : ""} ${i === siguiente ? "siguiente" : ""}`}
          >
            <span className="ps-guia-numero">{p.hecho ? <FaCheckCircle /> : i + 1}</span>
            <span className="ps-guia-texto">
              <strong>{p.titulo}</strong>
              <small className="text-truncate">{p.detalle}</small>
            </span>
          </li>
        ))}
      </ol>

      {/* ===== 1. CONTACTOS ===== */}
      <section className="ps-bloque">
        <div className="ps-bloque-header">
          <h6 className="ps-bloque-titulo">
            <span className="ps-bloque-numero">1</span>
            <FaAddressBook /> Contactos del prospecto
            <span className="ps-bloque-cuenta">{formContactos.length}</span>
          </h6>
          <button
            type="button"
            className={`btn btn-sm d-inline-flex align-items-center gap-2 ${
              seccionContacto ? "btn-outline-secondary" : "btn-outline-primary"
            }`}
            onClick={() => setSeccionContacto(!seccionContacto)}
          >
            {seccionContacto ? (
              <>
                <FaTimes /> Cerrar formulario
              </>
            ) : (
              <>
                <FaUserPlus /> Agregar contacto
              </>
            )}
          </button>
        </div>

        {seccionContacto && (
          <div className="ps-form-inline">
            <div className="form-grid-prospectos ps-form-grid">
              <div className="form-group span-2-prospectos">
                <label>Contacto</label>
                <input
                  autoComplete="off"
                  value={nuevoContacto.contacto}
                  onChange={(e) => setNuevoContacto({ ...nuevoContacto, contacto: e.target.value })}
                />
              </div>
              <div className="form-group span-2-prospectos">
                <label>Correo</label>
                <input
                  type="email"
                  autoComplete="off"
                  value={nuevoContacto.correo}
                  onChange={(e) => setNuevoContacto({ ...nuevoContacto, correo: e.target.value })}
                />
              </div>
              <div className="form-group span-2-prospectos">
                <label>Teléfono</label>
                <input
                  autoComplete="off"
                  value={nuevoContacto.telefono}
                  onChange={(e) => setNuevoContacto({ ...nuevoContacto, telefono: e.target.value })}
                />
              </div>
              <div className="form-group span-1-prospectos">
                <label>Ext</label>
                <input
                  autoComplete="off"
                  value={nuevoContacto.extension}
                  onChange={(e) => setNuevoContacto({ ...nuevoContacto, extension: e.target.value })}
                />
              </div>
            </div>
            <div className="ps-form-inline-pie">
              <small className="text-body-secondary">Obligatorio: nombre y correo o teléfono.</small>
              <div className="d-flex gap-2">
                <button
                  type="button"
                  className="btn btn-outline-secondary btn-sm d-inline-flex align-items-center gap-2"
                  onClick={() => setSeccionContacto(false)}
                >
                  <FaTimes /> Cancelar
                </button>
                <button
                  type="button"
                  className="btn btn-success btn-sm d-inline-flex align-items-center gap-2"
                  onClick={guardarContacto}
                >
                  <FaSave /> Guardar contacto
                </button>
              </div>
            </div>
          </div>
        )}

        {!isMobile ? (
          <DataGrid
            rows={formContactos}
            columns={columnsContactos}
            loading={loading}
            autoHeight
            pageSizeOptions={[5, 10, 25, 50]}
            disableRowSelectionOnClick
            initialState={{
              pagination: {
                paginationModel: { pageSize: 30 },
              },
            }}
            localeText={{ noRowsLabel: "No hay contactos registrados" }}
            sx={estiloGridSeguimiento}
          />
        ) : formContactos.length === 0 ? (
          <div className="ps-vacio">No hay contactos registrados.</div>
        ) : (
          <div className="ps-tarjetas">
            {formContactos.map((contacto, index) => (
              <div className="ps-tarjeta" key={contacto.id ?? index}>
                <strong className="d-block text-break">{contacto.contacto || "Sin nombre"}</strong>
                <div className="ps-tarjeta-fila text-break">{contacto.correo || "Sin correo"}</div>
                <div className="ps-tarjeta-fila">
                  {contacto.telefono || "Sin teléfono"}
                  {contacto.extension && <> · Ext. {contacto.extension}</>}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ===== 2. EJECUTIVO DE ALTAS ===== */}
      <section className="ps-bloque">
        <div className="ps-bloque-header">
          <h6 className="ps-bloque-titulo">
            <span className="ps-bloque-numero">2</span>
            <FaUserTie /> Ejecutivo de altas
          </h6>
        </div>

        <div className={`ps-ejecutivo ${tieneEjecutivoAltas ? "asignado" : ""}`}>
          <span className="ps-ejecutivo-avatar">
            {tieneEjecutivoAltas && inicialesEjecutivo ? inicialesEjecutivo : <FaUserTie />}
          </span>
          <div className="flex-grow-1" style={{ minWidth: 0 }}>
            {tieneEjecutivoAltas ? (
              <>
                <strong className="d-block text-break">{nombreEjecutivoAltas || "Cargando..."}</strong>
                <small className="text-body-secondary">Responsable de dar de alta al cliente</small>
              </>
            ) : (
              <>
                <strong className="d-block">Sin ejecutivo asignado</strong>
                <small className="text-body-secondary">Asígnalo para poder ligar o registrar el cliente</small>
              </>
            )}
          </div>
          <button
            type="button"
            className={`btn btn-sm d-inline-flex align-items-center gap-2 ${
              tieneEjecutivoAltas ? "btn-outline-secondary" : "btn-primary"
            }`}
            onClick={abrirModalEjecutivo}
          >
            {tieneEjecutivoAltas ? (
              <>
                <FaExchangeAlt /> Cambiar ejecutivo
              </>
            ) : (
              <>
                <FaUserTie /> Asignar ejecutivo altas
              </>
            )}
          </button>
        </div>
      </section>

      {/* ===== 3. CLIENTE ===== */}
      <section className="ps-bloque">
        <div className="ps-bloque-header">
          <h6 className="ps-bloque-titulo">
            <span className="ps-bloque-numero">3</span>
            <FaBuilding /> Clientes del prospecto
            <span className="ps-bloque-cuenta">{clientes.length}</span>
          </h6>

          {tieneEjecutivoAltas && (
            <div className="d-flex flex-wrap gap-2">
              <button
                type="button"
                className="btn btn-outline-primary btn-sm d-inline-flex align-items-center gap-2"
                onClick={abrirModalLigarCliente}
              >
                <FaLink /> Ligar cliente existente
              </button>
              <button
                type="button"
                className="btn btn-success btn-sm d-inline-flex align-items-center gap-2"
                onClick={() => navigate(`/clientes/nuevo/${prospecto.id}`)}
              >
                <FaUserPlus /> Registrar nuevo cliente
              </button>
            </div>
          )}
        </div>

        {!tieneEjecutivoAltas && clientes.length === 0 ? (
          <div className="ps-vacio">
            Primero asigna un ejecutivo de altas (paso 2) para ligar o registrar el cliente.
          </div>
        ) : !isMobile ? (
          <div style={{ width: "100%", maxWidth: "100%", overflowX: "auto" }}>
            <DataGrid
              rows={clientes}
              columns={columnsClientes}
              autoHeight
              pageSizeOptions={[5, 10, 25, 50]}
              disableRowSelectionOnClick
              initialState={{
                pagination: {
                  paginationModel: { pageSize: 30 },
                },
              }}
              checkboxSelection
              localeText={{ noRowsLabel: "No hay clientes ligados" }}
              sx={estiloGridSeguimiento}
            />
          </div>
        ) : clientes.length === 0 ? (
          <div className="ps-vacio">No hay clientes registrados.</div>
        ) : (
          <div className="ps-tarjetas">
            {clientes.map((cliente) => (
              <div className="ps-tarjeta" key={cliente.id}>
                <div className="d-flex justify-content-between align-items-start gap-2">
                  <div style={{ minWidth: 0 }}>
                    <strong className="d-block text-break">{cliente.razonSocial}</strong>
                    <small className="text-body-secondary">
                      ID: {cliente.id} · RFC: {cliente.rfc || "Sin RFC"}
                    </small>
                  </div>
                  {cliente.servicioNegado ? (
                    <span className="badge bg-danger">Servicio negado</span>
                  ) : cliente.estadoClienteId === 3 ? (
                    <span className="badge bg-success">Activo</span>
                  ) : (
                    <span className="badge bg-warning text-dark">Borrador</span>
                  )}
                </div>

                {cliente.servicioNegado && (
                  <div className="alert alert-danger py-2 small mt-2 mb-0">
                    <strong>Motivo:</strong> {cliente.motivoServicioNegado || "Sin motivo registrado"}
                  </div>
                )}

                <button
                  type="button"
                  className="btn btn-outline-primary btn-sm w-100 mt-2"
                  onClick={() => navigate(`/clientes/${cliente.id}`)}
                >
                  Ver cliente
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* MODAL ESTATUS */}
      {modalEstatus && (
        <ModalCambioEstatus
          titulo="Actualizar estatus intermedio"
          nombreProspecto={prospecto.nombre}
          etiquetaEstatus="Estatus intermedio"
          placeholder="Seleccione estatus de prospecto"
          estatus={estatus}
          formEstatus={formEstatus}
          setFormEstatus={setFormEstatus}
          formComentarios={formComentarios}
          setFormComentarios={setFormComentarios}
          onGuardarComentario={guardarComentario}
          onActualizar={guardarEstatus}
          onCerrar={() => setModalEstatus(false)}
        />
      )}

      {/* MODAL EJECUTIVOS */}
      {modalEjecutivos && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setModalEjecutivos(false)}>
          <div className="modal-box-prospectos modal-prospectos modal-estatus-prospecto">
            <div className="me-header">
              <div style={{ minWidth: 0 }}>
                <h2 className="me-titulo">Asignar ejecutivo de altas</h2>
                <div className="me-sub">
                  <strong className="text-truncate">{prospecto.nombre}</strong>
                </div>
              </div>
              <button type="button" className="me-cerrar" onClick={() => setModalEjecutivos(false)} aria-label="Cerrar">
                <FaTimes />
              </button>
            </div>

            <div className="me-cuerpo">
              <div className="me-paso">
                <label className="me-etiqueta" htmlFor="me-ejecutivo-altas">
                  Ejecutivo de altas
                </label>
                <select
                  id="me-ejecutivo-altas"
                  className="form-select"
                  value={formEjecutivoAltas.idEjecutivoAltas}
                  onChange={(e) =>
                    setFormEjecutivoAltas({
                      ...formEjecutivoAltas,
                      idEjecutivoAltas: parseInt(e.target.value),
                    })
                  }
                >
                  <option value="">Seleccione ejecutivo altas</option>
                  {ejecutivos.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.nombre} {r.apellidoPaterno ?? ""} {r.apellidoMaterno ?? ""}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="me-pie justify-content-end">
              <div className="d-flex gap-2">
                <button type="button" className="btn btn-outline-secondary" onClick={() => setModalEjecutivos(false)}>
                  Cancelar
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={!formEjecutivoAltas.idEjecutivoAltas}
                  onClick={guardarEjecutivo}
                >
                  Asignar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL LIGAR CLIENTE EXISTENTE */}
      {modalLigarCliente && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && !ligando && setModalLigarCliente(false)}>
          <div className="modal-box-prospectos modal-prospectos modal-estatus-prospecto">
            <div className="me-header">
              <div style={{ minWidth: 0 }}>
                <h2 className="me-titulo">Ligar cliente existente</h2>
                <div className="me-sub">
                  <strong className="text-truncate">{prospecto.nombre}</strong>
                </div>
              </div>
              <button
                type="button"
                className="me-cerrar"
                onClick={() => setModalLigarCliente(false)}
                disabled={ligando}
                aria-label="Cerrar"
              >
                <FaTimes />
              </button>
            </div>

            <div className="me-cuerpo">
              <div className="me-paso">
                <label className="me-etiqueta">Clientes registrados</label>
                <Select
                  components={makeAnimated()}
                  classNamePrefix="rs"
                  options={opcionesClientes}
                  value={clienteALigar}
                  onChange={setClienteALigar}
                  isLoading={cargandoClientes}
                  isClearable
                  placeholder="Buscar por razón social o RFC..."
                  noOptionsMessage={() =>
                    cargandoClientes ? "Cargando clientes..." : "No hay clientes disponibles para ligar"
                  }
                  menuPortalTarget={document.body}
                  styles={{
                    menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                  }}
                />
                <small className="text-body-secondary">
                  Solo se muestran clientes que aún no están ligados a este prospecto. Los{" "}
                  {formContactos.length} contacto(s) de prospección se copiarán al cliente.
                </small>
              </div>
            </div>

            <div className="me-pie justify-content-end">
              <div className="d-flex gap-2">
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={() => setModalLigarCliente(false)}
                  disabled={ligando}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  className="btn btn-primary d-inline-flex align-items-center gap-2"
                  disabled={!clienteALigar || ligando}
                  onClick={ligarCliente}
                >
                  <FaLink /> {ligando ? "Ligando..." : "Ligar cliente"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default IntermedioTab;
