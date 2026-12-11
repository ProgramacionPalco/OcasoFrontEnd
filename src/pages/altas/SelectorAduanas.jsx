import { useMemo, useState } from "react";
import { FaSearch, FaCheck } from "react-icons/fa";

/*
 * Selector compacto de aduanas: una fila por aduana y sus patentes como píldoras.
 * Props:
 *  - aduanas: [{ id (liga), idAduana, seccion, aduana, patente, agenteAduanal }]
 *  - seleccion: Set de ids de liga seleccionados
 *  - onCambiar(nuevoSet)
 *  - alto (opcional): alto máximo de la lista en px
 */
function SelectorAduanas({ aduanas, seleccion, onCambiar, alto = 260 }) {

  const [busqueda, setBusqueda] = useState("");

  // Agrupado por aduana (id), filtrado por aduana, sección, patente o agente
  const grupos = useMemo(() => {
    const texto = busqueda.trim().toLowerCase();
    const mapa = new Map();
    aduanas
      .filter(a =>
        !texto ||
        a.aduana?.toLowerCase().includes(texto) ||
        a.seccion?.toLowerCase().includes(texto) ||
        a.patente?.toLowerCase().includes(texto) ||
        a.agenteAduanal?.toLowerCase().includes(texto))
      .forEach(a => {
        const clave = a.idAduana ?? a.aduana;
        if (!mapa.has(clave)) mapa.set(clave, { clave, aduana: a.aduana, seccion: a.seccion, filas: [] });
        mapa.get(clave).filas.push(a);
      });
    return [...mapa.values()];
  }, [aduanas, busqueda]);

  const alternar = (id) => {
    const nuevo = new Set(seleccion);
    nuevo.has(id) ? nuevo.delete(id) : nuevo.add(id);
    onCambiar(nuevo);
  };

  // Clic en la aduana: todas sus patentes
  const alternarGrupo = (grupo) => {
    const nuevo = new Set(seleccion);
    const todas = grupo.filas.every(f => nuevo.has(f.id));
    grupo.filas.forEach(f => (todas ? nuevo.delete(f.id) : nuevo.add(f.id)));
    onCambiar(nuevo);
  };

  return (
    <div className="sa">

      <div className="explorador-buscar listado-buscar sa-buscar">
        <FaSearch />
        <input
          type="text"
          placeholder="Buscar aduana, sección, patente o agente..."
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          aria-label="Buscar aduana"
        />
      </div>

      {grupos.length === 0 ? (
        <div className="sa-vacio">
          {aduanas.length === 0
            ? "No hay aduanas con agente aduanal ligado. Lígalos en Catálogos → Aduanas."
            : "Ninguna aduana coincide con la búsqueda."}
        </div>
      ) : (
        <div className="sa-lista" style={{ maxHeight: alto }}>
          {grupos.map(g => {
            const marcadas = g.filas.filter(f => seleccion.has(f.id)).length;
            const todas = marcadas === g.filas.length;
            return (
              <div key={g.clave} className={`sa-fila ${marcadas > 0 ? "activa" : ""}`}>

                <button
                  type="button"
                  className="sa-aduana"
                  onClick={() => alternarGrupo(g)}
                  aria-pressed={todas}
                  title={todas ? "Quitar todas sus patentes" : "Seleccionar todas sus patentes"}
                >
                  <span className={`sa-check ${todas ? "on" : marcadas > 0 ? "parcial" : ""}`}>
                    {todas ? <FaCheck /> : marcadas > 0 ? "–" : null}
                  </span>
                  <span className="sa-aduana-nombre">{g.aduana}</span>
                  {g.seccion && <span className="sa-seccion">{g.seccion}</span>}
                </button>

                <div className="sa-patentes">
                  {g.filas.map(f => {
                    const on = seleccion.has(f.id);
                    return (
                      <button
                        type="button"
                        key={f.id}
                        className={`sa-pill ${on ? "on" : ""}`}
                        onClick={() => alternar(f.id)}
                        aria-pressed={on}
                        title={`Patente ${f.patente} · ${f.agenteAduanal}`}
                      >
                        <strong>{f.patente}</strong>
                        <span className="sa-pill-agente">{f.agenteAduanal}</span>
                      </button>
                    );
                  })}
                </div>

              </div>
            );
          })}
        </div>
      )}

    </div>
  );
}

export default SelectorAduanas;
