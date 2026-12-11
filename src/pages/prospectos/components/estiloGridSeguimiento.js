// Estilo de las tablas (DataGrid) del seguimiento del prospecto, alineado al tema claro/oscuro
export const estiloGridSeguimiento = {
  border: "1px solid var(--bs-border-color-translucent)",
  borderRadius: "12px",
  backgroundColor: "var(--bs-body-bg)",
  color: "var(--bs-body-color)",
  fontSize: 14,
  "& .MuiDataGrid-columnHeaders, & .MuiDataGrid-columnHeader": {
    backgroundColor: "var(--bs-tertiary-bg)",
  },
  "& .MuiDataGrid-columnHeaderTitle": {
    fontWeight: 700,
    fontSize: 12,
    textTransform: "uppercase",
    letterSpacing: ".04em",
    color: "var(--bs-secondary-color)",
  },
  "& .MuiDataGrid-cell": {
    borderColor: "var(--bs-border-color-translucent)",
    display: "flex",
    alignItems: "center",
  },
  "& .MuiDataGrid-row:hover": {
    backgroundColor: "var(--bs-tertiary-bg)",
  },
  "& .MuiDataGrid-footerContainer": {
    borderColor: "var(--bs-border-color-translucent)",
  },
  "& .MuiTablePagination-root, & .MuiDataGrid-overlay": {
    color: "var(--bs-secondary-color)",
  },
  "& .MuiDataGrid-overlay": {
    backgroundColor: "transparent",
  },
};
