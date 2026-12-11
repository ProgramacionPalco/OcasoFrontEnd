import { useEffect, useState } from "react";
import {
    obtenerEmpresas,
    obtenerDepartamentos,
    obtenerCategorias,
    obtenerPolizas,
    editarRequisicion
} from "../../../services/api";
import {
    FaBoxOpen,
    FaCalendarAlt,
    FaExclamationCircle,
    FaInfoCircle,
    FaPen,
    FaPlus,
    FaSave,
    FaTimes,
    FaTrashAlt,
    FaUser
} from "react-icons/fa";
import { alertaExito } from "../../../utils/alertas";

function EditarRequisicion({ detalle, onCancelar, onGuardado }) {

    const [cargando, setCargando] = useState(true);
    const [guardando, setGuardando] = useState(false);
    const [error, setError] = useState("");

    const [catalogos, setCatalogos] = useState({
        empresas: [],
        departamentos: [],
        categorias: [],
        polizas: []
    });

    const [formulario, setFormulario] = useState({
        empresa: "",
        departamento: "",
        descripcion: "",
        categoria: "",
        comentarios: "",
        clasificacionPoliza: ""
    });

    const redondear = (valor) =>
        Math.round((valor + Number.EPSILON) * 100) / 100;

    const porcentajeInicial = () => {
        const producto = detalle.productos.find(
            p => Number(p.precioUnitario) > 0 &&
                 Number(p.cantidad) > 0
        );

        if (!producto) return 16;

        const porcentaje =
            Number(producto.iva) /
            (Number(producto.precioUnitario) * Number(producto.cantidad)) * 100;

        const opciones = [0, 8, 16];

        return opciones.find(
            opcion => Math.abs(opcion - porcentaje) < 0.1
        ) ?? 16;
    };

    const [porcentajeIVA, setPorcentajeIVA] = useState(porcentajeInicial);

    const calcularProducto = (producto, iva) => {
        const cantidad = Number(producto.cantidad) || 0;
        const precio = Number(producto.precioUnitario) || 0;

        const importeIVA = redondear(
            precio * (iva / 100) * cantidad
        );

        const total = redondear(
            (precio + precio * (iva / 100)) * cantidad
        );

        // Se conserva lo que escribió el usuario (puede ser "") para que el
        // campo se pueda borrar; los cálculos usan el valor numérico.
        return {
            ...producto,
            iva: importeIVA,
            total
        };
    };

    const [productos, setProductos] = useState(() =>
        detalle.productos.map(p =>
            calcularProducto(p, porcentajeInicial())
        )
    );

    useEffect(() => {
        cargarDatos();
    }, []);

    const cargarDatos = async () => {
        try {
            const [empresas, departamentos, categorias, polizas] =
                await Promise.all([
                    obtenerEmpresas(),
                    obtenerDepartamentos(),
                    obtenerCategorias(),
                    obtenerPolizas()
                ]);

            setCatalogos({
                empresas: empresas.data,
                departamentos: departamentos.data,
                categorias: categorias.data,
                polizas: polizas.data
            });

            setFormulario({
                empresa: detalle.general.empresa ?? "",
                departamento: detalle.general.departamento ?? "",
                descripcion: detalle.general.descripcion ?? "",
                categoria: detalle.general.categoriaId ?? "",
                comentarios: detalle.general.comentarios ?? "",
                clasificacionPoliza:
                    detalle.general.clasificacionPoliza ?? ""
            });

        } catch (error) {
            console.error("Error cargando catálogos:", error);
            setError("No fue posible cargar los catálogos.");
        } finally {
            setCargando(false);
        }
    };

    const cambiarCampo = (e) => {
        const { name, value } = e.target;

        setFormulario(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const cambiarIVA = (valor) => {
        const nuevoIVA = Number(valor);

        setPorcentajeIVA(nuevoIVA);

        setProductos(prev =>
            prev.map(p => calcularProducto(p, nuevoIVA))
        );
    };

    const cambiarProducto = (index, campo, valor) => {
        setProductos(prev =>
            prev.map((p, i) =>
                i === index
                    ? calcularProducto({
                        ...p,
                        [campo]: valor
                    }, porcentajeIVA)
                    : p
            )
        );
    };

    const agregarProducto = () => {
        setProductos(prev => [
            ...prev,
            calcularProducto({
                id: 0,
                idCotizacion: 0,
                cantidad: 1,
                concepto: "",
                precioUnitario: "",
                iva: 0,
                total: 0
            }, porcentajeIVA)
        ]);
    };

    const eliminarProducto = (index) => {
        if (productos.length === 1) {
            setError("La requisición debe tener al menos un producto.");
            return;
        }

        setProductos(prev => prev.filter((_, i) => i !== index));
        setError("");
    };

    const subtotal = productos.reduce(
        (acumulado, p) =>
            acumulado +
            (Number(p.cantidad) * Number(p.precioUnitario)),
        0
    );

    const totalIVA = productos.reduce(
        (acumulado, p) => acumulado + Number(p.iva || 0),
        0
    );

    const totalGeneral = productos.reduce(
        (acumulado, p) => acumulado + Number(p.total || 0),
        0
    );

    const guardarCambios = async () => {
        setError("");

        if (
            !formulario.empresa ||
            !formulario.departamento ||
            !formulario.categoria ||
            !formulario.clasificacionPoliza ||
            !formulario.descripcion.trim()
        ) {
            setError("Completa todos los datos generales.");
            return;
        }

        if (productos.length === 0) {
            setError("Agrega al menos un producto.");
            return;
        }

        const productoInvalido = productos.some(p =>
            !p.concepto?.trim() ||
            Number(p.cantidad) <= 0 ||
            Number(p.precioUnitario) < 0
        );

        if (productoInvalido) {
            setError("Revisa los productos. La cantidad debe ser mayor a cero y el concepto obligatorio.");
            return;
        }

        const datos = {
            id: Number(detalle.general.id),
            empresa: Number(formulario.empresa),
            departamento: Number(formulario.departamento),
            descripcion: formulario.descripcion.trim(),
            categoria: Number(formulario.categoria),
            comentarios: formulario.comentarios,
            clasificacionPoliza: Number(formulario.clasificacionPoliza),
            detalles: productos.map(p => ({
                id: Number(p.id || 0),
                idCotizacion: Number(p.idCotizacion || 0),
                cantidad: Number(p.cantidad),
                concepto: p.concepto.trim(),
                precioUnitario: Number(p.precioUnitario),
                total: Number(p.total),
                iva: Number(p.iva)
            }))
        };

        try {
            setGuardando(true);

            await editarRequisicion(detalle.general.id, datos);

            alertaExito("Requisición actualizada", "Los cambios se guardaron correctamente.");

            if (onGuardado) {
                await onGuardado();
            }

        } catch (error) {
            console.error("Error actualizando requisición:", error);

            setError(
                error.response?.data?.mensaje ||
                error.response?.data ||
                "Ocurrió un error al actualizar la requisición."
            );

        } finally {
            setGuardando(false);
        }
    };

    const formatoMonto = (valor) =>
        redondear(Number(valor) || 0).toLocaleString("es-MX", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });

    const seleccionarTexto = (e) => e.target.select();

    const esMovil = window.innerWidth < 768;

    const general = detalle.general;

    const fechaRequisicion = general.fechaRequisicion
        ? new Date(general.fechaRequisicion).toLocaleDateString("es-MX")
        : null;

    if (cargando) {
        return (
            <div className="dash-panel er-cargando mb-4">
                <div className="spinner-border text-primary"></div>
                <p>Cargando información de la requisición...</p>
            </div>
        );
    }

    return (
        <div className="er-editar">

            {/* ========================= */}
            {/* ENCABEZADO */}
            {/* ========================= */}

            <div className="dash-hero mb-4">
                <div className="dash-hero-texto">
                    <span className="dash-eyebrow">Compras · Modo edición</span>
                    <h2 className="dash-titulo">Editar requisición REQ-{general.id}</h2>
                    <div className="dash-contexto">
                        <span><FaPen /> Los cambios se aplican al guardar</span>
                        {general.solicitanteNombre && (
                            <span><FaUser /> {general.solicitanteNombre}</span>
                        )}
                        {fechaRequisicion && (
                            <span><FaCalendarAlt /> {fechaRequisicion}</span>
                        )}
                    </div>
                </div>

                <div className="nr-hero-total">
                    <span>Total de la requisición</span>
                    <strong>${formatoMonto(totalGeneral)}</strong>
                </div>
            </div>

            {error && (
                <div className="nc-aviso nc-aviso-error mb-4" role="alert">
                    <FaExclamationCircle />
                    <div>
                        <strong>No se pudo guardar</strong>
                        <span>
                            {typeof error === "string"
                                ? error
                                : "Ocurrió un error al guardar."}
                        </span>
                    </div>
                </div>
            )}

            {/* ========================= */}
            {/* DATOS GENERALES */}
            {/* ========================= */}

            <div className="dash-panel nc-form p-0 overflow-hidden mb-4">

                <div className="nc-form-header">
                    <span className="nc-form-icono"><FaInfoCircle /></span>
                    <div>
                        <h3 className="nc-form-titulo">Datos generales</h3>
                        <div className="nc-form-sub">Empresa, clasificación y descripción de la compra</div>
                    </div>
                    <span className="nc-form-paso">1</span>
                </div>

                <div className="nc-form-cuerpo">
                    <div className="row g-3">

                        <div className="col-12 col-md-6">
                            <label className="form-label">Empresa</label>
                            <select
                                className="form-select"
                                name="empresa"
                                value={formulario.empresa}
                                onChange={cambiarCampo}
                            >
                                <option value="">Seleccionar empresa</option>
                                {catalogos.empresas.map(item => (
                                    <option key={item.id} value={item.id}>
                                        {item.descripcion}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="col-12 col-md-6">
                            <label className="form-label">Departamento</label>
                            <select
                                className="form-select"
                                name="departamento"
                                value={formulario.departamento}
                                onChange={cambiarCampo}
                            >
                                <option value="">Seleccionar departamento</option>
                                {catalogos.departamentos.map(item => (
                                    <option key={item.id} value={item.id}>
                                        {item.descripcion}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="col-12 col-md-6">
                            <label className="form-label">Categoría</label>
                            <select
                                className="form-select"
                                name="categoria"
                                value={formulario.categoria}
                                onChange={cambiarCampo}
                            >
                                <option value="">Seleccionar categoría</option>
                                {catalogos.categorias.map(item => (
                                    <option key={item.id} value={item.id}>
                                        {item.descripcion}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="col-12 col-md-6">
                            <label className="form-label">Clasificación de póliza</label>
                            <select
                                className="form-select"
                                name="clasificacionPoliza"
                                value={formulario.clasificacionPoliza}
                                onChange={cambiarCampo}
                            >
                                <option value="">Seleccionar póliza</option>
                                {catalogos.polizas.map(item => (
                                    <option key={item.id} value={item.id}>
                                        {item.descripcion}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="col-12">
                            <label className="form-label">Descripción</label>
                            <textarea
                                className="form-control oc-observaciones"
                                name="descripcion"
                                rows="2"
                                placeholder="¿Qué se necesita comprar y para qué?"
                                value={formulario.descripcion}
                                onChange={cambiarCampo}
                            />
                        </div>

                        <div className="col-12">
                            <label className="form-label">
                                Comentarios <span className="oc-opcional">(opcional)</span>
                            </label>
                            <textarea
                                className="form-control oc-observaciones"
                                name="comentarios"
                                rows="3"
                                placeholder="Notas para compras y aprobadores"
                                value={formulario.comentarios}
                                onChange={cambiarCampo}
                            />
                        </div>

                    </div>
                </div>
            </div>

            {/* ========================= */}
            {/* PRODUCTOS */}
            {/* ========================= */}

            <div className="dash-panel nc-form p-0 overflow-hidden mb-4">

                <div className="nc-form-header er-productos-header">
                    <span className="nc-form-icono"><FaBoxOpen /></span>
                    <div>
                        <h3 className="nc-form-titulo">Productos</h3>
                        <div className="nc-form-sub">
                            {productos.length} {productos.length === 1 ? "partida" : "partidas"} · el IVA se aplica a todas
                        </div>
                    </div>

                    <div className="er-iva">
                        <label htmlFor="er-iva-general">IVA general</label>
                        <select
                            id="er-iva-general"
                            className="form-select"
                            value={porcentajeIVA}
                            onChange={e => cambiarIVA(e.target.value)}
                        >
                            <option value={0}>0%</option>
                            <option value={8}>8%</option>
                            <option value={16}>16%</option>
                        </select>
                    </div>
                </div>

                {esMovil ? (

                    <div className="d-flex flex-column gap-3 p-3">
                        {productos.map((producto, index) => (
                            <div className="nr-producto" key={`${producto.id}-${index}`}>

                                <div className="nr-producto-header">
                                    <span className="nr-producto-num">Partida {index + 1}</span>
                                    <button
                                        type="button"
                                        className="btn btn-sm btn-outline-danger explorador-btn-icono"
                                        title="Eliminar producto"
                                        aria-label="Eliminar producto"
                                        onClick={() => eliminarProducto(index)}
                                    >
                                        <FaTrashAlt />
                                    </button>
                                </div>

                                <div className="row g-2">
                                    <div className="col-12">
                                        <label className="form-label">Concepto</label>
                                        <input
                                            type="text"
                                            className="form-control"
                                            value={producto.concepto}
                                            onChange={e =>
                                                cambiarProducto(index, "concepto", e.target.value)
                                            }
                                        />
                                    </div>

                                    <div className="col-5">
                                        <label className="form-label">Cantidad</label>
                                        <input
                                            type="number"
                                            min="1"
                                            placeholder="0"
                                            className="form-control"
                                            onFocus={seleccionarTexto}
                                            value={producto.cantidad}
                                            onChange={e =>
                                                cambiarProducto(index, "cantidad", e.target.value)
                                            }
                                        />
                                    </div>

                                    <div className="col-7">
                                        <label className="form-label">Precio unitario</label>
                                        <div className="nr-input-moneda">
                                            <span>$</span>
                                            <input
                                                type="number"
                                                min="0"
                                                step="0.01"
                                                placeholder="0.00"
                                                className="form-control"
                                                onFocus={seleccionarTexto}
                                                value={producto.precioUnitario}
                                                onChange={e =>
                                                    cambiarProducto(index, "precioUnitario", e.target.value)
                                                }
                                            />
                                        </div>
                                    </div>
                                </div>

                                <div className="nr-producto-montos">
                                    <div>
                                        <small>IVA</small>
                                        <span>${formatoMonto(producto.iva)}</span>
                                    </div>
                                    <div>
                                        <small>Total</small>
                                        <strong>${formatoMonto(producto.total)}</strong>
                                    </div>
                                </div>

                            </div>
                        ))}
                    </div>

                ) : (

                    <div className="table-responsive">
                        <table className="table align-middle docs-tabla no-cards productos-table nr-tabla mb-0">
                            <thead>
                                <tr>
                                    <th style={{ width: 50 }}>#</th>
                                    <th>Concepto</th>
                                    <th style={{ width: 130 }}>Cantidad</th>
                                    <th style={{ width: 180 }}>Precio unitario</th>
                                    <th className="text-end" style={{ width: 140 }}>IVA</th>
                                    <th className="text-end" style={{ width: 150 }}>Total</th>
                                    <th style={{ width: 60 }}></th>
                                </tr>
                            </thead>

                            <tbody>
                                {productos.map((producto, index) => (
                                    <tr key={`${producto.id}-${index}`}>
                                        <td className="nr-partida">{index + 1}</td>

                                        <td>
                                            <input
                                                type="text"
                                                className="form-control"
                                                placeholder="Descripción del producto o servicio"
                                                value={producto.concepto}
                                                onChange={e =>
                                                    cambiarProducto(index, "concepto", e.target.value)
                                                }
                                            />
                                        </td>

                                        <td>
                                            <input
                                                type="number"
                                                min="1"
                                                placeholder="0"
                                                className="form-control"
                                                onFocus={seleccionarTexto}
                                                value={producto.cantidad}
                                                onChange={e =>
                                                    cambiarProducto(index, "cantidad", e.target.value)
                                                }
                                            />
                                        </td>

                                        <td>
                                            <div className="nr-input-moneda">
                                                <span>$</span>
                                                <input
                                                    type="number"
                                                    min="0"
                                                    step="0.01"
                                                    placeholder="0.00"
                                                    className="form-control"
                                                    onFocus={seleccionarTexto}
                                                    value={producto.precioUnitario}
                                                    onChange={e =>
                                                        cambiarProducto(index, "precioUnitario", e.target.value)
                                                    }
                                                />
                                            </div>
                                        </td>

                                        <td className="text-end nr-monto">
                                            ${formatoMonto(producto.iva)}
                                        </td>

                                        <td className="text-end nr-monto fw-semibold">
                                            ${formatoMonto(producto.total)}
                                        </td>

                                        <td className="text-end">
                                            <button
                                                type="button"
                                                className="btn btn-sm btn-outline-danger explorador-btn-icono"
                                                title="Eliminar producto"
                                                aria-label="Eliminar producto"
                                                onClick={() => eliminarProducto(index)}
                                            >
                                                <FaTrashAlt />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                )}

                <div className="nr-productos-pie">

                    <button
                        type="button"
                        className="btn btn-outline-primary np-btn"
                        onClick={agregarProducto}
                    >
                        <FaPlus /> Agregar producto
                    </button>

                    <dl className="er-resumen">
                        <div>
                            <dt>Subtotal</dt>
                            <dd>${formatoMonto(subtotal)}</dd>
                        </div>
                        <div>
                            <dt>IVA ({porcentajeIVA}%)</dt>
                            <dd>${formatoMonto(totalIVA)}</dd>
                        </div>
                        <div className="er-resumen-total">
                            <dt>Total</dt>
                            <dd>${formatoMonto(totalGeneral)}</dd>
                        </div>
                    </dl>

                </div>
            </div>

            {/* ========================= */}
            {/* ACCIONES */}
            {/* ========================= */}

            <div className="nr-acciones mb-4">

                <div className="nr-acciones-total">
                    <span>Total</span>
                    <strong>${formatoMonto(totalGeneral)}</strong>
                </div>

                <div className="d-flex gap-2 nr-acciones-botones">
                    <button
                        type="button"
                        className="btn btn-outline-secondary np-btn"
                        onClick={onCancelar}
                        disabled={guardando}
                    >
                        <FaTimes /> Cancelar
                    </button>

                    <button
                        type="button"
                        className="btn btn-primary np-btn"
                        onClick={guardarCambios}
                        disabled={guardando}
                    >
                        {guardando ? (
                            <>
                                <span className="spinner-border spinner-border-sm me-2"></span>
                                Guardando...
                            </>
                        ) : (
                            <><FaSave /> Guardar cambios</>
                        )}
                    </button>
                </div>

            </div>

        </div>
    );
}

export default EditarRequisicion;
