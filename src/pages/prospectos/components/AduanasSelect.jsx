import { useEffect, useMemo, useState } from "react";
import api from "../../../services/api";

import Select from "react-select";
import makeAnimated from "react-select/animated";

const animatedComponents = makeAnimated();

// Selección múltiple de aduanas del catálogo dbo.prospectosAduanasOcaso.
// value: arreglo de ids de aduana; onChange recibe el nuevo arreglo de ids.
function AduanasSelect({ value, onChange, isDisabled = false }) {
  const [aduanas, setAduanas] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const obtenerAduanas = async () => {
      try {
        const res = await api.post("/ventas/obtenerAduanas");
        setAduanas(Array.isArray(res.data) ? res.data : []);
      } catch (error) {
        console.error("Error cargando aduanas", error.response?.data);
      } finally {
        setLoading(false);
      }
    };

    obtenerAduanas();
  }, []);

  const opciones = useMemo(
    () =>
      aduanas.map((a) => ({
        value: a.id,
        label: a.seccion ? `${a.seccion} - ${a.nombre}` : a.nombre,
      })),
    [aduanas],
  );

  const seleccionadas = opciones.filter((o) => (value ?? []).includes(o.value));

  return (
    <Select
      closeMenuOnSelect={false}
      components={animatedComponents}
      isMulti
      isLoading={loading}
      isDisabled={isDisabled}
      placeholder="Seleccione aduanas"
      noOptionsMessage={() => "Sin aduanas"}
      classNamePrefix="rs"
      menuPortalTarget={document.body}
      styles={{
        menuPortal: (base) => ({ ...base, zIndex: 10000 }),
      }}
      options={opciones}
      value={seleccionadas}
      onChange={(opcionesSel) =>
        onChange((opcionesSel ?? []).map((o) => Number(o.value)))
      }
    />
  );
}

export default AduanasSelect;
