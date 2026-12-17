import { useEffect, useRef, useState } from "react";
import { HubConnectionBuilder, LogLevel } from "@microsoft/signalr";
import api from "../services/api";

// "https://localhost:7094/api" -> "https://localhost:7094/hubs/seguridad"
const urlHub = (ruta) => `${String(api.defaults.baseURL).replace(/\/api\/?$/, "")}${ruta}`;

const REINTENTO_MS = 15000;

/**
 * Escucha un aviso en tiempo real del API (SignalR) y ejecuta `alRecibir`.
 *
 * - Se reconecta solo si se cae la conexión.
 * - Al reconectar también ejecuta `alRecibir`, para recuperar lo que
 *   haya cambiado mientras estuvo desconectado.
 * - Agrupa avisos seguidos (espera) para no consultar la API varias veces.
 *
 * Devuelve `true` mientras la conexión en tiempo real está activa.
 */
export default function useTiempoReal(evento, alRecibir, { ruta = "/hubs/seguridad", espera = 400 } = {}) {
    const [conectado, setConectado] = useState(false);

    // Siempre la versión más reciente del callback, sin reiniciar la conexión
    const alRecibirRef = useRef(alRecibir);
    useEffect(() => {
        alRecibirRef.current = alRecibir;
    });

    useEffect(() => {
        let cancelado = false;
        let reintento = null;
        let agrupador = null;

        const avisar = () => {
            clearTimeout(agrupador);
            agrupador = setTimeout(() => alRecibirRef.current?.(), espera);
        };

        const conexion = new HubConnectionBuilder()
            .withUrl(urlHub(ruta), { withCredentials: false })
            .withAutomaticReconnect([0, 2000, 5000, 10000, 30000])
            .configureLogging(LogLevel.None)
            .build();

        conexion.on(evento, avisar);
        conexion.onreconnecting(() => !cancelado && setConectado(false));
        conexion.onreconnected(() => {
            if (cancelado) return;
            setConectado(true);
            avisar();
        });

        const iniciar = async () => {
            try {
                await conexion.start();
                if (!cancelado) setConectado(true);
            } catch {
                if (!cancelado) {
                    setConectado(false);
                    reintento = setTimeout(iniciar, REINTENTO_MS);
                }
            }
        };

        // Si se agotan los reintentos automáticos, se vuelve a intentar cada 15 s
        conexion.onclose(() => {
            if (cancelado) return;
            setConectado(false);
            clearTimeout(reintento);
            reintento = setTimeout(iniciar, REINTENTO_MS);
        });

        iniciar();

        return () => {
            cancelado = true;
            clearTimeout(reintento);
            clearTimeout(agrupador);
            conexion.off(evento);
            conexion.stop().catch(() => {});
        };
    }, [evento, ruta, espera]);

    return conectado;
}
