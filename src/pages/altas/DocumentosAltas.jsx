import { useEffect, useMemo, useState } from "react";
import api from "../../services/api";
import Swal from "sweetalert2";
import {
  ENDPOINT_DOCUMENTOS,
  ENDPOINT_ADUANAS,
  ENDPOINT_ADUANAS_CLIENTES,
  unirConY,
  escaparHtml,
  patentesDe,
  generarYDescargar,
} from "./altasUtils";

import { DataGrid } from "@mui/x-data-grid";
import { useMediaQuery } from "@mui/material";
import {
  FaFileAlt,
  FaFileSignature,
  FaUsers,
  FaSearch,
  FaCheck,
  FaCheckDouble,
  FaTimes,
  FaCogs,
  FaSyncAlt,
  FaInfoCircle,
  FaSlidersH,
  FaUndo,
} from "react-icons/fa";
import SelectorAduanas from "./SelectorAduanas";

const TARJETAS_POR_PAGINA = 20;

// Estatus del cliente (misma regla que la vista de Clientes)
const estatusDe = (c) => {
  if (c.servicioNegado) return { texto: "Servicio negado", clase: "estatus-negado", valor: "negado" };
  if (c.estadoClienteId === 3) return { texto: "Activo", clase: "estatus-activo", valor: "activo" };
  return { texto: "Borrador", clase: "estatus-borrador", valor: "borrador" };
};

function PastillaEstatus({ cliente }) {
  const e = estatusDe(cliente);
  return (
    <span className={`estatus-pastilla ${e.clase}`}>
      <span className="estatus-punto" />
      {e.texto}
    </span>
  );
}

// Convierte el modelo de selección del DataGrid (v8) a un Set de ids
// considerando solo las filas que el grid tiene cargadas.
const idsDelModelo = (modelo, filas) => {
  if (modelo.type === "exclude") {
    return new Set(filas.map(f => f.id).filter(id => !modelo.ids.has(id)));
  }
  return new Set(modelo.ids);
};

function DocumentosAltas() {

  const esMovil = useMediaQuery("(max-width:768px)");
  const [visibles, setVisibles] = useState(TARJETAS_POR_PAGINA);

  const [clientes, setClientes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busqueda, setBusqueda] = useState("");
  const [estatusFiltro, setEstatusFiltro] = useState("");

  const [documentos, setDocumentos] = useState([]);
  const [loadingDocs, setLoadingDocs] = useState(true);
  const [errorDocs, setErrorDocs] = useState(false);

  const [docsSeleccionados, setDocsSeleccionados] = useState(new Set());
  const [clientesSeleccionados, setClientesSeleccionados] = useState(new Set());
  const [generando, setGenerando] = useState(false);

  // Catálogo de aduanas-patentes y filas seleccionadas (ids del catálogo)
  const [aduanas, setAduanas] = useState([]);
  const [loadingAduanas, setLoadingAduanas] = useState(true);
  const [errorAduanas, setErrorAduanas] = useState(false);
  // Selección general (aplica a todos) y personalizadas: Map idCliente -> Set de ligas
  const [aduanasSeleccionadas, setAduanasSeleccionadas] = useState(new Set());
  const [aduanasPorCliente, setAduanasPorCliente] = useState(new Map());
  const [clientePersonalizando, setClientePersonalizando] = useState(null);
  // Aduanas ligadas a cada cliente (ids del catálogo de aduanas): Map idCliente -> [idAduana]
  const [aduanasLigadas, setAduanasLigadas] = useState(new Map());

  // =========================
  // CARGA DE CLIENTES
  // =========================

  useEffect(() => {

    const obtenerClientes = async () => {
      try {
        const res = await api.get("/altas/clientes");
        setClientes(res.data);
      } catch (error) {
        console.error("Error cargando clientes", error);
        Swal.fire({
          icon: "error",
          title: "Error",
          text: "No se pudieron cargar los clientes",
        });
      } finally {
        setLoading(false);
      }
    };

    obtenerClientes();
    obtenerDocumentos();
    obtenerAduanas();

  }, []);

  // =========================
  // CARGA DE ADUANAS
  // =========================

  const obtenerAduanas = async () => {
    setLoadingAduanas(true);
    setErrorAduanas(false);
    try {
      const [res, ligadas] = await Promise.all([
        api.get(ENDPOINT_ADUANAS),
        api.get(ENDPOINT_ADUANAS_CLIENTES),
      ]);
      setAduanas(Array.isArray(res.data) ? res.data : []);
      setAduanasLigadas(new Map(
        Object.entries(ligadas.data ?? {}).map(([id, ids]) => [Number(id), ids])
      ));
    } catch (error) {
      console.error("Error cargando aduanas", error);
      setErrorAduanas(true);
    } finally {
      setLoadingAduanas(false);
    }
  };

  // =========================
  // CARGA DE DOCUMENTOS
  // =========================

  const obtenerDocumentos = async () => {
    setLoadingDocs(true);
    setErrorDocs(false);
    try {
      const res = await api.get(ENDPOINT_DOCUMENTOS);
      const lista = Array.isArray(res.data) ? res.data : [];
      setDocumentos(lista);
      // Si un documento seleccionado ya no existe, se quita de la selección
      const idsVigentes = new Set(lista.map(d => d.id));
      setDocsSeleccionados(prev => new Set([...prev].filter(id => idsVigentes.has(id))));
    } catch (error) {
      console.error("Error cargando documentos", error);
      setErrorDocs(true);
    } finally {
      setLoadingDocs(false);
    }
  };

  const clientesFiltrados = useMemo(() => {
    const texto = busqueda.toLowerCase();
    return clientes.filter((c) => {
      const coincideBusqueda =
        c.razonSocial?.toLowerCase().includes(texto) ||
        c.rfc?.toLowerCase().includes(texto);
      const coincideEstatus = estatusFiltro === "" || estatusDe(c).valor === estatusFiltro;
      return coincideBusqueda && coincideEstatus;
    });
  }, [clientes, busqueda, estatusFiltro]);

  // =========================
  // SELECCIÓN DE DOCUMENTOS
  // =========================

  const alternarDocumento = (id) => {
    setDocsSeleccionados(prev => {
      const nuevo = new Set(prev);
      nuevo.has(id) ? nuevo.delete(id) : nuevo.add(id);
      return nuevo;
    });
  };

  const todosDocs = documentos.length > 0 && docsSeleccionados.size === documentos.length;

  const alternarTodosDocs = () => {
    setDocsSeleccionados(todosDocs ? new Set() : new Set(documentos.map(d => d.id)));
  };

  // =========================
  // ADUANAS Y PATENTES
  // =========================

  // Documentos seleccionados que piden aduana/patente (p. ej. carta encomienda)
  const docsConAduana = useMemo(
    () => documentos.filter(d => docsSeleccionados.has(d.id) && d.requiereAduana),
    [documentos, docsSeleccionados]
  );

  // Lo que se genera con la selección general
  const patentesGenerales = useMemo(
    () => patentesDe(aduanas, aduanasSeleccionadas),
    [aduanas, aduanasSeleccionadas]
  );

  // Aduanas ligadas de un cliente convertidas a filas del catálogo aduana-agente (Set de ids)
  const ligasDeCliente = (id) => {
    const ids = aduanasLigadas.get(id);
    if (!ids?.length) return null;
    const base = new Set(ids);
    const ligas = new Set(aduanas.filter(a => base.has(a.idAduana)).map(a => a.id));
    return ligas.size > 0 ? ligas : null;
  };

  // Aduanas de cada cliente seleccionado, en este orden:
  //   personalizadas (ajustadas aquí) > ligadas al cliente > selección general
  const clientesConAduanas = useMemo(
    () => clientes
      .filter(c => clientesSeleccionados.has(c.id))
      .map(c => {
        const propias = aduanasPorCliente.get(c.id);
        const ligadas = propias ? null : ligasDeCliente(c.id);
        const origen = propias ? "personalizado" : ligadas ? "ligadas" : "general";
        return {
          cliente: c,
          origen,
          personalizado: origen === "personalizado",
          seleccion: propias ?? ligadas ?? aduanasSeleccionadas,
          patentes: propias || ligadas ? patentesDe(aduanas, propias ?? ligadas) : patentesGenerales,
        };
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [clientes, clientesSeleccionados, aduanasPorCliente, aduanasLigadas, aduanas, aduanasSeleccionadas, patentesGenerales]
  );

  const personalizados = clientesConAduanas.filter(c => c.origen === "personalizado").length;
  const conLigadas = clientesConAduanas.filter(c => c.origen === "ligadas").length;
  const conGeneral = clientesConAduanas.length - personalizados - conLigadas;

  // Clientes que se quedarían sin aduana (sin general y sin personalizada)
  const clientesSinAduana = docsConAduana.length > 0
    ? clientesConAduanas.filter(c => c.patentes.length === 0)
    : [];

  const faltaAduana =
    docsConAduana.length > 0 &&
    (clientesSinAduana.length > 0 || (clientesSeleccionados.size === 0 && patentesGenerales.length === 0));

  const personalizarCliente = (id) => {
    setAduanasPorCliente(prev => {
      if (prev.has(id)) return prev;
      const nuevo = new Map(prev);
      // Parte de sus aduanas ligadas o, si no tiene, de la general
      nuevo.set(id, new Set(ligasDeCliente(id) ?? aduanasSeleccionadas));
      return nuevo;
    });
    setClientePersonalizando(id);
  };

  const cambiarAduanasCliente = (id, seleccion) => {
    setAduanasPorCliente(prev => new Map(prev).set(id, seleccion));
  };

  const usarGeneral = (id) => {
    setAduanasPorCliente(prev => {
      const nuevo = new Map(prev);
      nuevo.delete(id);
      return nuevo;
    });
    if (clientePersonalizando === id) setClientePersonalizando(null);
  };

  // =========================
  // SELECCIÓN DE CLIENTES
  // =========================

  // La selección se conserva aunque cambie la búsqueda o el filtro:
  // solo se reemplaza la parte que corresponde a las filas visibles.
  const actualizarSeleccionVisible = (idsVisiblesSeleccionados) => {
    setClientesSeleccionados(prev => {
      const nuevo = new Set(prev);
      clientesFiltrados.forEach(c => nuevo.delete(c.id));
      idsVisiblesSeleccionados.forEach(id => nuevo.add(id));
      return nuevo;
    });
  };

  const alternarCliente = (id) => {
    setClientesSeleccionados(prev => {
      const nuevo = new Set(prev);
      nuevo.has(id) ? nuevo.delete(id) : nuevo.add(id);
      return nuevo;
    });
  };

  const todosVisiblesSeleccionados =
    clientesFiltrados.length > 0 &&
    clientesFiltrados.every(c => clientesSeleccionados.has(c.id));

  const alternarTodosVisibles = () => {
    actualizarSeleccionVisible(
      todosVisiblesSeleccionados ? [] : clientesFiltrados.map(c => c.id)
    );
  };

  const modeloSeleccion = useMemo(
    () => ({ type: "include", ids: new Set(clientesSeleccionados) }),
    [clientesSeleccionados]
  );

  // =========================
  // GENERAR
  // =========================

  const puedeGenerar =
    docsSeleccionados.size > 0 &&
    clientesSeleccionados.size > 0 &&
    !faltaAduana &&
    !generando;

  // Los documentos con aduana salen uno por patente de cada cliente
  const docsSinAduana = docsSeleccionados.size - docsConAduana.length;
  const totalArchivos = clientesConAduanas.reduce(
    (total, c) => total + docsSinAduana + docsConAduana.length * c.patentes.length,
    0
  );

  const generarDocumentos = async () => {

    if (!puedeGenerar) return;

    const confirmacion = await Swal.fire({
      icon: "question",
      title: "Generar documentos",
      html: `Se generarán <strong>${docsSeleccionados.size}</strong> documento(s) para
             <strong>${clientesSeleccionados.size}</strong> cliente(s).<br/>
             Total: <strong>${totalArchivos}</strong> archivo(s).
             ${docsConAduana.length > 0 && patentesGenerales.length > 0
               ? `<div style="text-align:left;margin-top:12px">Aduanas generales (un documento por patente):<ul style="margin:6px 0 0;padding-left:1.2rem">${
                   patentesGenerales.map(p =>
                     `<li><strong>Patente ${escaparHtml(p.patente)}</strong>${p.agente ? ` (${escaparHtml(p.agente)})` : ""}: ${escaparHtml(unirConY(p.aduanas))}</li>`
                   ).join("")}</ul></div>`
               : ""}
             ${docsConAduana.length > 0
               ? `<div style="text-align:left;margin-top:8px">${[
                   conLigadas > 0 ? `<strong>${conLigadas}</strong> cliente(s) con sus aduanas ligadas` : "",
                   personalizados > 0 ? `<strong>${personalizados}</strong> con aduanas personalizadas` : "",
                   conGeneral > 0 ? `<strong>${conGeneral}</strong> con la selección general` : "",
                 ].filter(Boolean).join("<br/>")}</div>`
               : ""}`,
      showCancelButton: true,
      confirmButtonText: "Generar",
      cancelButtonText: "Cancelar",
    });

    if (!confirmacion.isConfirmed) return;

    const payload = {
      documentos: [...docsSeleccionados],
      clientes: [...clientesSeleccionados],
      aduanas: docsConAduana.length > 0 ? [...aduanasSeleccionadas] : [],
      // Clientes con aduanas propias (personalizadas o ligadas); los demás usan la general
      aduanasPorCliente: docsConAduana.length > 0
        ? Object.fromEntries(
            clientesConAduanas
              .filter(c => c.origen !== "general")
              .map(c => [c.cliente.id, [...c.seleccion]]))
        : {},
    };

    setGenerando(true);
    try {
      await generarYDescargar(payload,
        `${totalArchivos} archivo(s) para ${clientesSeleccionados.size} cliente(s)`);
    } finally {
      setGenerando(false);
    }
  };

  // =========================
  // TABLA
  // =========================

  const columns = [
    {
      field: "id",
      headerName: "ID",
      width: 90,
      renderCell: (params) => <span className="cliente-id">#{params.value}</span>,
    },
    {
      field: "razonSocial",
      headerName: "Razón Social",
      flex: 2,
      minWidth: 300,
      renderCell: (params) => (
        <div className="cliente-nombre">
          <span className="cliente-avatar">
            {(params.value || "?").trim().charAt(0).toUpperCase()}
          </span>
          <span className="text-truncate" title={params.value}>{params.value}</span>
        </div>
      ),
    },
    {
      field: "rfc",
      headerName: "RFC",
      flex: 1,
      minWidth: 170,
      renderCell: (params) => (
        params.value ? <span className="cliente-rfc">{params.value}</span> : "—"
      ),
    },
    {
      field: "estatus",
      headerName: "Estatus",
      width: 170,
      sortable: false,
      renderCell: (params) => <PastillaEstatus cliente={params.row} />,
    },
  ];

  // Estilo del DataGrid alineado al tema (igual que Clientes)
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
    "& .MuiDataGrid-row.Mui-selected": {
      backgroundColor: "rgba(var(--bs-primary-rgb), .08)",
    },
    "& .MuiDataGrid-footerContainer": {
      borderColor: "var(--bs-border-color-translucent)",
    },
  };

  const FILTROS_ESTATUS = [
    { valor: "", texto: "Todos" },
    { valor: "activo", texto: "Activos" },
    { valor: "borrador", texto: "Borradores" },
    { valor: "negado", texto: "Servicio negado" },
  ];

  return (

    <div className="container-fluid dash">

      {/* ========================= */}
      {/* ENCABEZADO */}
      {/* ========================= */}

      <div className="dash-hero mb-4">

        <div className="dash-hero-texto">
          <span className="dash-eyebrow">Altas</span>
          <h2 className="dash-titulo">Documentos Altas</h2>
          <div className="dash-contexto">
            <span><FaFileSignature /> Selecciona documentos y clientes para generarlos</span>
          </div>
        </div>

        <button
          type="button"
          className="btn btn-light dash-btn-hero"
          onClick={generarDocumentos}
          disabled={!puedeGenerar}
        >
          <FaCogs />
          Generar documentos
        </button>

      </div>

      {/* ========================= */}
      {/* PASO 1: DOCUMENTOS */}
      {/* ========================= */}

      <div className="dash-panel mb-4">

        <div className="dash-panel-header">

          <div className="da-paso-titulo">
            <span className="da-paso-numero">1</span>
            <div>
              <h5 className="dash-panel-titulo">Documentos</h5>
              <div className="dash-panel-subtitulo">
                {docsSeleccionados.size} de {documentos.length} seleccionados
              </div>
            </div>
          </div>

          <div className="d-flex gap-2 flex-wrap justify-content-end">
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary dash-btn"
              onClick={obtenerDocumentos}
              disabled={loadingDocs}
              title="Actualizar lista de documentos"
            >
              <FaSyncAlt /> Actualizar
            </button>
            <button
              type="button"
              className="btn btn-sm btn-outline-primary dash-btn"
              onClick={alternarTodosDocs}
              disabled={documentos.length === 0}
            >
              {todosDocs ? <><FaTimes /> Quitar todos</> : <><FaCheckDouble /> Seleccionar todos</>}
            </button>
          </div>

        </div>

        {loadingDocs && (
          <div className="dash-vacio">
            <div className="spinner-border text-primary" role="status" />
            <span>Cargando documentos…</span>
          </div>
        )}

        {!loadingDocs && errorDocs && (
          <div className="dash-vacio">
            <FaFileAlt />
            <span>No se pudo cargar la lista de documentos.</span>
          </div>
        )}

        {!loadingDocs && !errorDocs && documentos.length === 0 && (
          <div className="dash-vacio">
            <FaFileAlt />
            <span>No hay documentos configurados.</span>
          </div>
        )}

        {!loadingDocs && !errorDocs && documentos.length > 0 && (
        <div className="da-docs">
          {documentos.map((d) => {
            const activo = docsSeleccionados.has(d.id);
            return (
              <button
                type="button"
                key={d.id}
                className={`da-doc ${activo ? "seleccionado" : ""}`}
                onClick={() => alternarDocumento(d.id)}
                aria-pressed={activo}
                title={d.nombre}
              >
                <span className="da-doc-check">{activo && <FaCheck />}</span>
                <span className="dash-kpi-icono dash-tono-primary"><FaFileAlt /></span>
                <span className="da-doc-texto">
                  <span className="da-doc-nombre">{d.nombre}</span>
                  {d.descripcion && <span className="da-doc-desc">{d.descripcion}</span>}
                  {d.requiereAduana && (
                    <span className="da-doc-desc">Requiere aduana · uno por patente</span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
        )}

      </div>

      {/* ========================= */}
      {/* PASO 2: CLIENTES */}
      {/* ========================= */}

      <div className="dash-panel p-0 overflow-hidden mb-4">

        <div className="dash-panel-header px-3 pt-3 mb-0">

          <div className="da-paso-titulo">
            <span className="da-paso-numero">2</span>
            <div>
              <h5 className="dash-panel-titulo">Clientes</h5>
              <div className="dash-panel-subtitulo">
                {clientesSeleccionados.size.toLocaleString("es-MX")} seleccionados
              </div>
            </div>
          </div>

          <div className="d-flex gap-2 flex-wrap justify-content-end">
            <button
              type="button"
              className="btn btn-sm btn-outline-primary dash-btn"
              onClick={alternarTodosVisibles}
              disabled={clientesFiltrados.length === 0}
            >
              {todosVisiblesSeleccionados
                ? <><FaTimes /> Quitar visibles</>
                : <><FaCheckDouble /> Seleccionar visibles</>}
            </button>
            {clientesSeleccionados.size > 0 && (
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary dash-btn"
                onClick={() => setClientesSeleccionados(new Set())}
              >
                <FaTimes /> Limpiar
              </button>
            )}
          </div>

        </div>

        {/* Barra de búsqueda y filtro */}
        <div className="listado-toolbar">

          <div className="d-flex gap-2 flex-wrap flex-grow-1">

            <div className="explorador-buscar listado-buscar">
              <FaSearch />
              <input
                type="text"
                placeholder="Buscar por razón social o RFC..."
                value={busqueda}
                onChange={(e) => { setBusqueda(e.target.value); setVisibles(TARJETAS_POR_PAGINA); }}
                aria-label="Buscar cliente o RFC"
              />
            </div>

            <select
              className="form-select da-filtro-estatus"
              value={estatusFiltro}
              onChange={(e) => { setEstatusFiltro(e.target.value); setVisibles(TARJETAS_POR_PAGINA); }}
              aria-label="Filtrar por estatus"
            >
              {FILTROS_ESTATUS.map(f => (
                <option key={f.valor || "todos"} value={f.valor}>{f.texto}</option>
              ))}
            </select>

          </div>

          <span className="listado-contador">
            Mostrando <strong>{clientesFiltrados.length.toLocaleString("es-MX")}</strong> de{" "}
            <strong>{clientes.length.toLocaleString("es-MX")}</strong>
          </span>

        </div>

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

            {clientesFiltrados.slice(0, visibles).map((c) => {
              const activo = clientesSeleccionados.has(c.id);
              return (
                <div
                  key={c.id}
                  className={`cliente-tarjeta da-cliente-tarjeta ${activo ? "seleccionado" : ""}`}
                  role="checkbox"
                  aria-checked={activo}
                  tabIndex={0}
                  onClick={() => alternarCliente(c.id)}
                  onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), alternarCliente(c.id))}
                >
                  <div className="d-flex align-items-start gap-3">

                    <span className="da-doc-check">{activo && <FaCheck />}</span>

                    <div className="flex-grow-1" style={{ minWidth: 0 }}>
                      <div className="fw-semibold text-break">{c.razonSocial}</div>
                      <div className="small text-muted text-break">
                        {c.rfc || "Sin RFC"} · #{c.id}
                      </div>
                      <div className="mt-2">
                        <PastillaEstatus cliente={c} />
                      </div>
                    </div>

                  </div>
                </div>
              );
            })}

            {clientesFiltrados.length > visibles && (
              <div className="text-center mt-3">
                <button
                  type="button"
                  className="btn btn-outline-primary dash-btn"
                  onClick={() => setVisibles(v => v + TARJETAS_POR_PAGINA)}
                >
                  Ver más ({clientesFiltrados.length - visibles} restantes)
                </button>
              </div>
            )}

          </div>

        ) : (

          <div className="table-responsive-custom" style={{ width: "100%", overflowX: "auto" }}>
            <div style={{ height: 560, minWidth: 900 }}>
              <DataGrid
                rows={clientesFiltrados}
                columns={columns}
                loading={loading}
                rowHeight={58}
                checkboxSelection
                rowSelectionModel={modeloSeleccion}
                onRowSelectionModelChange={(modelo) =>
                  actualizarSeleccionVisible(idsDelModelo(modelo, clientesFiltrados))
                }
                keepNonExistentRowsSelected
                pageSizeOptions={[10, 25, 30, 50]}
                initialState={{
                  pagination: { paginationModel: { pageSize: 30 } },
                }}
                localeText={{
                  noRowsLabel: "No hay clientes para mostrar",
                  footerRowSelected: (n) => `${n.toLocaleString("es-MX")} seleccionados`,
                }}
                sx={estiloGrid}
              />
            </div>
          </div>

        )}

      </div>

      {/* ========================= */}
      {/* PASO 3: ADUANAS (solo si algún documento la pide) */}
      {/* ========================= */}

      {docsConAduana.length > 0 && (
        <div className="dash-panel mb-4">

          <div className="dash-panel-header">

            <div className="da-paso-titulo">
              <span className="da-paso-numero">3</span>
              <div>
                <h5 className="dash-panel-titulo">Aduanas</h5>
                <div className="dash-panel-subtitulo da-campos-docs">
                  Para: {docsConAduana.map(d => d.nombre).join(" · ")} · un documento por patente
                </div>
              </div>
            </div>

            {aduanasSeleccionadas.size > 0 && (
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary dash-btn"
                onClick={() => setAduanasSeleccionadas(new Set())}
              >
                <FaTimes /> Limpiar
              </button>
            )}

          </div>

          {loadingAduanas && (
            <div className="dash-vacio">
              <div className="spinner-border text-primary" role="status" />
              <span>Cargando aduanas…</span>
            </div>
          )}

          {!loadingAduanas && errorAduanas && (
            <div className="dash-vacio">
              <FaTimes />
              <span>No se pudo cargar el catálogo de aduanas.</span>
              <button type="button" className="btn btn-sm btn-outline-primary dash-btn" onClick={obtenerAduanas}>
                <FaSyncAlt /> Reintentar
              </button>
            </div>
          )}

          {!loadingAduanas && !errorAduanas && (
            <>
              {/* Selección general */}
              <div className="da-subtitulo">
                General <span>· aplica solo a los clientes sin aduanas ligadas ni personalizadas</span>
              </div>

              <SelectorAduanas
                aduanas={aduanas}
                seleccion={aduanasSeleccionadas}
                onCambiar={setAduanasSeleccionadas}
              />

              {patentesGenerales.length > 0 && (
                <div className="da-patentes-chips">
                  {patentesGenerales.map(p => (
                    <span key={p.patente} className="da-patente-chip" title={p.agente}>
                      <strong>{p.patente}</strong> {unirConY(p.aduanas)}
                    </span>
                  ))}
                </div>
              )}

              {/* Por cliente */}
              {clientesConAduanas.length > 0 && (
                <>
                  <div className="da-subtitulo mt-4">
                    Por cliente
                    <span>
                      {" "}· {[
                        conLigadas > 0 && `${conLigadas} con aduanas ligadas`,
                        personalizados > 0 && `${personalizados} personalizado(s)`,
                        conGeneral > 0 && `${conGeneral} con la general`,
                      ].filter(Boolean).join(" · ")}
                    </span>
                  </div>

                  <div className="da-por-cliente">
                    {clientesConAduanas.map(({ cliente, origen, personalizado, patentes }) => {
                      const abierto = clientePersonalizando === cliente.id;
                      const sinAduana = patentes.length === 0;
                      return (
                        <div key={cliente.id} className={`da-pc-fila ${abierto ? "abierta" : ""}`}>

                          <div className="da-pc-cabecera">

                            <div className="da-pc-cliente">
                              <span className="fw-semibold text-break">{cliente.razonSocial}</span>
                              <span className="small text-muted">{cliente.rfc || `#${cliente.id}`}</span>
                            </div>

                            <div className="da-pc-patentes">
                              <span
                                className={`da-pc-origen ${origen === "personalizado" ? "propio" : origen === "ligadas" ? "ligadas" : ""}`}
                                title={origen === "ligadas" ? "Aduanas ligadas en el detalle del cliente" : undefined}
                              >
                                {origen === "personalizado" ? "Personalizado" : origen === "ligadas" ? "Ligadas" : "General"}
                              </span>
                              {sinAduana ? (
                                <span className="da-resumen-falta">Sin aduana</span>
                              ) : (
                                patentes.map(p => (
                                  <span
                                    key={p.patente}
                                    className="da-patente-chip"
                                    title={`${p.agente}: ${unirConY(p.aduanas)}`}
                                  >
                                    <strong>{p.patente}</strong>
                                  </span>
                                ))
                              )}
                            </div>

                            <div className="da-pc-acciones">
                              {personalizado && (
                                <button
                                  type="button"
                                  className="btn btn-sm btn-outline-secondary dash-btn"
                                  onClick={() => usarGeneral(cliente.id)}
                                  title={ligasDeCliente(cliente.id)
                                    ? "Volver a sus aduanas ligadas"
                                    : "Usar la selección general"}
                                >
                                  <FaUndo /> {ligasDeCliente(cliente.id) ? "Ligadas" : "General"}
                                </button>
                              )}
                              <button
                                type="button"
                                className={`btn btn-sm dash-btn ${abierto ? "btn-primary" : "btn-outline-primary"}`}
                                onClick={() => abierto
                                  ? setClientePersonalizando(null)
                                  : personalizarCliente(cliente.id)}
                              >
                                {abierto ? <><FaCheck /> Listo</> : <><FaSlidersH /> Personalizar</>}
                              </button>
                            </div>

                          </div>

                          {abierto && (
                            <div className="da-pc-selector">
                              <SelectorAduanas
                                aduanas={aduanas}
                                seleccion={aduanasPorCliente.get(cliente.id) ?? new Set()}
                                onCambiar={(sel) => cambiarAduanasCliente(cliente.id, sel)}
                                alto={220}
                              />
                            </div>
                          )}

                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </>
          )}

        </div>
      )}

      {/* ========================= */}
      {/* RESUMEN */}
      {/* ========================= */}

      <div className="dash-panel da-resumen">

        <div className="da-resumen-datos">
          <span><FaFileAlt /> <strong>{docsSeleccionados.size}</strong> documento(s)</span>
          <span><FaUsers /> <strong>{clientesSeleccionados.size.toLocaleString("es-MX")}</strong> cliente(s)</span>
          <span className="da-resumen-total">
            Total: <strong>{totalArchivos.toLocaleString("es-MX")}</strong> archivo(s)
          </span>
          {faltaAduana && (
            <span className="da-resumen-falta">
              <FaInfoCircle /> Falta seleccionar aduana
            </span>
          )}
        </div>

        <button
          type="button"
          className="btn btn-primary dash-btn"
          onClick={generarDocumentos}
          disabled={!puedeGenerar}
        >
          <FaCogs /> Generar documentos
        </button>

      </div>

    </div>

  );

}

export default DocumentosAltas;
