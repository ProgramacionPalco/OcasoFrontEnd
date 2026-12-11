import Swal from "sweetalert2";

// Alertas del sistema con SweetAlert2 (reemplazan alert() y confirm() nativos).
// El color de los botones se define en layout.css (.swal2-confirm / .swal2-cancel).

const base = Swal.mixin({
    confirmButtonText: "Aceptar",
    cancelButtonText: "Cancelar",
    reverseButtons: true
});

// Mensaje de la API o uno por defecto
export const mensajeDeError = (error, porDefecto) => {
    const data = error?.response?.data;

    if (typeof data === "string" && data.trim()) return data;

    return data?.mensaje || data?.message || porDefecto;
};

export const alertaExito = (titulo, texto) =>
    base.fire({
        icon: "success",
        title: titulo,
        text: texto,
        timer: 2500,
        timerProgressBar: true
    });

export const alertaError = (titulo, texto) =>
    base.fire({
        icon: "error",
        title: titulo,
        text: texto
    });

export const alertaAviso = (titulo, texto) =>
    base.fire({
        icon: "warning",
        title: titulo,
        text: texto
    });

// Devuelve true si el usuario confirma
export const confirmar = async (titulo, texto, textoConfirmar = "Sí, continuar") => {
    const { isConfirmed } = await base.fire({
        icon: "question",
        title: titulo,
        text: texto,
        showCancelButton: true,
        confirmButtonText: textoConfirmar,
        focusCancel: true
    });

    return isConfirmed;
};
