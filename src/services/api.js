import axios from "axios";

const hostname = window.location.hostname;

let apiBase = "";

// LOCALHOST DEV
if (
    hostname === "localhost"
    ||
    hostname === "127.0.0.1"
) {
    apiBase = "https://localhost:7094/api";
}
// RED LOCAL
else if (
    hostname.startsWith("192.168.")
    ||
    hostname.startsWith("10.")
) {
    apiBase = "http://192.168.1.234:9099/api";
}
// PRODUCCIÓN
else {
    apiBase = `http://${hostname}:9099/api`;
}

const api = axios.create({
    baseURL: apiBase
});

api.interceptors.request.use((config) => {

    const token = localStorage.getItem("token");

    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
});

export const obtenerDashboardRequisiciones = (page = 1, pageSize = 20) =>
    api.get(`/compras/dashboard?page=${page}&pageSize=${pageSize}`);

export const obtenerMetricasDashboard = async (params = {}) => {
    const response = await api.get(
        "/compras/dashboard/metricas",
        { params }
    );
    return response.data;
};
export const obtenerDepartamentos = () => {
    return api.get("/compras/catalogos/departamentos");
};

export const obtenerDetalleRequisicion = (id) =>
    api.get(`/compras/${id}`);

export const obtenerPendientesCompra = () =>
    api.get("/compras/pendientes");

export const obtenerOrdenesCompra = (idRequisicion) =>
    api.get(`/compras/${idRequisicion}/ordenes-compra`);

export const obtenerRequisicion = (id) =>
    api.get(`/compras/requisicion/${id}`);

export const obtenerProductosDisponiblesOC = (id) =>
    api.get(`/compras/ordenes-compra/${id}/productos-disponibles`);

export const crearOrdenCompra = (data) =>
    api.post("/compras/ordenes-compra", data);

export const obtenerPendientesAprobacion = () =>
    api.get("/compras/pendientes-aprobacion");

export const procesarAprobacion = (data) =>
    api.post("/compras/aprobar-requisicion", data);

export const verDocumentoRequisicion = (idDocumento) =>
    api.get(`/compras/documentos/${idDocumento}/ver`,
        {
            responseType: "blob"
        }
    );

export const aprobarRequisicion = (data) =>
    api.post("/compras/aprobar-requisicion", data);  

export const obtenerDetalleOrdenCompra = (idOrdenCompra) =>
    api.get(`/compras/ordenes-compra/detalle/${idOrdenCompra}`);

export const registrarRecepcion = (dto) =>
    api.post("/compras/ordenes-compra/recepcion", dto);

export const registrarEntrega = (dto) =>
    api.post("/compras/registrar-entrega", dto);

export const obtenerRequisicionesOrdenCompra = (estado) =>
    api.get(`/compras/ordenes-compra?estado=${estado}`);

export const obtenerPendientesRecepcion = () =>
    api.get("/compras/recepciones/pendientes");

export const obtenerMisRequisiciones = () =>
    api.get("/compras/mis-requisiciones");

export const obtenerControlRequisiciones = (
    pagina = 1,
    tamanoPagina = 20,
    filtros = {}
) =>
    api.get("/compras/control-requisiciones", {
        params: {
            pagina,
            tamanoPagina,
            ...filtros
        }
    });

export const agregarDocumentoRequisicion = (idRequisicion, archivo, comentario) => {
    const formData = new FormData();

    formData.append("archivo", archivo);
    formData.append("comentario", comentario || "");

    return api.post(
        `/compras/requisicion/${idRequisicion}/documentos`,
        formData
    );
};  

export const generarExcelRequisicion = (id) =>
    api.get(`/compras/requisicion/${id}/excel`, {
        responseType: "blob"
});

// Actualizar requisición
export const editarRequisicion = async (id, datos) => {
    return await api.put(
        `/compras/requisicion/${id}/editar`,
        datos
    );
};

// Catálogo de empresas
export const obtenerEmpresas = () => {
    return api.get("/compras/catalogos/empresas");
};

// Catálogo de categorías
export const obtenerCategorias = () => {
    return api.get("/compras/catalogos/categorias");
};

// Catálogo de clasificaciones de póliza
export const obtenerPolizas = () => {
    return api.get("/compras/catalogos/polizas");
};

// PAQUETERÍA

export const obtenerPaqueteria = (estatus, fecha) =>
    api.get("/seguridad-palco/paqueteria", {
        params: { estatus, fecha }
    });

export const obtenerPaqueteriaPorId = (id) =>
    api.get(`/seguridad-palco/paqueteria/${id}`);

export const registrarMovimientoPaqueteria = (id, datos) =>
    api.post(`/seguridad-palco/paqueteria/${id}/movimientos`, datos);

// Firma de quien recibe. El API decide el movimiento según el estatus:
// Pendiente (vía recepción) -> recibe recepción; EnRecepcion -> recibe el destinatario.
// datos: { nombreRecibe, nombreEntrega, observaciones } (opcionales)
export const registrarFirmaPaqueteria = (id, archivo, datos = {}) => {
    const formData = new FormData();
    formData.append("archivo", archivo);
    Object.entries(datos).forEach(([campo, valor]) => {
        if (valor != null && String(valor).trim() !== "") formData.append(campo, String(valor).trim());
    });

    return api.post(
        `/seguridad-palco/paqueteria/${id}/firma`,
        formData
    );
};

// ==============================
// SEGURIDAD - VISITANTES
// ==============================

// Registrar visitante
export const crearVisitante = (datos) =>
    api.post("/seguridad-palco/visitantes", datos);

// Consultar bitácora por fecha
export const obtenerVisitantes = (fecha) =>
    api.get("/seguridad-palco/visitantes", {
        params: { fecha }
    });

// Consultar detalle
export const obtenerVisitantePorId = (id) =>
    api.get(`/seguridad-palco/visitantes/${id}`);

// Consultar personas dentro
export const obtenerPersonasDentro = () =>
    api.get("/seguridad-palco/visitantes/dentro");

// Registrar salida individual
export const registrarSalidaVisitante = (id, datos) =>
    api.put(`/seguridad-palco/visitantes/personas/${id}/salida`, datos);

// GUARDIAS
export const obtenerGuardias = () =>
    api.get("/seguridad-palco/guardias");

export const obtenerGuardia = (id) =>
    api.get(`/seguridad-palco/guardias/${id}`);

export const crearGuardia = (datos) =>
    api.post("/seguridad-palco/guardias", datos);

export const editarGuardia = (id, datos) =>
    api.put(`/seguridad-palco/guardias/${id}`, datos);

export const eliminarGuardia = (id) =>
    api.delete(`/seguridad-palco/guardias/${id}`);

// Consultar bitácora de entradas y salidas de empleados
export const obtenerBitacoraEmpleados = async (fecha) => {
    return await api.get("/seguridad-palco/empleados/bitacora", {
        params: { fecha }
    });
};

// Consultar sucursales
export const obtenerSucursales = async () => {
    const response = await api.get("/seguridad-palco/sucursales");
    return response.data;
};

export default api;