import { FaComment, FaTimes } from "react-icons/fa";

// Modal de cambio de estatus de las pestañas del seguimiento (Cotizar, Intermedio).
// Solo presenta: el estado del formulario y las llamadas a la API las maneja cada pestaña.
function ModalCambioEstatus({
  titulo = "Cambiar estatus",
  nombreProspecto,
  etiquetaEstatus = "Nuevo estatus",
  placeholder = "Seleccione estatus",
  estatus = [],
  formEstatus,
  setFormEstatus,
  formComentarios,
  setFormComentarios,
  onGuardarComentario,
  onActualizar,
  onCerrar,
}) {
  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onCerrar()}>
      <div className="modal-box-prospectos modal-prospectos modal-estatus-prospecto">
        <div className="me-header">
          <div style={{ minWidth: 0 }}>
            <h2 className="me-titulo">{titulo}</h2>
            {nombreProspecto && (
              <div className="me-sub">
                <strong className="text-truncate">{nombreProspecto}</strong>
              </div>
            )}
          </div>
          <button type="button" className="me-cerrar" onClick={onCerrar} aria-label="Cerrar">
            <FaTimes />
          </button>
        </div>

        <div className="me-cuerpo">
          {/* 1. NUEVO ESTATUS */}
          <div className="me-paso">
            <label className="me-etiqueta" htmlFor="mce-estatus">
              <span className="me-numero">1</span> {etiquetaEstatus}
            </label>
            <select
              id="mce-estatus"
              className="form-select"
              value={formEstatus.idEstatus}
              onChange={(e) => {
                const idEstatus = Number(e.target.value);
                setFormEstatus({ ...formEstatus, idEstatus });
                setFormComentarios({ ...formComentarios, idEstatus });
              }}
            >
              <option value="">{placeholder}</option>
              {estatus.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.descripcionSubEstatus}
                </option>
              ))}
            </select>
          </div>

          {/* 2. COMENTARIO (opcional) */}
          <div className="me-paso">
            <label className="me-etiqueta" htmlFor="mce-comentario">
              <span className="me-numero">2</span> Comentario{" "}
              <small>(opcional, se guarda en el estatus elegido)</small>
            </label>
            <div className="me-comentario">
              <textarea
                id="mce-comentario"
                className="form-control"
                rows={2}
                placeholder="Escribe un comentario del seguimiento…"
                value={formComentarios.comentario || ""}
                onChange={(e) =>
                  setFormComentarios((prev) => ({ ...prev, comentario: e.target.value }))
                }
              />
              <button
                type="button"
                className="btn btn-outline-primary"
                disabled={!formComentarios.comentario?.trim()}
                onClick={onGuardarComentario}
              >
                <FaComment /> Guardar comentario
              </button>
            </div>
          </div>
        </div>

        <div className="me-pie justify-content-end">
          <div className="d-flex gap-2">
            <button type="button" className="btn btn-outline-secondary" onClick={onCerrar}>
              Cancelar
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={!formEstatus.idEstatus}
              onClick={onActualizar}
            >
              Actualizar estatus
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ModalCambioEstatus;
