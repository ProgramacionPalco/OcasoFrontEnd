import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../services/api";

import { DataGrid } from "@mui/x-data-grid";
import Paginacion from "../../components/Paginacion";
import { useMediaQuery } from "@mui/material";
import {
  FaUsers,
  FaUserCheck,
  FaUserEdit,
  FaUserSlash,
  FaPlus,
  FaSearch,
  FaChevronRight,
  FaTimes,
  FaEye,
  FaCopy,
} from "react-icons/fa";

// Estatus del cliente (misma regla que el filtro)
const estatusDe = (c) => {
  if (c.servicioNegado) return { texto: "Servicio negado", clase: "estatus-negado" };
  if (c.estadoClienteId === 3) return { texto: "Activo", clase: "estatus-activo" };
  return { texto: "Borrador", clase: "estatus-borrador" };
};

// Color del avatar según la inicial: ayuda a distinguir filas de un vistazo
const TONOS_AVATAR = ["azul", "verde", "morado", "naranja", "turquesa", "rosa"];
const tonoAvatar = (texto) => {
  const c = (texto || "?").trim().toUpperCase().charCodeAt(0) || 0;
  return TONOS_AVATAR[c % TONOS_AVATAR.length];
};

function PastillaEstatus({ cliente }) {
  const e = estatusDe(cliente);
  return (
    <span
      className={`estatus-pastilla estatus-etiqueta ${e.clase}`}
      title={cliente.servicioNegado ? cliente.motivoServicioNegado : undefined}
    >
      <span className="estatus-punto" />
      {e.texto}
    </span>
  );
}

function Clientes() {

  const esMovil = useMediaQuery("(max-width:768px)");
  const [rfcCopiado, setRfcCopiado] = useState("");
  const [paginado, setPaginado] = useState({ clave: "", page: 0, pageSize: 15 });

  const [clientes, setClientes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busqueda, setBusqueda] = useState("");
  const [estatusFiltro, setEstatusFiltro] = useState("");
  const [permisos, setPermisos] = useState([]);

  const navigate = useNavigate();

  const permisoModulo = (ruta) => {
    return permisos.find(p => p.ruta?.toLowerCase() === ruta.toLowerCase());
  };

  const obtenerPermisos = async () => {
    try {

      const res = await api.get("/seguridad/mis-permisos");

      setPermisos(res.data);

    } catch (error) {

      console.error("Error cargando permisos", error);

    }
  };

  const obtenerClientes = async () => {

    try {

      const res = await api.get("/altas/clientes");

      setClientes(res.data);

    } catch (error) {

      console.error("Error cargando clientes", error);

    } finally {

      setLoading(false);

    }
  };

  useEffect(() => {

    obtenerClientes();
    obtenerPermisos();

  }, []);

  const clientesFiltrados = clientes.filter((c) => {

    const coincideBusqueda =
      c.razonSocial?.toLowerCase().includes(busqueda.toLowerCase()) ||
      c.rfc?.toLowerCase().includes(busqueda.toLowerCase());

      const coincideEstatus =

      estatusFiltro==="" ||

      (
      estatusFiltro==="activo" &&
      c.estadoClienteId===3 &&
      !c.servicioNegado
      )

      ||

      (
      estatusFiltro==="borrador" &&
      c.estadoClienteId!==3 &&
      !c.servicioNegado
      )

      ||

      (
      estatusFiltro==="negado" &&
      c.servicioNegado
      );

    return coincideBusqueda && coincideEstatus;

  });

  const conteo = {
    "": clientes.length,
    activo: clientes.filter(x => x.estadoClienteId === 3 && !x.servicioNegado).length,
    borrador: clientes.filter(x => x.estadoClienteId !== 3 && !x.servicioNegado).length,
    negado: clientes.filter(x => x.servicioNegado).length,
  };

  const hayFiltros = Boolean(busqueda || estatusFiltro);

  // Paginado: al cambiar la búsqueda o el estatus se vuelve a la primera página
  const claveFiltros = `${busqueda}|${estatusFiltro}`;
  const totalPaginas = Math.max(1, Math.ceil(clientesFiltrados.length / paginado.pageSize));
  const paginaActual =
    paginado.clave === claveFiltros ? Math.min(paginado.page, totalPaginas - 1) : 0;
  const cambiarPaginado = (cambios) =>
    setPaginado((prev) => ({ ...prev, page: paginaActual, ...cambios, clave: claveFiltros }));

  const FILTROS = [
    { valor: "", texto: "Todos", icono: <FaUsers />, tono: "primary" },
    { valor: "activo", texto: "Activos", icono: <FaUserCheck />, tono: "success" },
    { valor: "borrador", texto: "Borradores", icono: <FaUserEdit />, tono: "warning" },
    { valor: "negado", texto: "Servicio negado", icono: <FaUserSlash />, tono: "danger" },
  ];

  const verCliente = (id) => navigate(`/clientes/${id}`);

  const copiarRfc = async (rfc) => {
    try {
      await navigator.clipboard.writeText(rfc);
      setRfcCopiado(rfc);
      setTimeout(() => setRfcCopiado((actual) => (actual === rfc ? "" : actual)), 1500);
    } catch {
      // Sin permiso de portapapeles: no hacer nada
    }
  };

  const columns = [

    {
      field: "razonSocial",
      headerName: "Cliente",
      flex: 2,
      minWidth: 340,
      renderCell: (params) => (
        <button
          type="button"
          className="cliente-nombre prospecto-nombre-btn cl-nombre"
          onClick={() => verCliente(params.row.id)}
          title="Ver detalle del cliente"
        >
          <span className={`cliente-avatar cl-avatar-${tonoAvatar(params.value)}`}>
            {(params.value || "?").trim().charAt(0).toUpperCase()}
          </span>
          <span className="cl-nombre-texto">
            <span className="prospecto-nombre text-truncate">{params.value || "Sin razón social"}</span>
            <span className="cl-nombre-id">Cliente #{params.row.id}</span>
          </span>
        </button>
      ),
    },

    {
      field: "rfc",
      headerName: "RFC",
      flex: 1,
      minWidth: 190,
      renderCell: (params) =>
        params.value ? (
          <span className="cl-rfc">
            <span className="cliente-rfc">{params.value}</span>
            <button
              type="button"
              className="cl-copiar"
              onClick={() => copiarRfc(params.value)}
              title="Copiar RFC"
              aria-label="Copiar RFC"
            >
              {rfcCopiado === params.value ? "✔" : <FaCopy />}
            </button>
          </span>
        ) : (
          <span className="text-muted">Sin RFC</span>
        ),
    },

    {
      // El motivo solo aplica a servicio negado: va debajo del estatus en lugar de una columna casi vacía
      field: "estatus",
      headerName: "Estatus",
      flex: 1.4,
      minWidth: 240,
      valueGetter: (value, row) => estatusDe(row).texto,
      renderCell: (params) => (
        <div className="cl-estatus">
          <PastillaEstatus cliente={params.row} />
          {params.row.servicioNegado && params.row.motivoServicioNegado && (
            <span className="cl-motivo" title={params.row.motivoServicioNegado}>
              {params.row.motivoServicioNegado}
            </span>
          )}
        </div>
      ),
    },

    {
      field: "acciones",
      headerName: "",
      width: 100,
      sortable: false,
      filterable: false,
      align: "right",
      renderCell: (params) => (
        <button
          type="button"
          className="btn btn-sm btn-outline-primary dash-btn-tabla cl-ver"
          onClick={() => verCliente(params.row.id)}
        >
          <FaEye /> Ver
        </button>
      ),
    },

  ];

  // Estilo del DataGrid alineado al tema (claro y oscuro)
  const estiloGrid = {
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

  return (

    <div className="container-fluid dash">

      {/* ========================= */}
      {/* ENCABEZADO COMPACTO */}
      {/* ========================= */}

      <div className="dash-hero tareas-hero mb-3">
        <div className="tareas-hero-texto">
          <span className="dash-eyebrow">Altas</span>
          <div className="tareas-hero-titulo">
            <h2 className="dash-titulo">Clientes</h2>
            <span className="tareas-hero-sub">Expedientes</span>
          </div>
        </div>

        <div className="tareas-hero-acciones">
          <span className="tareas-hero-total">
            <FaUsers /> <strong>{conteo[""].toLocaleString("es-MX")}</strong> clientes registrados
          </span>
          {permisoModulo("/clientes")?.puedeCrear && (
            <button
              type="button"
              className="btn btn-light dash-btn-hero"
              onClick={() => navigate("/clientes/nuevo")}
            >
              <FaPlus />
              Nuevo cliente
            </button>
          )}
        </div>
      </div>

      {/* ========================= */}
      {/* BÚSQUEDA */}
      {/* ========================= */}

      <div className="tareas-busqueda mb-3">
        <div className="tareas-busqueda-campos">
          <label className="tareas-campo tareas-campo-texto">
            <span className="tareas-campo-etiqueta">Buscar cliente</span>
            <span className="tareas-campo-control">
              <FaSearch className="tareas-campo-icono" />
              <input
                type="text"
                placeholder="Razón social o RFC…"
                value={busqueda}
                onChange={(e) => {
                  setBusqueda(e.target.value);
                }}
                onKeyDown={(e) => e.key === "Escape" && setBusqueda("")}
                aria-label="Buscar cliente o RFC"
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
        </div>

        <div className="tareas-busqueda-pie">
          <span className="tareas-resultado">
            <strong>{clientesFiltrados.length.toLocaleString("es-MX")}</strong>
            {hayFiltros
              ? ` de ${clientes.length.toLocaleString("es-MX")} clientes coinciden`
              : " clientes en total"}
          </span>

          {hayFiltros && (
            <button
              type="button"
              className="tareas-limpiar"
              onClick={() => {
                setBusqueda("");
                setEstatusFiltro("");
              }}
            >
              <FaTimes /> Limpiar filtros
            </button>
          )}
        </div>
      </div>

      {/* ========================= */}
      {/* SELECTOR DE ESTATUS */}
      {/* ========================= */}

      <div className="tareas-flujo mb-4" role="group" aria-label="Filtrar por estatus">
        <button
          type="button"
          className={`tareas-etapa tareas-etapa-todos ${estatusFiltro === "" ? "activo" : ""}`}
          onClick={() => setEstatusFiltro("")}
          aria-pressed={estatusFiltro === ""}
        >
          <span className="tareas-etapa-icono"><FaUsers /></span>
          <span className="tareas-etapa-texto">
            <span className="tareas-etapa-nombre">Todos</span>
            <span className="tareas-etapa-valor">{conteo[""].toLocaleString("es-MX")}</span>
          </span>
        </button>

        <div className="tareas-grupo tareas-grupo-proceso">
          <span className="tareas-grupo-titulo">Estatus del cliente</span>
          <div className="tareas-grupo-etapas">
            {FILTROS.filter((f) => f.valor).map((f) => (
              <button
                key={f.valor}
                type="button"
                className={`tareas-etapa ${estatusFiltro === f.valor ? "activo" : ""}`}
                onClick={() => {
                  setEstatusFiltro(estatusFiltro === f.valor ? "" : f.valor);
                }}
                aria-pressed={estatusFiltro === f.valor}
              >
                <span className={`tareas-etapa-icono dash-tono-${f.tono}`}>{f.icono}</span>
                <span className="tareas-etapa-texto">
                  <span className="tareas-etapa-nombre">{f.texto}</span>
                  <span className="tareas-etapa-valor">{conteo[f.valor].toLocaleString("es-MX")}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ========================= */}
      {/* LISTADO */}
      {/* ========================= */}

      <div className="dash-panel p-0 overflow-hidden">

        {esMovil ? (

          <div className="p-3">

            {loading && (
              <div className="dash-vacio">
                <div className="spinner-border text-primary" role="status" />
                <span>Cargando clientes…</span>
              </div>
            )}

            {!loading && clientesFiltrados.length === 0 && (
              <div className="dash-vacio">
                <FaUsers />
                <span>No hay clientes para mostrar.</span>
              </div>
            )}

            {clientesFiltrados
              .slice(paginaActual * paginado.pageSize, (paginaActual + 1) * paginado.pageSize)
              .map((c) => (

              <div
                key={c.id}
                className="cliente-tarjeta"
                role="button"
                tabIndex={0}
                onClick={() => navigate(`/clientes/${c.id}`)}
                onKeyDown={(e) => e.key === "Enter" && navigate(`/clientes/${c.id}`)}
              >

                <div className="d-flex align-items-start gap-3">

                  <span className="cliente-avatar">
                    {(c.razonSocial || "?").trim().charAt(0).toUpperCase()}
                  </span>

                  <div className="flex-grow-1" style={{ minWidth: 0 }}>
                    <div className="fw-semibold text-break">{c.razonSocial}</div>
                    <div className="small text-muted text-break">
                      {c.rfc || "Sin RFC"} · #{c.id}
                    </div>
                    <div className="mt-2">
                      <PastillaEstatus cliente={c} />
                    </div>
                  </div>

                  <FaChevronRight className="cliente-tarjeta-flecha" />

                </div>

                {c.servicioNegado && c.motivoServicioNegado && (
                  <div className="cliente-tarjeta-motivo text-break">
                    <strong>Motivo: </strong>
                    {c.motivoServicioNegado}
                  </div>
                )}

              </div>

            ))}


          </div>

        ) : (

        <div
          className="table-responsive-custom"
          style={{
            width: "100%",
            overflowX: "auto",
          }}
        >

          <div
            style={{
              minWidth: 900,
            }}
          >

            <DataGrid
              rows={clientesFiltrados}
              columns={columns}
              loading={loading}
              rowHeight={62}
              getRowClassName={(p) => `cl-fila cl-fila-${estatusDe(p.row).clase}`}
              pageSizeOptions={[10, 15, 25, 50, 100]}
              disableRowSelectionOnClick
              autoHeight
              hideFooter
              paginationModel={{ page: paginaActual, pageSize: paginado.pageSize }}
              onPaginationModelChange={(m) => cambiarPaginado(m)}
              checkboxSelection
              localeText={{ noRowsLabel: "No hay clientes para mostrar" }}
              sx={estiloGrid}
            />

          </div>

        </div>

        )}

        {!loading && clientesFiltrados.length > 0 && (
          <Paginacion
            total={clientesFiltrados.length}
            pagina={paginaActual + 1}
            porPagina={paginado.pageSize}
            onPagina={(p) => cambiarPaginado({ page: p - 1 })}
            onPorPagina={(n) => cambiarPaginado({ page: 0, pageSize: n })}
          />
        )}

      </div>

    </div>

  );

}

export default Clientes;
