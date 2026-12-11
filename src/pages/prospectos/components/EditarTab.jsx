import { useEffect, useState } from "react";
import api from "../../../services/api";

import Select from "react-select";
import makeAnimated from "react-select/animated";

import Swal from "sweetalert2";

import UbicacionSelects from "./UbicacionSelects";
import AduanasSelect from "./AduanasSelect";
import { FaBuilding, FaClipboardList, FaSave, FaTruck } from "react-icons/fa";

// Sección con título del formulario
const Seccion = ({ icono, titulo, descripcion, children }) => (
  <section className="ps-form-seccion">
    <header className="ps-form-seccion-titulo">
      <span className="ps-form-seccion-icono">{icono}</span>
      <div>
        <h5>{titulo}</h5>
        {descripcion && <p>{descripcion}</p>}
      </div>
    </header>
    <div className="form-grid-prospectos ps-form-grid">{children}</div>
  </section>
);

function EditarTab({ prospecto: prospectoInicial, ejecutivos, tipoEmpresa, onProspectoActualizado }) {
  /* import del select para seleccion multiple */
  const animatedComponents = makeAnimated();

  /* catalogos */
  const [serviciosRegistrados, setServiciosRegistrados] = useState([]);
  const [servicios, setServicios] = useState([]);

  const [prospecto, setProspecto] = useState(prospectoInicial);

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

  const actualizarProspecto = async () => {
    try {
      const res = await api.post("/ventas/actualizarProspecto", prospecto);
      return res.data;
    } catch (error) {
      console.log(error.response?.data);
      return error.response?.data;
    }
  };

  const actualizarServicios = async () => {
    try {
      const res = await api.post(
        `/ventas/actualizarServicios?idProspecto=${prospecto?.id}`,
        serviciosRegistrados,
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
      obtenerServicios();

      obtenerServiciosRegistrados();
    }
  }, [prospecto?.id]);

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

  const cambiar = (campo) => (e) =>
    setProspecto({
      ...prospecto,
      [campo]: e.target.value,
    });

  const guardar = async () => {
    const resultado = await actualizarProspecto();

    if (resultado == "Prospecto actualizado exitosamente") {
      await actualizarServicios();
      await onProspectoActualizado();

      await Swal.fire({
        icon: "success",
        html: `${resultado}`,
        confirmButtonText: "Aceptar",
        confirmButtonColor: "#28a745",
        allowOutsideClick: false,
      });
    }
  };

  return (
    <div className="dash-panel ps-panel ps-editar">
      <div className="ps-panel-header">
        <div>
          <h4 className="ps-panel-titulo">Datos del prospecto</h4>
          <p className="ps-panel-sub">Modifica la información y guarda los cambios al final.</p>
        </div>
      </div>

      {/* ===== EMPRESA ===== */}
      <Seccion
        icono={<FaBuilding />}
        titulo="Empresa y contacto"
        descripcion="Quién es el prospecto y cómo llegó"
      >
        <div className="form-group ps-w5">
          <label>Nombre</label>
          <input autoComplete="off" value={prospecto.nombre || ""} onChange={cambiar("nombre")} />
        </div>

        <div className="form-group ps-w3">
          <label>Tipo compañía</label>
          <select
            value={prospecto.idTipoEmpresa}
            onChange={(e) =>
              setProspecto({
                ...prospecto,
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

        <div className="form-group ps-w4">
          <label>Contacto obtenido a través de</label>
          <input autoComplete="off" value={prospecto.tipoContacto || ""} onChange={cambiar("tipoContacto")} />
        </div>

        <div className="form-group ps-w3">
          <label>Asunto correo</label>
          <input autoComplete="off" value={prospecto.asuntoCorreo || ""} onChange={cambiar("asuntoCorreo")} />
        </div>

        <div className="form-group ps-w3">
          <label>Fecha contacto</label>
          <input
            type="datetime-local"
            autoComplete="off"
            readOnly
            className="ps-solo-lectura"
            title="Este dato no se puede modificar"
            value={prospecto.fechaContacto || ""}
            onChange={cambiar("fechaContacto")}
          />
        </div>

        <UbicacionSelects
          idPais={prospecto.idPais}
          idEstado={prospecto.idEstado}
          idCiudad={prospecto.idCiudad}
          onChange={(cambios) => setProspecto((prev) => ({ ...prev, ...cambios }))}
        />
      </Seccion>

      {/* ===== OPERACIÓN ===== */}
      <Seccion
        icono={<FaTruck />}
        titulo="Servicios y operación"
        descripcion="Qué necesita y cómo opera"
      >
        <div className="form-group ps-w6">
          <label>Servicios</label>
          <Select
            closeMenuOnSelect={false}
            components={animatedComponents}
            isMulti
            classNamePrefix="rs"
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
            onChange={(opciones) => {
              const seleccionados = opciones.map((x) => ({
                idProspecto: Number(prospecto.id),
                idServicio: Number(x.value),
              }));

              setServiciosRegistrados(seleccionados);
            }}
          />
        </div>

        <div className="form-group ps-w3">
          <label>Tipo operación</label>
          <input autoComplete="off" value={prospecto.tipoOperacion || ""} onChange={cambiar("tipoOperacion")} />
        </div>

        <div className="form-group ps-w3">
          <label>Aduanas</label>
          <AduanasSelect
            value={prospecto.idAduanas}
            onChange={(idAduanas) => setProspecto((prev) => ({ ...prev, idAduanas }))}
          />
        </div>

        <div className="form-group ps-w4">
          <label>Rutas operación</label>
          <input autoComplete="off" value={prospecto.rutasOperacion || ""} onChange={cambiar("rutasOperacion")} />
        </div>

        <div className="form-group ps-w3">
          <label>Volumen estimado mensual</label>
          <input
            autoComplete="off"
            value={prospecto.volumenEstimadoMensual || ""}
            onChange={cambiar("volumenEstimadoMensual")}
          />
        </div>

        <div className="form-group ps-w5">
          <label>Mercancías / productos</label>
          <input
            autoComplete="off"
            value={prospecto.mercanciasProductos || ""}
            onChange={cambiar("mercanciasProductos")}
          />
        </div>

        {/* fuera de .form-group para no heredar el padding de los inputs */}
        <div className="ps-switches" style={{ gridColumn: "1 / -1" }}>
          <label className="ps-switch" htmlFor="chkLogisticaEditar">
            <input
              className="form-check-input"
              type="checkbox"
              id="chkLogisticaEditar"
              checked={!!prospecto.logistica}
              onChange={(e) =>
                setProspecto({
                  ...prospecto,
                  logistica: e.target.checked,
                })
              }
            />
            <span>Logística</span>
          </label>

          <label className="ps-switch" htmlFor="chkImportadorEditar">
            <input
              className="form-check-input"
              type="checkbox"
              id="chkImportadorEditar"
              checked={!!prospecto.importador}
              onChange={(e) =>
                setProspecto({
                  ...prospecto,
                  importador: e.target.checked,
                })
              }
            />
            <span>Importador</span>
          </label>
        </div>
      </Seccion>

      {/* ===== SEGUIMIENTO ===== */}
      <Seccion
        icono={<FaClipboardList />}
        titulo="Seguimiento"
        descripcion="Responsable, prioridad y notas"
      >
        <div className="form-group ps-w4">
          <label>Ejecutivo de ventas</label>
          <select value={prospecto.idEjecutivo} onChange={cambiar("idEjecutivo")}>
            <option value="">Seleccione ejecutivo ventas</option>
            {ejecutivos.map((r) => (
              <option key={r.id} value={r.id}>
                {r.nombre} {r.apellidoPaterno ?? ""} {r.apellidoMaterno ?? ""}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group ps-w2">
          <label>Nivel urgencia</label>
          <select value={prospecto.nivelUrgencia} onChange={cambiar("nivelUrgencia")}>
            <option value="">Seleccione nivel de urgencia</option>
            <option key="Baja"> Baja </option>
            <option key="Media"> Media </option>
            <option key="Alta"> Alta </option>
            <option key="Critica"> Critica </option>
          </select>
        </div>

        <div className="form-group ps-w6">
          <label>Comentarios</label>
          <textarea
            rows={2}
            autoComplete="off"
            value={prospecto.comentarios || ""}
            onChange={cambiar("comentarios")}
          />
        </div>
      </Seccion>

      {/* ===== GUARDAR ===== */}
      <div className="ps-guardar">
        <span className="ps-guardar-texto">Revisa los datos antes de guardar.</span>
        <button type="button" className="btn btn-primary d-inline-flex align-items-center gap-2" onClick={guardar}>
          <FaSave /> Guardar cambios
        </button>
      </div>
    </div>
  );
}

export default EditarTab;
