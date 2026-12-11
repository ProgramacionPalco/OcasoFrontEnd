import { FaChevronLeft, FaChevronRight } from "react-icons/fa";

// Números de página a mostrar: 1 … 4 5 [6] 7 8 … 20
const paginasVisibles = (actual, total) => {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const paginas = new Set([1, total, actual - 1, actual, actual + 1]);
  if (actual <= 3) [2, 3, 4].forEach((p) => paginas.add(p));
  if (actual >= total - 2) [total - 3, total - 2, total - 1].forEach((p) => paginas.add(p));
  const lista = [...paginas].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
  const conSaltos = [];
  lista.forEach((p, i) => {
    if (i > 0 && p - lista[i - 1] > 1) conSaltos.push(`salto-${p}`);
    conSaltos.push(p);
  });
  return conSaltos;
};

// Paginado para listas y tablas propias (no DataGrid)
function Paginacion({ total, pagina, porPagina, onPagina, onPorPagina, opciones = [10, 15, 25, 50, 100] }) {
  const totalPaginas = Math.max(1, Math.ceil(total / porPagina));
  const actual = Math.min(pagina, totalPaginas);
  const desde = total === 0 ? 0 : (actual - 1) * porPagina + 1;
  const hasta = Math.min(actual * porPagina, total);

  return (
    <div className="paginacion">
      <span className="paginacion-info">
        <strong>{desde.toLocaleString("es-MX")}–{hasta.toLocaleString("es-MX")}</strong> de{" "}
        <strong>{total.toLocaleString("es-MX")}</strong>
      </span>

      <nav className="paginacion-paginas" aria-label="Paginado">
        <button
          type="button"
          className="paginacion-btn"
          onClick={() => onPagina(actual - 1)}
          disabled={actual <= 1}
          aria-label="Página anterior"
        >
          <FaChevronLeft />
        </button>

        {paginasVisibles(actual, totalPaginas).map((p) =>
          typeof p === "string" ? (
            <span key={p} className="paginacion-salto">…</span>
          ) : (
            <button
              key={p}
              type="button"
              className={`paginacion-btn ${p === actual ? "activo" : ""}`}
              onClick={() => onPagina(p)}
              aria-current={p === actual ? "page" : undefined}
            >
              {p}
            </button>
          ),
        )}

        <button
          type="button"
          className="paginacion-btn"
          onClick={() => onPagina(actual + 1)}
          disabled={actual >= totalPaginas}
          aria-label="Página siguiente"
        >
          <FaChevronRight />
        </button>
      </nav>

      {onPorPagina && (
        <label className="paginacion-por-pagina">
          Mostrar
          <select
            className="form-select form-select-sm"
            value={porPagina}
            onChange={(e) => onPorPagina(Number(e.target.value))}
          >
            {opciones.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
        </label>
      )}
    </div>
  );
}

export default Paginacion;
