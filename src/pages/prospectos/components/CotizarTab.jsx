import { useEffect, useState } from "react";
import api from "../../../services/api";

import Select from "react-select";
import makeAnimated from "react-select/animated";
import {
  FaSyncAlt,
  FaFileInvoiceDollar,
  FaCalculator,
  FaTimes,
} from "react-icons/fa";

import { DataGrid } from "@mui/x-data-grid";
import { Button, TextField } from "@mui/material";

import Swal from "sweetalert2";
import ModalCambioEstatus from "./ModalCambioEstatus";
import { estiloGridSeguimiento } from "./estiloGridSeguimiento";

function CotizarTab({ prospecto: prospectoInicial, onProspectoActualizado }) {
  /* import del select para seleccion multiple */
  const animatedComponents = makeAnimated();

  /* catalogos */
  const [serviciosRegistrados, setServiciosRegistrados] = useState(null);
  const [servicios, setServicios] = useState([]);
  const [prospecto, setProspecto] = useState(prospectoInicial);
  const [prospectosCotizaciones, setProspectosCotizaciones] = useState([]);
  const [formEstatus, setFormEstatus] = useState({
    id: "",
    idEstatus: "",
  });
  const [estatus, setEstatus] = useState([]);
  const [formComentarios, setFormComentarios] = useState({
    idProspecto: "",
    idEstatus: "",
    comentario: "",
  });

  /* variables */
  const [loading, setLoading] = useState(true);
  const [cotizadorSeccion, setCotizadorSeccion] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  /* modales */
  const [modalEstatus, setModalEstatus] = useState(false);

  const obtenerCotizacionesPorProspecto = async () => {
    try {
      const id = Number(prospecto.id);
      const res = await api.post(
        `/ventas/ObtenerCotizacionesPorProspecto/?idProspecto=${id}`,
      );

      setProspectosCotizaciones(res.data);
    } catch (error) {
      console.error("Status:", error.response?.status);
      console.error("Error API:", error.response?.data);
      console.error("Errors:", error.response?.data?.errors);
    } finally {
      setLoading(false);
    }
  };

  const obtenerServiciosRegistrados = async () => {
    try {
      const id = Number(prospecto.id);
      const res = await api.post(
        `/ventas/obtenerServiciosRegistrados/?idProspecto=${id}`,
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

  const obtenerEstatus = async () => {
    try {
      const res = await api.post(`/ventas/obtenerEstatus?idEstatus=${5}`);

      setEstatus(res.data);
    } catch (error) {
      console.error("Error:", error.response?.data);
      console.error("Error cargando estatus", error);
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

  useEffect(() => {
    if (prospectoInicial?.id) {
      setProspecto(prospectoInicial);
    }
  }, [prospectoInicial]);

  useEffect(() => {
    if (prospecto?.id) {
      obtenerCotizacionesPorProspecto();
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

  const columnsContactos = [
    { field: "id", headerName: "#", flex: 1, minWidth: 50 },
    {
      field: "prospectoNombre",
      headerName: "Prospecto",
      flex: 1,
      minWidth: 120,
    },
    { field: "servicio", headerName: "Servicio", flex: 1, minWidth: 120 },
    {
      field: "estatus",
      headerName: "Estatus",
      flex: 1,
      minWidth: 120,
      renderCell: (params) =>
        params.value ? <span className="ps-tag">{params.value}</span> : <span className="text-body-secondary">—</span>,
    },
  ];

  const opcionesServicios = servicios
    .filter((servicio) =>
      (serviciosRegistrados ?? []).some(
        (registrado) => registrado.idServicio === servicio.id,
      ),
    )
    .map((servicio) => ({
      value: servicio.id,
      label: servicio.servicio,
    }));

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

  const avisoCotizador = async () => {
    await Swal.fire({
      icon: "warning",
      title: "Aviso",
      html: `La seccion de cotizador sera habilitada proximamente`,
      confirmButtonText: "Aceptar",
      confirmButtonColor: "#830912",
      allowOutsideClick: false,
    });

    /* await obtenerServicios();
    await obtenerServiciosRegistrados();

    setCotizadorSeccion(true); */
  };

  const guardarComentario = async () => {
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
  };

  const guardarEstatus = async () => {
    const resultado = await actualizarEstatusProspectos();

    if (resultado !== "Estatus del prospecto actualizado exitosamente") {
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
      setModalEstatus(false);
    }
  };

  return (
    <div className="dash-panel ps-panel">
      {/* ===== ENCABEZADO DE LA PESTAÑA ===== */}
      <div className="ps-panel-header">
        <div className="d-flex align-items-center gap-3" style={{ minWidth: 0 }}>
          <span className="ps-panel-icono">
            <FaFileInvoiceDollar />
          </span>
          <div style={{ minWidth: 0 }}>
            <h4 className="ps-panel-titulo">Cotización</h4>
            <p className="ps-panel-sub">
              <strong>{prospectosCotizaciones.length}</strong>{" "}
              {prospectosCotizaciones.length === 1 ? "cotización registrada" : "cotizaciones registradas"}
            </p>
          </div>
        </div>

        <div className="ps-panel-acciones">
          <button
            type="button"
            className="btn btn-outline-primary btn-sm d-inline-flex align-items-center gap-2"
            onClick={avisoCotizador}
          >
            <FaCalculator /> Cotizar servicio
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm d-inline-flex align-items-center gap-2"
            onClick={abrirModalEstatus}
          >
            <FaSyncAlt /> Actualizar estatus
          </button>
        </div>
      </div>

      {/* ===== HISTORIAL DE COTIZACIONES ===== */}
      <div className="ps-bloque">
        <h6 className="ps-bloque-titulo">Historial de cotizaciones</h6>

        {!isMobile ? (
          <DataGrid
            rows={prospectosCotizaciones}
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
            localeText={{ noRowsLabel: "No hay cotizaciones registradas" }}
            sx={estiloGridSeguimiento}
          />
        ) : prospectosCotizaciones.length === 0 ? (
          <div className="ps-vacio">No hay cotizaciones registradas.</div>
        ) : (
          <div className="ps-tarjetas">
            {prospectosCotizaciones.map((cotizacion) => (
              <div className="ps-tarjeta" key={cotizacion.id}>
                <div className="d-flex justify-content-between align-items-start gap-2">
                  <div style={{ minWidth: 0 }}>
                    <strong className="d-block text-break">{cotizacion.servicio || "Sin servicio"}</strong>
                    <small className="text-body-secondary">Cotización #{cotizacion.id}</small>
                  </div>
                  <span className="ps-tag">{cotizacion.estatus || "Sin estatus"}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ===== GENERAR COTIZACIÓN (deshabilitado por ahora) ===== */}
      {cotizadorSeccion && (
        <div className="ps-bloque border-top">
          <div className="row g-3 align-items-end">
            <h6 className="ps-bloque-titulo col-12 mb-0">Generar cotización</h6>

            <div className="col-md-4">
              <label className="form-label">Servicios registrados</label>
              <Select placeholder="Seleccione servicio" options={opcionesServicios} />
            </div>

            <div className="col-md-8 d-flex justify-content-end">
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm d-inline-flex align-items-center gap-2"
                onClick={() => setCotizadorSeccion(false)}
              >
                <FaTimes /> Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL ESTATUS */}
      {modalEstatus && (
        <ModalCambioEstatus
          titulo="Actualizar estatus de cotización"
          nombreProspecto={prospecto.nombre}
          etiquetaEstatus="Estatus de cotización"
          placeholder="Seleccione estatus de cotización"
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
    </div>
  );
}

export default CotizarTab;
