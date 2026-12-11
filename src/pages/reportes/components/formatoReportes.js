// Formatos compartidos de los reportes de prospección (tareas, seguimientos)

// "3 d 4 h", "5 h", "< 1 h"
export const formatearTiempo = (horas) => {
  if (horas === null || horas === undefined) return "—";
  const total = Math.max(0, horas);
  if (total < 1) return "< 1 h";
  let dias = Math.floor(total / 24);
  let resto = Math.round(total - dias * 24);
  if (resto === 24) { dias += 1; resto = 0; }
  if (dias === 0) return `${resto} h`;
  return resto === 0 ? `${dias} d` : `${dias} d ${resto} h`;
};

export const formatearFecha = (fecha) =>
  fecha
    ? new Date(fecha).toLocaleString("es-MX", {
        day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
      })
    : "—";

export const textoEstatus = (estatus, subEstatus) =>
  [estatus, subEstatus].filter((t) => t && t.trim()).join(" · ") || "Sin estatus";

export const iniciales = (nombre = "") =>
  nombre.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0]).join("").toUpperCase();

// Descarga un blob como archivo
export const descargarBlob = (blob, nombre) => {
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = nombre;
  document.body.appendChild(enlace);
  enlace.click();
  document.body.removeChild(enlace);
  URL.revokeObjectURL(url);
};
