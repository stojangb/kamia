import React, { useState } from "react";
import { makeStyles } from "@mui/styles";
import GridItem from "components/Grid/GridItem.js";
import GridContainer from "components/Grid/GridContainer.js";
import Button from "components/CustomButtons/Button.js";
import Card from "components/Card/Card.js";
import CardHeader from "components/Card/CardHeader.js";
import CardBody from "components/Card/CardBody.js";
import TextField from "@mui/material/TextField";
import Snackbar from "@mui/material/Snackbar";
import Alert from "@mui/material/Alert";
import CircularProgress from "@mui/material/CircularProgress";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import { useNavigate } from "react-router-dom";
import { useUser, useFirestore } from "reactfire";
import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
} from "firebase/firestore";
import { useColeccion, colCamaras, esDireccionValida } from "utils/datos.js";
import { encryptSecret } from "utils/crypto.js";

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
  form: {
    display: "flex",
    flexDirection: "column",
    gap: "12px",
    maxWidth: "420px",
  },
  camaraItem: {
    border: "1px solid #eee",
    borderRadius: "8px",
    padding: "16px",
    marginBottom: "12px",
  },
};
const useStyles = makeStyles(styles);

const vacia = {
  ip: "",
  nombre: "",
  ubicacion: "",
  usuario: "",
  contra: "",
  lat: "",
  lng: "",
};

export default function MisCamaras() {
  const classes = useStyles();
  const user = useUser();
  const db = useFirestore();
  const navigate = useNavigate();
  const { docs: camaras, cargando } = useColeccion(
    user?.uid ? colCamaras(db, user.uid) : null
  );

  const [form, setForm] = useState(vacia);
  const [editandoId, setEditandoId] = useState(null);
  const [errores, setErrores] = useState({});
  const [guardando, setGuardando] = useState(false);
  const [snack, setSnack] = useState(null);
  const [confirmarBorrar, setConfirmarBorrar] = useState(null);

  const set = (campo) => (e) => setForm({ ...form, [campo]: e.target.value });

  function validar() {
    const errs = {};
    if (!form.nombre.trim()) errs.nombre = "Requerido";
    if (!esDireccionValida(form.ip)) errs.ip = "IP o URL de stream inválida";
    if (form.lat && isNaN(Number(form.lat))) errs.lat = "Debe ser un número";
    if (form.lng && isNaN(Number(form.lng))) errs.lng = "Debe ser un número";
    setErrores(errs);
    return Object.keys(errs).length === 0;
  }

  async function onSubmit(e) {
    e.preventDefault();
    if (!validar()) return;
    setGuardando(true);
    try {
      const passCifrado = form.contra ? await encryptSecret(form.contra) : null;
      const base = {
        nombre: form.nombre.trim(),
        ip: form.ip.trim(),
        ubicacion: form.ubicacion.trim(),
        usuario: form.usuario.trim(),
        tipoStream: /^rtsp:\/\//i.test(form.ip) ? "rtsp" : "http",
        geo:
          form.lat && form.lng
            ? { lat: Number(form.lat), lng: Number(form.lng) }
            : null,
        actualizadaEn: serverTimestamp(),
      };
      if (editandoId) {
        const datos = { ...base };
        if (passCifrado) {
          datos["credenciales.passCifrado"] = passCifrado;
        }
        await updateDoc(doc(db, "users", user.uid, "camaras", editandoId), datos);
        setSnack({ tipo: "success", msg: "Cámara actualizada" });
      } else {
        await addDoc(colCamaras(db, user.uid), {
          ...base,
          creadaEn: serverTimestamp(),
          compartidaCon: [],
          credenciales: {
            usuario: form.usuario.trim(),
            passCifrado,
          },
        });
        setSnack({ tipo: "success", msg: "Cámara agregada" });
      }
      setForm(vacia);
      setEditandoId(null);
    } catch (err) {
      setSnack({ tipo: "error", msg: err.message || "No se pudo guardar" });
    } finally {
      setGuardando(false);
    }
  }

  function editar(camara) {
    setEditandoId(camara.id);
    setForm({
      ip: camara.ip || "",
      nombre: camara.nombre || "",
      ubicacion: camara.ubicacion || "",
      usuario: camara.credenciales?.usuario || "",
      contra: "",
      lat: camara.geo?.lat != null ? String(camara.geo.lat) : "",
      lng: camara.geo?.lng != null ? String(camara.geo.lng) : "",
    });
    setErrores({});
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelarEdicion() {
    setEditandoId(null);
    setForm(vacia);
    setErrores({});
  }

  async function borrarCamara() {
    const id = confirmarBorrar;
    setConfirmarBorrar(null);
    if (!id) return;
    try {
      await deleteDoc(doc(db, "users", user.uid, "camaras", id));
      setSnack({ tipo: "success", msg: "Cámara eliminada" });
      if (editandoId === id) cancelarEdicion();
    } catch (err) {
      setSnack({ tipo: "error", msg: err.message || "No se pudo eliminar" });
    }
  }

  return (
    <div>
      <Card>
        <CardHeader color="primary">
          <h4 className={classes.cardTitleWhite}>
            {editandoId ? "Editar cámara" : "Agregar cámaras"}
          </h4>
          <p className={classes.cardCategoryWhite}>
            La contraseña se cifra en este navegador; esto no protege frente a alguien con acceso a él.
          </p>
        </CardHeader>
        <CardBody>
          <form onSubmit={onSubmit} noValidate autoComplete="off" className={classes.form}>
            <TextField
              label="Nombre"
              value={form.nombre}
              onChange={set("nombre")}
              error={!!errores.nombre}
              helperText={errores.nombre}
              required
            />
            <TextField
              label="IP o URL del stream"
              placeholder="192.168.1.10 o rtsp://..."
              value={form.ip}
              onChange={set("ip")}
              error={!!errores.ip}
              helperText={errores.ip}
              required
            />
            <TextField label="Ubicación" value={form.ubicacion} onChange={set("ubicacion")} />
            <TextField label="Usuario" value={form.usuario} onChange={set("usuario")} autoComplete="off" />
            <TextField
              label={editandoId ? "Nueva contraseña (opcional)" : "Contraseña"}
              type="password"
              value={form.contra}
              onChange={set("contra")}
              autoComplete="new-password"
            />
            <GridContainer>
              <GridItem xs={6}>
                <TextField label="Latitud" value={form.lat} onChange={set("lat")} error={!!errores.lat} helperText={errores.lat} />
              </GridItem>
              <GridItem xs={6}>
                <TextField label="Longitud" value={form.lng} onChange={set("lng")} error={!!errores.lng} helperText={errores.lng} />
              </GridItem>
            </GridContainer>
            <div>
              <Button type="submit" color="primary" disabled={guardando}>
                {guardando ? <CircularProgress size={18} color="inherit" /> : editandoId ? "Guardar cambios" : "Agregar cámara"}
              </Button>
              {editandoId && (
                <Button color="transparent" onClick={cancelarEdicion}>
                  Cancelar
                </Button>
              )}
            </div>
          </form>
        </CardBody>
      </Card>

      <Card>
        <CardHeader color="info">
          <h4 className={classes.cardTitleWhite}>Mis cámaras ({camaras.length})</h4>
        </CardHeader>
        <CardBody>
          {cargando && <CircularProgress size={24} />}
          {!cargando && camaras.length === 0 && (
            <p>No has agregado cámaras todavía.</p>
          )}
          {camaras.map((camara) => (
            <div key={camara.id} className={classes.camaraItem}>
              <h4>{camara.nombre}</h4>
              <p>
                <strong>IP/Stream:</strong> {camara.ip} · <strong>Ubicación:</strong>{" "}
                {camara.ubicacion || "—"}
                {camara.geo ? ` · (${camara.geo.lat}, ${camara.geo.lng})` : ""}
              </p>
              <Button color="primary" size="sm" onClick={() => navigate(`/admin/camara/${camara.id}`)}>
                Ver cámara
              </Button>
              <Button color="info" size="sm" onClick={() => navigate(`/admin/compartir/${camara.id}`)}>
                Compartir
              </Button>
              <Button color="primary" size="sm" onClick={() => editar(camara)}>
                Editar
              </Button>
              <Button color="danger" size="sm" onClick={() => setConfirmarBorrar(camara.id)}>
                Borrar
              </Button>
            </div>
          ))}
        </CardBody>
      </Card>

      <Dialog open={!!confirmarBorrar} onClose={() => setConfirmarBorrar(null)}>
        <DialogTitle>¿Eliminar esta cámara?</DialogTitle>
        <DialogContent>Esta acción no se puede deshacer.</DialogContent>
        <DialogActions>
          <Button color="transparent" onClick={() => setConfirmarBorrar(null)}>
            Cancelar
          </Button>
          <Button color="danger" onClick={borrarCamara}>
            Eliminar
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar open={!!snack} autoHideDuration={4000} onClose={() => setSnack(null)}>
        <Alert severity={snack?.tipo || "info"} onClose={() => setSnack(null)}>
          {snack?.msg}
        </Alert>
      </Snackbar>
    </div>
  );
}
