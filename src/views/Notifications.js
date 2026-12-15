import React, { useState } from "react";
import { makeStyles } from "@mui/styles";
import Card from "components/Card/Card.js";
import CardHeader from "components/Card/CardHeader.js";
import CardBody from "components/Card/CardBody.js";
import Button from "components/CustomButtons/Button.js";
import Snackbar from "@mui/material/Snackbar";
import Alert from "@mui/material/Alert";
import CircularProgress from "@mui/material/CircularProgress";
import Chip from "@mui/material/Chip";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";
import IconButton from "@mui/material/IconButton";
import DeleteIcon from "@mui/icons-material/Delete";
import DoneIcon from "@mui/icons-material/Done";
import NotificationsIcon from "@mui/icons-material/Notifications";
import { useUser, useFirestore } from "reactfire";
import { doc, updateDoc, deleteDoc, serverTimestamp } from "firebase/firestore";
import {
  colNotificaciones,
  useColeccion,
  formatearFecha,
} from "utils/datos.js";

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
  item: {
    display: "flex",
    alignItems: "flex-start",
    gap: "12px",
    padding: "14px 8px",
    borderBottom: "1px solid #f0f0f0",
  },
  itemNoLeida: {
    backgroundColor: "#f5faff",
  },
  itemContenido: { flex: 1 },
  filtros: {
    display: "flex",
    gap: "12px",
    marginBottom: "16px",
    flexWrap: "wrap",
  },
};
const useStyles = makeStyles(styles);

const TIPO_LABEL = {
  compartida: "Cámara compartida",
  evento: "Evento de IA",
  sistema: "Sistema",
  seguridad: "Seguridad",
};

export default function Notifications() {
  const classes = useStyles();
  const user = useUser();
  const db = useFirestore();
  const { docs: notificaciones, cargando } = useColeccion(
    user?.uid ? colNotificaciones(db, user.uid) : null
  );
  const [filtro, setFiltro] = useState("todas");
  const [snack, setSnack] = useState(null);

  const sinLeer = notificaciones.filter((n) => !n.leida).length;

  const filtradas = notificaciones
    .filter((n) => {
      if (filtro === "todas") return true;
      if (filtro === "sin-leer") return !n.leida;
      return n.tipo === filtro;
    })
    .sort((a, b) => {
      const ta = a.fecha?.toMillis?.() || 0;
      const tb = b.fecha?.toMillis?.() || 0;
      return tb - ta;
    });

  async function marcarLeida(n) {
    try {
      await updateDoc(doc(db, "users", user.uid, "notificaciones", n.id), {
        leida: true,
        leidaEn: serverTimestamp(),
      });
    } catch (err) {
      setSnack({ tipo: "error", msg: err.message || "No se pudo actualizar" });
    }
  }

  async function marcarTodas() {
    try {
      const pendientes = notificaciones.filter((n) => !n.leida);
      await Promise.all(
        pendientes.map((n) =>
          updateDoc(doc(db, "users", user.uid, "notificaciones", n.id), {
            leida: true,
            leidaEn: serverTimestamp(),
          })
        )
      );
    } catch (err) {
      setSnack({ tipo: "error", msg: err.message || "No se pudieron marcar" });
    }
  }

  async function borrar(n) {
    try {
      await deleteDoc(doc(db, "users", user.uid, "notificaciones", n.id));
    } catch (err) {
      setSnack({ tipo: "error", msg: err.message || "No se pudo eliminar" });
    }
  }

  return (
    <div>
      <Card>
        <CardHeader color="primary">
          <h4 className={classes.cardTitleWhite}>Notificaciones</h4>
          <p className={classes.cardCategoryWhite}>
            {sinLeer} sin leer · se generan desde acciones y desde el backend de cámaras
          </p>
        </CardHeader>
        <CardBody>
          <div className={classes.filtros}>
            <TextField
              select
              label="Filtrar"
              value={filtro}
              onChange={(e) => setFiltro(e.target.value)}
              style={{ minWidth: 180 }}
              size="small"
            >
              <MenuItem value="todas">Todas</MenuItem>
              <MenuItem value="sin-leer">Sin leer</MenuItem>
              <MenuItem value="compartida">Cámaras compartidas</MenuItem>
              <MenuItem value="evento">Eventos de IA</MenuItem>
              <MenuItem value="sistema">Sistema</MenuItem>
              <MenuItem value="seguridad">Seguridad</MenuItem>
            </TextField>
            <Button color="primary" size="sm" onClick={marcarTodas} disabled={sinLeer === 0}>
              Marcar todas como leídas
            </Button>
          </div>

          {cargando && <CircularProgress size={24} />}
          {!cargando && filtradas.length === 0 && (
            <p>No hay notificaciones{filtro !== "todas" ? " con este filtro" : ""}.</p>
          )}
          {filtradas.map((n) => (
            <div
              key={n.id}
              className={`${classes.item} ${!n.leida ? classes.itemNoLeida : ""}`}
            >
              <NotificationsIcon color={n.leida ? "disabled" : "primary"} />
              <div className={classes.itemContenido}>
                <strong>{n.titulo || "Notificación"}</strong>{" "}
                <Chip
                  size="small"
                  label={TIPO_LABEL[n.tipo] || n.tipo || "sistema"}
                  color={n.leida ? "default" : "primary"}
                  variant="outlined"
                />
                <p style={{ margin: "4px 0 0" }}>{n.mensaje}</p>
                {n.camaraNombre && <p style={{ margin: "2px 0 0", fontSize: 12, color: "#888" }}>Cámara: {n.camaraNombre}</p>}
                <small style={{ color: "#999" }}>{formatearFecha(n.fecha)}</small>
              </div>
              {!n.leida && (
                <IconButton size="small" title="Marcar como leída" onClick={() => marcarLeida(n)}>
                  <DoneIcon fontSize="small" />
                </IconButton>
              )}
              <IconButton size="small" title="Eliminar" onClick={() => borrar(n)}>
                <DeleteIcon fontSize="small" />
              </IconButton>
            </div>
          ))}
        </CardBody>
      </Card>

      <Snackbar open={!!snack} autoHideDuration={4000} onClose={() => setSnack(null)}>
        <Alert severity={snack?.tipo || "info"} onClose={() => setSnack(null)}>
          {snack?.msg}
        </Alert>
      </Snackbar>
    </div>
  );
}
