import { NavLink, useLocation } from "react-router-dom";
import { useState, useEffect } from "react";
import api from "../services/api";
import logoOcaso from "../assets/Ocaso 2.0.png";

import {
  FaTachometerAlt,
  FaUsers,
  FaUserPlus,
  FaCogs,
  FaChevronDown,
  FaFileAlt,
  FaBuilding,
  FaIdBadge,
  FaWarehouse,
  FaUserTie,
  FaUserTag,
  FaBars,
  FaUserCog,
  FaExchangeAlt,
   FaShieldAlt,
   FaUserSlash,
   FaKey,
   FaShoppingCart,
   FaClipboardList,
   FaChartLine,
   FaFileInvoiceDollar,
   FaClipboardCheck,
   FaTruck,
   FaUserShield,
   FaBoxOpen,
   FaUserFriends
} from "react-icons/fa";

function Sidebar({ collapsed, setCollapsed, mobileOpen, setMobileOpen}){

  //const [mobileOpen, setMobileOpen] = useState(false);

  // Grupo activo según la ruta actual (para resaltarlo y abrirlo al cargar)
  const { pathname } = useLocation();
  const enRuta = (...prefijos) =>
    prefijos.some(p => pathname.toLowerCase().startsWith(p.toLowerCase()));

  const grupoActivo = {
    calidad: enRuta("/calidad"),
    ventas: enRuta("/ventas", "/prospectos", "/cotizador"),
    reportes: enRuta("/reportes"),
    altas: enRuta("/altas"),
    compras: enRuta("/compras"),
    catalogos: enRuta("/catalogos"),
    admin: enRuta("/admin"),
    seguridad: enRuta("/seguridad"),
  };

  const [catalogosOpen, setCatalogosOpen] = useState(grupoActivo.catalogos);
  const [reportesOpen, setReportesOpen] = useState(grupoActivo.reportes);
  // Subgrupos de Reportes: abiertos por defecto para llegar a cada reporte con un clic
  const [altasOpen, setAltasOpen] = useState(true);
  const [reportesVentasOpen, setReportesVentasOpen] = useState(true);
  const [adminOpen, setAdminOpen] = useState(grupoActivo.admin);
  const [calidadOpen, setCalidadOpen] = useState(grupoActivo.calidad);
  const [comprasOpen, setComprasOpen] = useState(grupoActivo.compras);
  const [ventasOpen, setVentasOpen] = useState(grupoActivo.ventas);
  const [altasSeccionOpen, setAltasSeccionOpen] = useState(grupoActivo.altas);
  const [seguridadOpen, setSeguridadOpen] = useState(grupoActivo.seguridad);

  // Con el menú colapsado, al tocar un grupo se expande el menú y se abre ese grupo
  const alternarGrupo = (abierto, setAbierto) => {
    if (collapsed) {
      setCollapsed(false);
      setAbierto(true);
    } else {
      setAbierto(!abierto);
    }
  };

  const claseGrupo = (activo) => `menu-title ${activo ? "group-active" : ""}`;

  const [menus, setMenus] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {

    const cargarPermisos = async () => {

      const token = localStorage.getItem("token");

      if (!token) {
        setLoading(false);
        return;
      }

      try {

        const response = await api.get("/seguridad/mis-permisos");
        setMenus(response.data);

      } catch (error) {

        console.error("Error cargando permisos", error);

      } finally {

        setLoading(false);

      }

    };

    cargarPermisos();

  }, []);

//  useEffect(() => {
//
//    const resize = () => {
//
//        if(window.innerWidth < 768){
//
//            setCollapsed(true);
//
//        }
//
//    };
//
//    resize();
//
//    window.addEventListener(
//        "resize",
//        resize
//    );
//
//    return () =>
//        window.removeEventListener(
//            "resize",
//            resize
//        );
//
//}, []);

  const tienePermiso = (ruta) => {

    if (!menus || menus.length === 0) return false;

    const modulo = menus.find(m =>
      m.ruta?.toLowerCase() === ruta.toLowerCase()
    );

    if (!modulo) return false;

    return modulo.puedeVer;

  };

  if (loading) return null;

  return (
    
    <>
    
        {mobileOpen && window.innerWidth < 768 && (

            <div
                className="sidebar-overlay"
                onClick={() =>
                    setMobileOpen(false)
                }
            />

        )}

        <div
            className={`
                sidebar
                ${collapsed ? "collapsed" : ""}
                ${mobileOpen ? "mobile-open" : ""}
            `}
        >

            <div className="sidebar-header">

                <NavLink to="/dashboard" className="sidebar-brand" title="Ocaso ERP">
                    {collapsed ? (
                        <img src="/IconoOcaso2.ico" alt="Ocaso" className="sidebar-brand-icono" />
                    ) : (
                        <img src={logoOcaso} alt="Ocaso" className="sidebar-brand-logo" />
                    )}
                </NavLink>

              <button
                  type="button"
                  className="toggle-btn"
                  title={collapsed ? "Expandir menú" : "Contraer menú"}
                  aria-label={collapsed ? "Expandir menú" : "Contraer menú"}
                  onClick={() => {

                      if(window.innerWidth < 768){

                          setMobileOpen(false);

                      }
                      else{

                          setCollapsed(
                              !collapsed
                          );

                      }

                  }}
              >
                  <FaBars />
              </button>

            </div>

      <ul className="menu">

        {(tienePermiso("/dashboard") || tienePermiso("/calidad")) && !collapsed && (
          <li className="menu-section">Principal</li>
        )}

        {tienePermiso("/dashboard") && (
          <li>
            <NavLink to="/dashboard" className="menu-link" title="Dashboard">
              <FaTachometerAlt className="icon" />
              {!collapsed && "Dashboard"}
            </NavLink>
          </li>
        )}

        {tienePermiso("/calidad") && (

          <li className="menu-group">

            <div
              className={claseGrupo(grupoActivo.calidad)}
              title="Calidad"
              onClick={() => alternarGrupo(calidadOpen, setCalidadOpen)}
            >

              <div className="menu-title-left">

                <FaShieldAlt className="icon" />

                {!collapsed && <span>Calidad</span>}

              </div>

              {!collapsed && (
                <FaChevronDown
                  className={`arrow ${calidadOpen ? "open" : ""}`}
                />
              )}

            </div>

            {!collapsed && calidadOpen && (

              <ul className="submenu">

                <li>

                  <NavLink
                    to="/calidad"
                    end
                    className="menu-link"
                  >

                    <FaTachometerAlt className="icon" />
                    {!collapsed && "Inicio"}

                  </NavLink>

                </li>

                <li>

                  <NavLink
                    to="/calidad/iso"
                    className="menu-link"
                  >

                    <FaKey className="icon" />
                    {!collapsed && "ISO"}

                  </NavLink>

                </li>

                <li>

                  <NavLink
                    to="/calidad/oea"
                    className="menu-link"
                  >

                    <FaKey className="icon" />
                    {!collapsed && "OEA"}

                  </NavLink>

                </li>

              </ul>

            )}

          </li>

        )}

        {(tienePermiso("/clientes") || tienePermiso("/ventas") ||
          tienePermiso("/clientes/inactivos") || tienePermiso("/reportes/clientes-documentos") ||
          tienePermiso("/altas/documentos")) && !collapsed && (
          <li className="menu-section">Comercial</li>
        )}

        {tienePermiso("/clientes") && (
          <li>
            <NavLink to="/clientes" end className="menu-link" title="Clientes">
              <FaUsers className="icon" />
              {!collapsed && "Clientes"}
            </NavLink>
          </li>
        )}

        {tienePermiso("/ventas") && (

          <li className="menu-group">

            <div
              className={claseGrupo(grupoActivo.ventas)}
              title="Ventas"
              onClick={() => alternarGrupo(ventasOpen, setVentasOpen)}
            >

              <div className="menu-title-left">

                <FaChartLine className="icon" />

                {!collapsed && <span>Ventas</span>}

              </div>

              {!collapsed && (
                <FaChevronDown
                  className={`arrow ${ventasOpen ? "open" : ""}`}
                />
              )}

            </div>

            {!collapsed && ventasOpen && (

              <ul className="submenu">
                      {tienePermiso("/ventas/DashboardVentas") && (
                        <li>
                          <NavLink to="/ventas/DashboardVentas" end className="menu-link">
                            <FaTachometerAlt className="icon" />
                            {!collapsed && "Dashboard"}
                          </NavLink>
                        </li>
                      )}

                     {tienePermiso("/prospectos") && (
                        <li>
                          <NavLink to="/prospectos" end className="menu-link">
                            <FaUserPlus className="icon" />
                            {!collapsed && "Tareas"}
                          </NavLink>
                        </li>
                      )}
                      
                       {tienePermiso("/ventas/cotizador") && (
                        <li>
                          <NavLink to="/cotizador" end className="menu-link">
                            <FaFileInvoiceDollar className="icon" />
                            {!collapsed && "Cotizador"}
                          </NavLink>
                        </li>
                      )}

              </ul>

            )}

          </li>

        )}

        {/**Sección de altas**/}
        {tienePermiso("/altas/documentos") && (

          <li className="menu-group">

            <div
              className={claseGrupo(grupoActivo.altas)}
              title="Altas"
              onClick={() => alternarGrupo(altasSeccionOpen, setAltasSeccionOpen)}
            >

              <div className="menu-title-left">

                <FaUserPlus className="icon" />

                {!collapsed && <span>Altas</span>}

              </div>

              {!collapsed && (
                <FaChevronDown
                  className={`arrow ${altasSeccionOpen ? "open" : ""}`}
                />
              )}

            </div>

            {!collapsed && altasSeccionOpen && (

              <ul className="submenu">

                <li>

                  <NavLink
                    to="/altas/documentos"
                    className="menu-link"
                  >

                    <FaFileAlt className="icon" />
                    {!collapsed && "Documentos Altas"}

                  </NavLink>

                </li>

              </ul>

            )}

          </li>

        )}
        {/**Fin de sección de altas**/}

        {tienePermiso("/clientes/inactivos") && (
          <li>
            <NavLink to="/clientes/inactivos" className="menu-link" title="Clientes Inactivos">
              <FaUserSlash className="icon" />
              {!collapsed && "Clientes Inactivos"}
            </NavLink>
          </li>
        )}

        {(tienePermiso("/reportes/clientes-documentos") || tienePermiso("/reportes/prospeccion")) && (

          <li className="menu-group">

            <div
              className={claseGrupo(grupoActivo.reportes)}
              title="Reportes"
              onClick={() => alternarGrupo(reportesOpen, setReportesOpen)}
            >

              <div className="menu-title-left">

                <FaFileAlt className="icon" />

                {!collapsed && <span>Reportes</span>}

              </div>

              {!collapsed && (
                <FaChevronDown
                  className={`arrow ${reportesOpen ? "open" : ""}`}
                />
              )}

            </div>

            {!collapsed && reportesOpen && (

              <ul className="submenu">

                {/* Reportes de Ventas */}
                {tienePermiso("/reportes/prospeccion") && (
                <li
                  className={`submenu-grupo ${reportesVentasOpen ? "abierto" : ""} ${enRuta("/reportes/prospeccion") ? "con-activo" : ""}`}
                  role="button"
                  aria-expanded={reportesVentasOpen}
                  onClick={() => setReportesVentasOpen(!reportesVentasOpen)}
                >
                  <span className="submenu-grupo-texto">
                    <FaChartLine className="icon" />
                    Ventas
                  </span>
                  <FaChevronDown className={`arrow ${reportesVentasOpen ? "open" : ""}`} />
                </li>
                )}

                {tienePermiso("/reportes/prospeccion") && reportesVentasOpen && (
                  <ul className="submenu">
                    <li>
                      <NavLink to="/reportes/prospeccion" className="menu-link">
                        Prospección y clientes
                      </NavLink>
                    </li>
                  </ul>
                )}

                {/* Reportes de Altas */}
                {tienePermiso("/reportes/clientes-documentos") && (
                <li
                  className={`submenu-grupo ${altasOpen ? "abierto" : ""} ${enRuta("/reportes/clientes-documentos", "/reportes/movimientos") ? "con-activo" : ""}`}
                  role="button"
                  aria-expanded={altasOpen}
                  onClick={() => setAltasOpen(!altasOpen)}
                >
                  <span className="submenu-grupo-texto">
                    <FaUserPlus className="icon" />
                    Altas
                  </span>
                  <FaChevronDown className={`arrow ${altasOpen ? "open" : ""}`} />
                </li>
                )}

                {tienePermiso("/reportes/clientes-documentos") && altasOpen && (

                  <ul className="submenu">

                    <li>

                      <NavLink
                        to="/reportes/clientes-documentos"
                        className="menu-link"
                      >
                        Clientes y Documentos
                      </NavLink>

                    </li>
                    <li>

                      <NavLink
                        to="/reportes/movimientos"
                        className="menu-link"
                      >
                        Movimientos de Clientes
                      </NavLink>

                    </li>

                  </ul>

                )}

              </ul>

            )}

          </li>

        )}

        {/**Sección de compras**/}
        {(tienePermiso("/compras/dashboard") || tienePermiso("/compras/nueva") || tienePermiso("/compras/mis-requisiciones") || tienePermiso("/compras/proveedores")
        ) && !collapsed && (
          <li className="menu-section">Operación</li>
        )}

        {(tienePermiso("/compras/dashboard") || tienePermiso("/compras/nueva") || tienePermiso("/compras/mis-requisiciones") || tienePermiso("/compras/proveedores")
        )
        && (

        <li className="menu-group">

            <div
                className={claseGrupo(grupoActivo.compras)}
                title="Compras"
                onClick={() =>
                    alternarGrupo(comprasOpen, setComprasOpen)
                }
            >

                <div className="menu-title-left">

                    <FaShoppingCart className="icon" />

                    {!collapsed &&
                        <span>Compras</span>
                    }

                </div>

                {!collapsed && (

                    <FaChevronDown
                        className={`arrow ${
                            comprasOpen
                            ? "open"
                            : ""
                        }`}
                    />

                )}

            </div>

            {comprasOpen && !collapsed && (

                <ul className="submenu">

                    {tienePermiso(
                        "/compras/dashboard"
                    ) && (

                        <li>

                            <NavLink
                                to="/compras/dashboard"
                                className="menu-link"
                            >

                                <FaTachometerAlt
                                    className="icon"
                                />

                                {!collapsed &&
                                    "Dashboard"
                                }

                            </NavLink>

                        </li>

                    )}
                    
                    {tienePermiso(
                        "/compras/aprobaciones"
                    ) && (

                        <li>

                            <NavLink
                                to="/compras/aprobaciones"
                                className="menu-link"
                            >

                                <FaClipboardCheck
                                    className="icon"
                                />

                                {!collapsed &&
                                    "Aprobaciones"
                                }

                            </NavLink>

                        </li>

                    )}

                    {tienePermiso(
                        "/compras/pendientes"
                    ) && (

                        <li>

                            <NavLink
                                to="/compras/pendientes"
                                className="menu-link"
                            >

                                <FaClipboardList
                                    className="icon"
                                />

                                {!collapsed &&
                                    "Requisiciones pendientes"
                                }

                            </NavLink>

                        </li>

                    )}

                    {tienePermiso(
                        "/compras/nueva"
                    ) && (

                        <li>

                            <NavLink
                                to="/compras/nueva"
                                className="menu-link"
                            >

                                <FaFileAlt
                                    className="icon"
                                />

                                {!collapsed &&
                                    "Nueva requisición"
                                }

                            </NavLink>

                        </li>

                    )}

                    {tienePermiso(
                        "/compras/mis-requisiciones"
                    ) && (

                        <li>

                            <NavLink
                                to="/compras/mis-requisiciones"
                                className="menu-link"
                            >

                                <FaUsers
                                    className="icon"
                                />

                                {!collapsed &&
                                    "Mis requisiciones"
                                }

                            </NavLink>

                        </li>

                    )}

                    {tienePermiso(
                        "/compras/proveedores"
                    ) && (

                        <li>

                            <NavLink
                                to="/compras/proveedores"
                                className="menu-link"
                            >

                                <FaTruck
                                    className="icon"
                                />

                                {!collapsed &&
                                    "Proveedores"
                                }

                            </NavLink>

                        </li>

                    )}

                </ul>

            )}

        </li>

        )}  


        {/**Fin de sección de compras**/}

        {/**Sección de seguridad**/}
        {(tienePermiso("/seguridad/visitantes") || tienePermiso("/seguridad/paqueteria") || tienePermiso("/seguridad/paqueteria/recepcion") || tienePermiso("/seguridad/guardias") || tienePermiso("/seguridad/bitacora-empleados")
        ) && !collapsed && (
          <li className="menu-section">Seguridad</li>
        )}

        {(tienePermiso("/seguridad/visitantes") 
        || tienePermiso("/seguridad/paqueteria") 
        || tienePermiso("/seguridad/paqueteria/recepcion") 
        || tienePermiso("/seguridad/guardias")
        || tienePermiso("/seguridad/bitacora-empleados")
        ) && (

            <li className="menu-group">

                <div
                    className={claseGrupo(grupoActivo.seguridad)}
                    title="Seguridad"
                    onClick={() =>
                        alternarGrupo(seguridadOpen, setSeguridadOpen)
                    }
                >
                    <div className="menu-title-left">
                        <FaUserShield className="icon" />
                        {!collapsed && <span>Seguridad</span>}
                    </div>

                    {!collapsed && (
                        <FaChevronDown
                            className={`arrow ${seguridadOpen ? "open" : ""}`}
                        />
                    )}
                </div>

                {!collapsed && seguridadOpen && (
                    <ul className="submenu">

                        {tienePermiso("/seguridad/visitantes") && (
                            <li>
                                <NavLink
                                    to="/seguridad/visitantes"
                                    className="menu-link"
                                >
                                    <FaUserFriends className="icon" />
                                    Visitantes
                                </NavLink>
                            </li>
                        )}

                        {tienePermiso("/seguridad/paqueteria") && (
                            <li>
                                <NavLink
                                    to="/seguridad/paqueteria"
                                    end
                                    className="menu-link"
                                >
                                    <FaBoxOpen className="icon" />
                                    Control de paquetería
                                </NavLink>
                            </li>
                        )}

                        {tienePermiso("/seguridad/paqueteria/recepcion") && (
                            <li>
                                <NavLink
                                    to="/seguridad/paqueteria/recepcion"
                                    className="menu-link"
                                >
                                    <FaBoxOpen className="icon" />
                                    Recepción de paquetes
                                </NavLink>
                            </li>
                        )}

                        {tienePermiso("/seguridad/guardias") && (
                          <li>
                              <NavLink
                                  to="/seguridad/guardias"
                                  className="menu-link"
                              >
                                  <FaUserShield className="icon" />
                                  Guardias
                              </NavLink>
                          </li>
                        )}

                        {tienePermiso("/seguridad/bitacora-empleados") && (
                          <li>
                              <NavLink
                                  to="/seguridad/bitacora-empleados"
                                  className="menu-link"
                              >
                                  <FaClipboardList className="icon" />
                                  Bitácora de empleados
                              </NavLink>
                          </li>
                        )}
                    </ul>
                )}

            </li>
        )}
        {/**Fin de sección de seguridad**/}

        {(tienePermiso("/catalogos/documentos") ||
          tienePermiso("/catalogos/empresas") ||
          tienePermiso("/catalogos/ejecutivos") ||
          tienePermiso("/catalogos/agentes-aduanales") ||
          tienePermiso("/catalogos/aduanas") ||
          tienePermiso("/admin/usuarios")) && !collapsed && (
          <li className="menu-section">Configuración</li>
        )}

        {(tienePermiso("/catalogos/documentos") ||
          tienePermiso("/catalogos/empresas") ||
          tienePermiso("/catalogos/ejecutivos") ||
          tienePermiso("/catalogos/agentes-aduanales") ||
          tienePermiso("/catalogos/aduanas")) && (

            <li className="menu-group">

              <div
                className={claseGrupo(grupoActivo.catalogos)}
                title="Catálogos"
                onClick={() => alternarGrupo(catalogosOpen, setCatalogosOpen)}
              >

                <div className="menu-title-left">

                  <FaCogs className="icon" />

                  {!collapsed && <span>Catálogos</span>}

                </div>

                {!collapsed && (
                  <FaChevronDown
                    className={`arrow ${catalogosOpen ? "open" : ""}`}
                  />
                )}

              </div>

              {catalogosOpen && !collapsed && (

                <ul className="submenu">

                  {tienePermiso("/catalogos/documentos") && (

                    <li>

                      <NavLink to="/catalogos/documentos" className="menu-link">

                        <FaFileAlt className="icon" />
                        {!collapsed && "Documentos"}

                      </NavLink>

                    </li>

                  )}

                  {tienePermiso("/catalogos/empresas") && (

                    <li>

                      <NavLink to="/catalogos/empresas" className="menu-link">

                        <FaBuilding className="icon" />
                        {!collapsed && "Empresas"}

                      </NavLink>

                    </li>

                  )}

                  {tienePermiso("/catalogos/agentes-aduanales") && (

                    <li>

                      <NavLink to="/catalogos/agentes-aduanales" className="menu-link">

                        <FaIdBadge className="icon" />
                        {!collapsed && "Agentes aduanales"}

                      </NavLink>

                    </li>

                  )}

                  {tienePermiso("/catalogos/aduanas") && (

                    <li>

                      <NavLink to="/catalogos/aduanas" className="menu-link">

                        <FaWarehouse className="icon" />
                        {!collapsed && "Aduanas"}

                      </NavLink>

                    </li>

                  )}

                  {tienePermiso("/catalogos/ejecutivos") && (

                    <li>

                      <NavLink to="/catalogos/ejecutivos" className="menu-link">

                        <FaUserTie className="icon" />
                        {!collapsed && "Ejecutivos"}

                      </NavLink>

                    </li>

                  )}

                  {tienePermiso("/catalogos/ejecutivosVentas") && (

                    <li>

                      <NavLink to="/catalogos/ventas" className="menu-link">

                        <FaUserTag className="icon" />
                        {!collapsed && "Ejecutivos de Altas"}

                      </NavLink>

                    </li>

                  )}

                  {/* se agrego catalogo de ventas para prospectos */}
                  {tienePermiso("/catalogos/ejecutivosVentasProspectos") && (

                    <li>

                      <NavLink to="/catalogos/ventasProspectos" className="menu-link">

                        <FaUserTag className="icon" />
                        {!collapsed && "Ejecutivos de Ventas"}

                      </NavLink>

                    </li>

                  )}

                  {/* NUEVA OPCION */}
                  {tienePermiso("/catalogos/reasignar-clientes") && (

                    <li>

                      <NavLink to="/catalogos/reasignar-clientes" className="menu-link">

                        <FaExchangeAlt className="icon" />
                        {!collapsed && "Reasignar clientes"}

                      </NavLink>

                    </li>

                  )}

                </ul>

              )}

            </li>

          )}

        {tienePermiso("/admin/usuarios") && (

          <li className="menu-group">

            <div
              className={claseGrupo(grupoActivo.admin)}
              title="Administrador"
              onClick={() => alternarGrupo(adminOpen, setAdminOpen)}
            >

              <div className="menu-title-left">

                <FaUserCog className="icon" />

                {!collapsed && <span>Administrador</span>}

              </div>

              {!collapsed && (
                <FaChevronDown
                  className={`arrow ${adminOpen ? "open" : ""}`}
                />
              )}

            </div>

            {adminOpen && !collapsed && (

              <ul className="submenu">

                <li>

                  <NavLink
                    to="/admin/usuarios"
                    className="menu-link"
                  >

                    <FaUsers className="icon" />
                    {!collapsed && "Usuarios"}

                  </NavLink>

                </li>

              </ul>

            )}

          </li>

        )}

      </ul>

      {!collapsed && (
        <div className="sidebar-footer">
          <span className="sidebar-footer-punto" />
          Ocaso ERP · {new Date().getFullYear()}
        </div>
      )}

    </div>

    </>


  );

}

export default Sidebar;