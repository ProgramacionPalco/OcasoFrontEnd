import React from "react";
import ReactDOM from "react-dom/client";
import { StyleSheetManager } from "styled-components";
import isPropValid from "@emotion/is-prop-valid";
import App from "./App";
import { AuthProvider } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext";
import "./styles/layout.css";
import 'bootstrap/dist/css/bootstrap.min.css';
import "./styles/dark.css";
import "./styles/responsive.css";

// styled-components 6 ya no filtra las props que no son de HTML.
// react-data-table-component le pasa minWidth, width, grow, right, etc.,
// y React las marca como error en consola. Aquí solo dejamos pasar al
// DOM los atributos válidos (los componentes de React reciben todo).
const filtrarProps = (prop, elemento) =>
  typeof elemento !== "string" || isPropValid(prop);

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <StyleSheetManager shouldForwardProp={filtrarProps}>
      <ThemeProvider>
        <AuthProvider>
          <App />
        </AuthProvider>
      </ThemeProvider>
    </StyleSheetManager>
  </React.StrictMode>
);
