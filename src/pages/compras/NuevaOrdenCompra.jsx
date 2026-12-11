import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
    obtenerRequisicion,
    obtenerProductosDisponiblesOC,
    crearOrdenCompra
} from "../../services/api";
import {
    FaClipboardList,
    FaBuilding,
    FaUser,
    FaCalendarAlt,
    FaTags,
    FaFileInvoiceDollar,
    FaHashtag,
    FaTruck,
    FaBoxOpen,
    FaSave
} from "react-icons/fa";
import { alertaAviso, alertaError, alertaExito, mensajeDeError } from "../../utils/alertas";

function NuevaOrdenCompra() {

    const { idRequisicion } = useParams();
    const navigate = useNavigate();

    const [requisicion, setRequisicion] = useState(null);
    const [productos, setProductos] = useState([]);
    const [numeroOC, setNumeroOC] = useState("");
    const [nombreProveedor, setNombreProveedor] = useState("");
    const [observaciones, setObservaciones] = useState("");
    const [guardando, setGuardando] = useState(false);
    

    useEffect(() => {
        cargar();
    }, []);

     const cargar = async () => {

        try {

            const [req, prod] = await Promise.all([
                obtenerRequisicion(idRequisicion),
                obtenerProductosDisponiblesOC(idRequisicion)
            ]);

            setRequisicion(req.data);
            setProductos(
                prod.data.map(x => ({
                    ...x,
                    seleccionado: false,
                    cantidad: x.cantidadDisponible,
                    precioUnitario: x.precioUnitario
                }))
            );

        }
        catch (e) {

            console.error(e);

        }

    };

    const seleccionarProducto = (indice) => {

        const copia = [...productos];

        copia[indice].seleccionado = !copia[indice].seleccionado;

        setProductos(copia);

    };

    // Marca todos los productos, o los desmarca si ya estaban todos marcados
    const seleccionarTodos = () => {

        const marcar = !productos.every(x => x.seleccionado);

        setProductos(productos.map(x => ({ ...x, seleccionado: marcar })));

    };

    const cambiarCantidad = (indice, valor) => {

        const copia = [...productos];

        // Se permite dejar el campo vacío mientras se escribe (antes el 0 no se podía borrar)
        if (valor === "") {
            copia[indice].cantidad = "";
            setProductos(copia);
            return;
        }

        let cantidad = Number(valor);

        if (isNaN(cantidad))
            cantidad = 0;

        if (cantidad < 0)
            cantidad = 0;

        if (cantidad > copia[indice].cantidadDisponible)
            cantidad = copia[indice].cantidadDisponible;

        copia[indice].cantidad = cantidad;

        setProductos(copia);

    };

    const cambiarPrecio = (indice, valor) => {

        const copia = [...productos];

        // Igual que la cantidad: vacío mientras se escribe, número en los cálculos
        let precio = valor === "" ? "" : Number(valor);

        if (Number.isNaN(precio) || precio < 0)
            precio = 0;

        copia[indice].precioUnitario = precio;

        setProductos(copia);

    };

    const totalGeneral = useMemo(() => {

        return productos
            .filter(x => x.seleccionado)
            .reduce((a, b) => {

                return a + (Number(b.cantidad || 0) * Number(b.precioUnitario || 0));

            }, 0);

    }, [productos]);

    const guardar = async () => {

        const productosSeleccionados = productos
            .filter(x => x.seleccionado)
            .map(x => ({
                idDetalleRequisicion: x.idDetalleRequisicion,
                cantidad: Number(x.cantidad || 0),
                precioUnitario: Number(x.precioUnitario || 0)
            }));


        // Validar número OC
        if (numeroOC.trim() === "") {
            alertaAviso("Falta el número de OC", "Capture el número de Orden de Compra.");
            return;
        }


        // Validar proveedor
        if (nombreProveedor.trim() === "") {
            alertaAviso("Falta el proveedor", "Capture el proveedor.");
            return;
        }


        // Validar productos
        if (productosSeleccionados.length === 0) {
            alertaAviso("Sin productos", "Seleccione al menos un producto.");
            return;
        }

        // Validar cantidades: un producto marcado no puede ir en 0 o vacío
        const sinCantidad = productos.find(x => x.seleccionado && Number(x.cantidad || 0) <= 0);
        if (sinCantidad) {
            alertaAviso("Falta la cantidad", `Capture la cantidad de "${sinCantidad.descripcion}".`);
            return;
        }


        // DTO QUE SE ENVÍA AL API
        const dto = {
            idRequisicion: Number(idRequisicion),
            numeroOC: numeroOC.trim(),
            nombreProveedor: nombreProveedor.trim(),
            observaciones,
            productos: productosSeleccionados
        };


        try {

            setGuardando(true);

            await crearOrdenCompra(dto);

            await alertaExito("Orden de Compra creada", "La Orden de Compra se creó correctamente.");

            navigate(`/compras/orden-compra/${idRequisicion}`);

        }
        catch (e) {

            console.error(e);

            alertaError("No fue posible guardar", mensajeDeError(e, "Ocurrió un error al guardar la Orden de Compra."));

        }
        finally {

            setGuardando(false);

        }

    };

    const moneda = (valor) =>
        Number(valor || 0).toLocaleString("es-MX", {
            style: "currency",
            currency: "MXN"
        });

    const seleccionados = productos.filter(x => x.seleccionado).length;
    const todosSeleccionados = productos.length > 0 && seleccionados === productos.length;
    const algunosSeleccionados = seleccionados > 0 && !todosSeleccionados;

    const req = requisicion?.requisicion;

    const RESUMEN = req
        ? [
            { label: "Empresa", valor: req.razonSocial, icono: <FaBuilding /> },
            { label: "Solicitante", valor: req.solicitanteNombre, icono: <FaUser /> },
            { label: "Fecha", valor: req.fecha ? new Date(req.fecha).toLocaleDateString("es-MX", { day: "2-digit", month: "short", year: "numeric" }) : "", icono: <FaCalendarAlt /> },
            { label: "Categoría", valor: req.categoria, icono: <FaTags /> }
        ]
        : [];

    const unidades = productos
        .filter(x => x.seleccionado)
        .reduce((a, b) => a + Number(b.cantidad || 0), 0);

    return (

        <div className="container-fluid dash">

            {/* ========================= */}
            {/* ENCABEZADO */}
            {/* ========================= */}

            <div className="dash-hero mb-4">

                <div className="dash-hero-texto">
                    <span className="dash-eyebrow">Compras</span>
                    <h2 className="dash-titulo">Nueva orden de compra</h2>
                    <div className="dash-contexto">
                        <span><FaClipboardList /> Requisición REQ-{idRequisicion}</span>
                    </div>
                </div>

                <div className="nr-hero-total">
                    <span>Total de la orden</span>
                    <strong>{moneda(totalGeneral)}</strong>
                </div>

            </div>

            {/* ========================= */}
            {/* DATOS DE LA ORDEN + REQUISICIÓN DE ORIGEN */}
            {/* ========================= */}

            <div className="row g-4 mb-4">

                <div className={req ? "col-lg-7" : "col-12"}>

                    <div className="dash-panel nc-form p-0 overflow-hidden h-100 oc-panel">

                        <div className="nc-form-header">
                            <span className="nc-form-icono"><FaFileInvoiceDollar /></span>
                            <div>
                                <h3 className="nc-form-titulo">Datos de la orden</h3>
                                <div className="nc-form-sub">Número de OC, proveedor y observaciones</div>
                            </div>
                        </div>

                        <div className="nc-form-cuerpo">
                            <div className="row g-3">

                                <div className="col-md-5">

                                    <label className="form-label">
                                        Número de orden de compra <span className="text-danger">*</span>
                                    </label>

                                    <div className="nr-input-icono">
                                        <FaHashtag />
                                        <input
                                            type="text"
                                            className="form-control"
                                            placeholder="Ej. OC-12345"
                                            value={numeroOC}
                                            onChange={(e) =>
                                                setNumeroOC(e.target.value)
                                            }
                                        />
                                    </div>

                                </div>

                                <div className="col-md-7">

                                    <label className="form-label">
                                        Proveedor <span className="text-danger">*</span>
                                    </label>

                                    <div className="nr-input-icono">
                                        <FaTruck />
                                        <input
                                            type="text"
                                            className="form-control"
                                            placeholder="Nombre del proveedor"
                                            value={nombreProveedor}
                                            onChange={(e) =>
                                                setNombreProveedor(e.target.value)
                                            }
                                        />
                                    </div>

                                </div>

                                <div className="col-12">

                                    <label className="form-label">
                                        Observaciones <span className="oc-opcional">(opcional)</span>
                                    </label>

                                    <textarea
                                        className="form-control oc-observaciones"
                                        rows={2}
                                        placeholder="Condiciones de entrega, notas para el proveedor, etc."
                                        value={observaciones}
                                        onChange={(e) =>
                                            setObservaciones(e.target.value)
                                        }
                                    />

                                </div>

                            </div>
                        </div>
                    </div>

                </div>

                {req && (
                    <div className="col-lg-5">

                        <div className="dash-panel nc-form p-0 overflow-hidden h-100 oc-panel">

                            <div className="nc-form-header">
                                <span className="nc-form-icono"><FaClipboardList /></span>
                                <div>
                                    <h3 className="nc-form-titulo">Requisición de origen</h3>
                                    <div className="nc-form-sub">REQ-{idRequisicion} · solo lectura</div>
                                </div>
                            </div>

                            <dl className="oc-origen">
                                {RESUMEN.map((r) => (
                                    <div className="oc-origen-fila" key={r.label}>
                                        <dt>{r.icono} {r.label}</dt>
                                        <dd>{r.valor || "—"}</dd>
                                    </div>
                                ))}
                                {req.descripcion && (
                                    <div className="oc-origen-fila oc-origen-bloque">
                                        <dt>Descripción</dt>
                                        <dd>{req.descripcion}</dd>
                                    </div>
                                )}
                            </dl>

                        </div>

                    </div>
                )}

            </div>

            {/* ========================= */}
            {/* PRODUCTOS */}
            {/* ========================= */}

            <div className="dash-panel nc-form p-0 overflow-hidden mb-4 oc-panel">

                <div className="nc-form-header">
                    <span className="nc-form-icono"><FaBoxOpen /></span>
                    <div>
                        <h3 className="nc-form-titulo">Productos</h3>
                        <div className="nc-form-sub">Marque los productos que incluirá esta orden</div>
                    </div>
                    <span className="nc-form-paso">
                        {seleccionados} de {productos.length} seleccionados
                    </span>
                </div>

                {productos.length === 0 ? (

                    <div className="dash-vacio">
                        <FaBoxOpen />
                        <span>No hay productos disponibles para esta requisición.</span>
                    </div>

                ) : (

                <div className="table-responsive">

                    {/* En celular el encabezado de la tabla se oculta: aquí va "Seleccionar todos" */}
                    <label className="oc-todos-movil">
                        <input
                            type="checkbox"
                            className="form-check-input oc-check"
                            checked={todosSeleccionados}
                            ref={el => { if (el) el.indeterminate = algunosSeleccionados; }}
                            onChange={seleccionarTodos}
                        />
                        Seleccionar todos
                        <span>{seleccionados} de {productos.length}</span>
                    </label>

                    <table className="table align-middle docs-tabla tabla-cards productos-table oc-tabla">

                        <thead>

                            <tr>

                                <th style={{ width: 50 }}>
                                    <input
                                        type="checkbox"
                                        className="form-check-input oc-check"
                                        checked={todosSeleccionados}
                                        ref={el => { if (el) el.indeterminate = algunosSeleccionados; }}
                                        onChange={seleccionarTodos}
                                        title={todosSeleccionados ? "Quitar selección" : "Seleccionar todos"}
                                        aria-label="Seleccionar todos los productos"
                                    />
                                </th>

                                <th>Concepto</th>

                                <th className="text-center" style={{ width: 120 }}>
                                    Disponible
                                </th>

                                <th style={{ width: 140 }}>
                                    Cantidad
                                </th>

                                <th style={{ width: 180 }}>
                                    Precio unitario
                                </th>

                                <th className="text-end" style={{ width: 150 }}>
                                    Total
                                </th>

                            </tr>

                        </thead>

                        <tbody>

                            {
                                productos.map((p, i) => (

                                    <tr
                                        key={p.idDetalleRequisicion}
                                        className={p.seleccionado ? "oc-fila-sel" : "oc-fila"}
                                    >

                                        <td data-label="Incluir">

                                            <input
                                                type="checkbox"
                                                className="form-check-input oc-check"
                                                checked={p.seleccionado}
                                                onChange={() => seleccionarProducto(i)}
                                                aria-label={`Seleccionar ${p.descripcion}`}
                                            />

                                        </td>

                                        <td
                                            data-label="Concepto"
                                            className="oc-concepto"
                                            onClick={() => seleccionarProducto(i)}
                                        >

                                            {p.descripcion}

                                        </td>

                                        <td className="text-center" data-label="Disponible">

                                            <span className="rd-contador rd-contador-cero">
                                                {p.cantidadDisponible}
                                            </span>

                                        </td>

                                        <td data-label="Cantidad">

                                            <input
                                                type="number"
                                                className="form-control"
                                                min="0"
                                                max={p.cantidadDisponible}
                                                placeholder="0"
                                                onFocus={(e) => e.target.select()}
                                                value={p.cantidad}
                                                disabled={!p.seleccionado}
                                                onChange={(e) =>
                                                    cambiarCantidad(i, e.target.value)
                                                }
                                            />

                                        </td>

                                        <td data-label="Precio unitario">

                                            <div className="nr-input-moneda">
                                                <span>$</span>
                                                <input
                                                    type="number"
                                                    className="form-control"
                                                    min="0"
                                                    placeholder="0.00"
                                                    onFocus={(e) => e.target.select()}
                                                    value={p.precioUnitario}
                                                    disabled={!p.seleccionado}
                                                    onChange={(e) =>
                                                        cambiarPrecio(i, e.target.value)
                                                    }
                                                />
                                            </div>

                                        </td>

                                        <td className="text-end nr-monto fw-semibold" data-label="Total">

                                            {moneda(p.cantidad * p.precioUnitario)}

                                        </td>

                                    </tr>

                                ))
                            }

                        </tbody>

                    </table>

                </div>

                )}

            </div>

            {/* ========================= */}
            {/* ACCIONES */}
            {/* ========================= */}

            <div className="nr-acciones mb-4">

                <div className="oc-acciones-resumen">
                    <div className="nr-acciones-total">
                        <span>Total</span>
                        <strong>{moneda(totalGeneral)}</strong>
                    </div>
                    <span className="oc-acciones-detalle">
                        {seleccionados} {seleccionados === 1 ? "producto" : "productos"} · {unidades} {unidades === 1 ? "unidad" : "unidades"}
                        <small> · solo se suman los productos seleccionados</small>
                    </span>
                </div>

                <div className="d-flex gap-2 nr-acciones-botones">

                    <button
                        className="btn btn-outline-secondary np-btn"
                        onClick={() => navigate(-1)}
                    >

                        Cancelar

                    </button>

                    <button
                        className="btn btn-primary np-btn"
                        disabled={guardando}
                        onClick={guardar}
                    >

                        {guardando
                            ? <><span className="spinner-border spinner-border-sm" role="status" /> Guardando...</>
                            : <><FaSave /> Guardar orden de compra</>}

                    </button>

                </div>

            </div>

        </div>

    );

}

export default NuevaOrdenCompra;
