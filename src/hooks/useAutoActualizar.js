import { useEffect, useRef } from "react";

/**
 * Ejecuta `alActualizar` cada `intervalo` ms mientras `activo` sea true.
 * - Se pausa cuando la pestaña del navegador no está visible.
 * - Al volver a la pestaña actualiza de inmediato y reanuda el ciclo.
 */
const useAutoActualizar = (alActualizar, intervalo = 30000, activo = true) => {
    const funcionRef = useRef(alActualizar);

    // Siempre usar la versión más reciente de la función (con el estado actual)
    useEffect(() => {
        funcionRef.current = alActualizar;
    });

    useEffect(() => {
        if (!activo) return;

        let temporizador = null;

        const iniciar = () => {
            clearInterval(temporizador);
            temporizador = setInterval(() => funcionRef.current(), intervalo);
        };

        const alCambiarVisibilidad = () => {
            if (document.hidden) {
                clearInterval(temporizador);
            } else {
                funcionRef.current();
                iniciar();
            }
        };

        if (!document.hidden) iniciar();
        document.addEventListener("visibilitychange", alCambiarVisibilidad);

        return () => {
            clearInterval(temporizador);
            document.removeEventListener("visibilitychange", alCambiarVisibilidad);
        };
    }, [intervalo, activo]);
};

export default useAutoActualizar;
