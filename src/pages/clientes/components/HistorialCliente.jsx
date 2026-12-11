import { useMemo, useRef, useState } from "react";
import dayjs from "dayjs";
import Paginacion from "../../../components/Paginacion";
import {
  FaAddressBook,
  FaCheckCircle,
  FaCog,
  FaFileAlt,
  FaHistory,
  FaSearch,
  FaTimes,
} from "react-icons/fa";

// Tipos de movimiento del historial del expediente (/altas/clientes/{id}/historial)
const TIPOS = {
  documento: { texto: "Documentos", icono: <FaFileAlt />, clase: "hc-tipo-documento" },
  contacto: { texto: "Contactos", icono: <FaAddressBook />, clase: "hc-tipo-contacto" },
  cliente: { texto: "Cliente", icono: <FaCheckCircle />, clase: "hc-tipo-cliente" },
  documentoAlta: { texto: "Documentos altas", icono: <FaCog />, clase: "hc-tipo-alta" },
};

// Cualquier tipo no listado se trata como documento (igual que antes)
const tipoDe = (e) => (TIPOS[e.tipo] ? e.tipo : "documento");


const normalizar = (t) =>
  String(t ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

// Historial del expediente: filtros por tipo, búsqueda, agrupado por mes y carga por bloques
function HistorialCliente({ eventos = [] }) {
  const [tipo, setTipo] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const [pagina, setPagina] = useState(1);
  const [porPagina, setPorPagina] = useState(15);
  const listaRef = useRef(null);

  // Más recientes primero
  const ordenados = useMemo(
    () => [...eventos].sort((a, b) => new Date(b.fecha) - new Date(a.fecha)),
    [eventos],
  );

  const conteo = useMemo(() => {
    const c = {};
    ordenados.forEach((e) => {
      const t = tipoDe(e);
      c[t] = (c[t] ?? 0) + 1;
    });
    return c;
  }, [ordenados]);

  const filtrados = ordenados.filter((e) => {
    if (tipo && tipoDe(e) !== tipo) return false;
    if (!busqueda.trim()) return true;
    const q = normalizar(busqueda.trim());
    return normalizar(e.texto).includes(q) || normalizar(e.usuario).includes(q);
  });

  const totalPaginas = Math.max(1, Math.ceil(filtrados.length / porPagina));
  const paginaActual = Math.min(pagina, totalPaginas);
  const mostrados = filtrados.slice((paginaActual - 1) * porPagina, paginaActual * porPagina);

  // Agrupa por mes (ya vienen ordenados)
  const grupos = [];
  mostrados.forEach((e) => {
    const clave = dayjs(e.fecha).format("YYYY-MM");
    let g = grupos[grupos.length - 1];
    if (!g || g.clave !== clave) {
      const titulo = dayjs(e.fecha).format("MMMM YYYY");
      g = { clave, titulo: titulo.charAt(0).toUpperCase() + titulo.slice(1), eventos: [] };
      grupos.push(g);
    }
    g.eventos.push(e);
  });

  const cambiarFiltro = (valor) => {
    setTipo(valor);
    setPagina(1);
  };

  return (
    <div className="dash-panel hc-panel">
      {/* ===== ENCABEZADO Y FILTROS ===== */}
      <div className="hc-header">
        <div className="d-flex align-items-center gap-2">
          <FaHistory className="text-primary" />
          <h5 className="mb-0 fw-bold">Historial del expediente</h5>
          <span className="hc-total">{ordenados.length} movimientos</span>
        </div>

        <div className="hc-buscar">
          <FaSearch />
          <input
            type="text"
            placeholder="Buscar movimiento o usuario…"
            value={busqueda}
            onChange={(e) => {
              setBusqueda(e.target.value);
              setPagina(1);
            }}
            aria-label="Buscar en el historial"
          />
          {busqueda && (
            <button
              type="button"
              onClick={() => {
                setBusqueda("");
                setPagina(1);
              }}
              aria-label="Borrar búsqueda"
            >
              <FaTimes />
            </button>
          )}
        </div>
      </div>

      <div className="hc-filtros">
        <button
          type="button"
          className={`docs-filtro ${tipo === "" ? "activo" : ""}`}
          onClick={() => cambiarFiltro("")}
        >
          Todos <span className="docs-filtro-cuenta">{ordenados.length}</span>
        </button>
        {Object.entries(TIPOS)
          .filter(([clave]) => conteo[clave])
          .map(([clave, t]) => (
            <button
              key={clave}
              type="button"
              className={`docs-filtro ${tipo === clave ? "activo" : ""}`}
              onClick={() => cambiarFiltro(tipo === clave ? "" : clave)}
            >
              {t.icono} {t.texto} <span className="docs-filtro-cuenta">{conteo[clave]}</span>
            </button>
          ))}
      </div>

      {/* ===== LISTA ===== */}
      {ordenados.length === 0 ? (
        <div className="hp-vacio">
          <FaHistory />
          <p className="mb-0">No hay movimientos registrados.</p>
        </div>
      ) : filtrados.length === 0 ? (
        <div className="hp-vacio">
          <FaSearch />
          <p className="mb-0">Ningún movimiento coincide con el filtro.</p>
        </div>
      ) : (
        <div className="hc-lista" ref={listaRef}>
          {grupos.map((g) => (
            <section key={g.clave} className="hc-grupo">
              <h6 className="hc-grupo-titulo">
                {g.titulo} <span>{g.eventos.length}</span>
              </h6>

              <ol className="hc-eventos">
                {g.eventos.map((e, i) => {
                  const t = TIPOS[tipoDe(e)];
                  return (
                    <li key={`${g.clave}-${i}`} className={`hc-evento ${t.clase}`}>
                      <span className="hc-evento-icono">{t.icono}</span>
                      <div className="hc-evento-cuerpo">
                        <div className="hc-evento-texto">{e.texto}</div>
                        <div className="hc-evento-meta">
                          {e.usuario && (
                            <span className="hc-usuario">
                              <span className="hc-usuario-inicial">{e.usuario.charAt(0).toUpperCase()}</span>
                              {e.usuario}
                            </span>
                          )}
                          <span className="hc-tipo">{t.texto}</span>
                        </div>
                      </div>
                      <div className="hc-evento-fecha" title={dayjs(e.fecha).format("DD/MM/YYYY HH:mm")}>
                        <strong>{dayjs(e.fecha).format("DD MMM, HH:mm")}</strong>
                        <small>{dayjs(e.fecha).fromNow()}</small>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </section>
          ))}

        </div>
      )}

      {filtrados.length > 0 && (
        <Paginacion
          total={filtrados.length}
          pagina={paginaActual}
          porPagina={porPagina}
          onPagina={(p) => {
            setPagina(p);
            listaRef.current?.scrollTo({ top: 0 });
          }}
          onPorPagina={(n) => {
            setPorPagina(n);
            setPagina(1);
          }}
        />
      )}
    </div>
  );
}

export default HistorialCliente;
