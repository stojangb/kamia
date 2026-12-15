import React, { useMemo, useState } from "react";
import { makeStyles } from "@mui/styles";
import Card from "components/Card/Card.js";
import CardHeader from "components/Card/CardHeader.js";
import CardBody from "components/Card/CardBody.js";
import Table from "components/Table/Table.js";
import TextField from "@mui/material/TextField";
import MenuItem from "@mui/material/MenuItem";
import CircularProgress from "@mui/material/CircularProgress";
import Alert from "@mui/material/Alert";
import { useUser, useFirestore } from "reactfire";
import { collection, query, orderBy, limit } from "firebase/firestore";
import { colCamaras, colEventos, useColeccion, formatearFecha } from "utils/datos.js";

const styles = {
  cardCategoryWhite: {
    color: "rgba(255,255,255,.62)",
    margin: "0",
    fontSize: "14px",
  },
  cardTitleWhite: {
    color: "#FFFFFF",
    marginTop: "0px",
    minHeight: "auto",
    fontWeight: "300",
    fontFamily: "'Roboto', 'Helvetica', 'Arial', sans-serif",
    marginBottom: "3px",
    textDecoration: "none",
  },
  filtros: {
    display: "flex",
    gap: "12px",
    marginBottom: "16px",
    flexWrap: "wrap",
  },
};
const useStyles = makeStyles(styles);

export default function Datos() {
  const classes = useStyles();
  const user = useUser();
  const db = useFirestore();

  const { docs: camaras } = useColeccion(user?.uid ? colCamaras(db, user.uid) : null);
  const eventosRef = user?.uid
    ? query(colEventos(db, user.uid), orderBy("fecha", "desc"), limit(200))
    : null;
  const { docs: eventos, cargando, error } = useColeccion(eventosRef);

  const [camaraFiltro, setCamaraFiltro] = useState("todas");
  const [claseFiltro, setClaseFiltro] = useState("");

  const clases = useMemo(
    () => Array.from(new Set(eventos.map((e) => e.clase).filter(Boolean))).sort(),
    [eventos]
  );

  const filtrados = eventos.filter((e) => {
    if (camaraFiltro !== "todas" && e.camaraId !== camaraFiltro) return false;
    if (claseFiltro && e.clase !== claseFiltro) return false;
    return true;
  });

  const filas = filtrados.map((e) => [
    formatearFecha(e.fecha),
    e.camaraNombre || e.camaraId || "—",
    e.clase || e.tipo || "—",
    e.confianza != null ? `${Math.round(e.confianza * 100)}%` : "—",
  ]);

  return (
    <div>
      <Card>
        <CardHeader color="primary">
          <h4 className={classes.cardTitleWhite}>Datos — detecciones de IA</h4>
          <p className={classes.cardCategoryWhite}>
            Eventos generados por el pipeline de reconocimiento ( Firestore: users/uid/eventos ).
          </p>
        </CardHeader>
        <CardBody>
          <div className={classes.filtros}>
            <TextField
              select
              label="Cámara"
              value={camaraFiltro}
              onChange={(e) => setCamaraFiltro(e.target.value)}
              size="small"
              style={{ minWidth: 180 }}
            >
              <MenuItem value="todas">Todas</MenuItem>
              {camaras.map((c) => (
                <MenuItem key={c.id} value={c.id}>
                  {c.nombre}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              label="Clase detectada"
              value={claseFiltro}
              onChange={(e) => setClaseFiltro(e.target.value)}
              size="small"
              style={{ minWidth: 180 }}
            >
              <MenuItem value="">Todas</MenuItem>
              {clases.map((cl) => (
                <MenuItem key={cl} value={cl}>
                  {cl}
                </MenuItem>
              ))}
            </TextField>
          </div>

          {cargando && <CircularProgress size={24} />}
          {error && <Alert severity="error">Sin permiso para leer eventos: {error.message}</Alert>}
          {!cargando && !error && filas.length === 0 && (
            <Alert severity="info">
              No hay eventos registrados todavía. Se poblarán cuando el backend de
              cámaras/IA envíe detecciones a Firestore.
            </Alert>
          )}
          {filas.length > 0 && (
            <Table
              tableHeaderColor="primary"
              tableHead={["Fecha", "Cámara", "Clase", "Confianza"]}
              tableData={filas}
            />
          )}
        </CardBody>
      </Card>
    </div>
  );
}
