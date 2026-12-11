// Utilidades compartidas del filtro de año / meses de los reportes de prospección

export const MESES = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
];

const HOY = new Date();
export const ANIO_ACTUAL = HOY.getFullYear();
export const MES_ACTUAL = HOY.getMonth() + 1;
export const ANIOS = [ANIO_ACTUAL, ANIO_ACTUAL - 1, ANIO_ACTUAL - 2];

export const opcionMes = (mes) => ({ value: mes, label: MESES[mes - 1] });

// Último mes disponible del año (el actual si es este año)
export const ultimoMesDe = (anio) => (anio === ANIO_ACTUAL ? MES_ACTUAL : 12);

// Opciones del select de meses para un año
export const opcionesMesDe = (anio) =>
  Array.from({ length: ultimoMesDe(anio) }, (_, i) => opcionMes(i + 1));

// Por default: el último mes del año y el anterior (en enero solo enero)
export const mesesPorDefecto = (anio = ANIO_ACTUAL) => {
  const ultimo = ultimoMesDe(anio);
  return ultimo > 1 ? [opcionMes(ultimo - 1), opcionMes(ultimo)] : [opcionMes(ultimo)];
};

// Al cambiar de año se conservan los meses elegidos que existan; si no queda ninguno, los de por default
export const mesesAlCambiarAnio = (seleccion, anio) => {
  const validos = seleccion.filter((o) => o.value <= ultimoMesDe(anio));
  return validos.length > 0 ? validos : mesesPorDefecto(anio);
};
