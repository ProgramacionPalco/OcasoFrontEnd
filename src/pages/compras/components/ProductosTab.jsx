import { FaBoxOpen } from "react-icons/fa";

const formatoMonto = (valor) =>
    Number(valor || 0).toLocaleString("es-MX", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });

function ProductosTab({ productos = [] }) {

    const subtotal = productos.reduce(
        (a, p) => a + Number(p.cantidad || 0) * Number(p.precioUnitario || 0), 0
    );
    const totalIVA = productos.reduce((a, p) => a + Number(p.iva || 0), 0);
    const total = productos.reduce((a, p) => a + Number(p.total || 0), 0);

    return (

        <div className="dash-panel nc-form p-0 overflow-hidden mb-4">

            <div className="nc-form-header">
                <span className="nc-form-icono"><FaBoxOpen /></span>
                <div>
                    <h3 className="nc-form-titulo">Productos</h3>
                    <div className="nc-form-sub">
                        {productos.length} {productos.length === 1 ? "partida" : "partidas"} solicitadas
                    </div>
                </div>
            </div>

            <div className="table-responsive">
                <table className="table align-middle docs-tabla mb-0">

                    <thead>
                        <tr>
                            <th style={{ width: 50 }}>#</th>
                            <th>Concepto</th>
                            <th className="text-end" style={{ width: 110 }}>Cantidad</th>
                            <th className="text-end" style={{ width: 150 }}>Precio unitario</th>
                            <th className="text-end" style={{ width: 140 }}>IVA</th>
                            <th className="text-end" style={{ width: 150 }}>Total</th>
                        </tr>
                    </thead>

                    <tbody>
                        {productos.length === 0 ? (
                            <tr>
                                <td colSpan="6" className="text-center text-muted py-4">
                                    La requisición no tiene productos.
                                </td>
                            </tr>
                        ) : (
                            productos.map((producto, index) => (
                                <tr key={producto.id ?? index}>
                                    <td className="nr-partida">{index + 1}</td>
                                    <td className="fw-semibold text-break">{producto.concepto}</td>
                                    <td className="text-end nr-monto">{producto.cantidad}</td>
                                    <td className="text-end nr-monto">${formatoMonto(producto.precioUnitario)}</td>
                                    <td className="text-end nr-monto">${formatoMonto(producto.iva)}</td>
                                    <td className="text-end nr-monto fw-bold">${formatoMonto(producto.total)}</td>
                                </tr>
                            ))
                        )}
                    </tbody>

                </table>
            </div>

            <div className="nr-productos-pie rq-productos-pie">
                <dl className="er-resumen">
                    <div>
                        <dt>Subtotal</dt>
                        <dd>${formatoMonto(subtotal)}</dd>
                    </div>
                    <div>
                        <dt>IVA</dt>
                        <dd>${formatoMonto(totalIVA)}</dd>
                    </div>
                    <div className="er-resumen-total">
                        <dt>Total</dt>
                        <dd>${formatoMonto(total)}</dd>
                    </div>
                </dl>
            </div>

        </div>

    );

}

export default ProductosTab;
