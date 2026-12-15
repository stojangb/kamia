import React, { useState, useEffect } from "react";
import { makeStyles } from "@mui/styles";
import GridItem from "components/Grid/GridItem.js";
import GridContainer from "components/Grid/GridContainer.js";
import Button from "components/CustomButtons/Button.js";
import Card from "components/Card/Card.js";
import CardHeader from "components/Card/CardHeader.js";
import CardAvatar from "components/Card/CardAvatar.js";
import CardBody from "components/Card/CardBody.js";
import CardFooter from "components/Card/CardFooter.js";
import TextField from "@mui/material/TextField";
import Snackbar from "@mui/material/Snackbar";
import Alert from "@mui/material/Alert";
import CircularProgress from "@mui/material/CircularProgress";
import Avatar from "@mui/material/Avatar";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import Typography from "@mui/material/Typography";
import { useUser, useFirestore, useAuth } from "reactfire";
import {
  doc,
  setDoc,
  deleteDoc,
  getDocs,
  serverTimestamp,
} from "firebase/firestore";
import {
  sendPasswordResetEmail,
  updatePassword,
  reauthenticateWithCredential,
  EmailAuthProvider,
  deleteUser,
} from "firebase/auth";
import {
  getStorage,
  ref as storageRef,
  uploadBytes,
  getDownloadURL,
} from "firebase/storage";
import {
  docPerfil,
  colCamaras,
  colCompartidas,
  colEventos,
  colNotificaciones,
  colClips,
  usePerfil,
  registrarEmailUsuario,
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
  form: {
    display: "flex",
    flexDirection: "column",
    gap: "12px",
  },
};
const useStyles = makeStyles(styles);

const vacio = {
  nombre: "",
  apellido: "",
  telefono: "",
  ciudad: "",
  pais: "",
  codigopostal: "",
};

export default function UserProfile() {
  const classes = useStyles();
  const user = useUser();
  const auth = useAuth();
  const db = useFirestore();
  const { perfil } = usePerfil();

  const [form, setForm] = useState(vacio);
  const [snack, setSnack] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const [subiendoFoto, setSubiendoFoto] = useState(false);
  const [dialogoPassword, setDialogoPassword] = useState(false);
  const [dialogoEliminar, setDialogoEliminar] = useState(false);
  const [passActual, setPassActual] = useState("");
  const [passNueva, setPassNueva] = useState("");
  const [passEliminar, setPassEliminar] = useState("");

  useEffect(() => {
    if (perfil) {
      setForm({
        nombre: perfil.nombre || "",
        apellido: perfil.apellido || "",
        telefono: perfil.telefono || "",
        ciudad: perfil.ciudad || "",
        pais: perfil.pais || "",
        codigopostal: perfil.codigopostal || "",
      });
    }
  }, [perfil]);

  useEffect(() => {
    if (user?.uid && user?.email) {
      registrarEmailUsuario(db, user).catch(() => {});
    }
  }, [db, user?.uid, user?.email]);

  const set = (campo) => (e) => setForm({ ...form, [campo]: e.target.value });

  async function onSubmit(e) {
    e.preventDefault();
    if (!user?.uid) return;
    if (!form.nombre.trim()) {
      setSnack({ tipo: "error", msg: "El nombre es obligatorio" });
      return;
    }
    setGuardando(true);
    try {
      await setDoc(
        docPerfil(db, user.uid),
        {
          ...form,
          nombre: form.nombre.trim(),
          apellido: form.apellido.trim(),
          email: user.email,
          actualizadoEn: serverTimestamp(),
          creadaEn: serverTimestamp(),
        },
        { merge: true }
      );
      setSnack({ tipo: "success", msg: "Perfil guardado" });
    } catch (err) {
      setSnack({ tipo: "error", msg: err.message || "No se pudo guardar" });
    } finally {
      setGuardando(false);
    }
  }

  async function subirFoto(e) {
    const file = e.target.files?.[0];
    if (!file || !user?.uid) return;
    if (file.size > 5 * 1024 * 1024) {
      setSnack({ tipo: "error", msg: "La foto no puede superar 5 MB" });
      return;
    }
    setSubiendoFoto(true);
    try {
      const storage = getStorage();
      const r = storageRef(storage, `users/${user.uid}/perfil/foto_${Date.now()}`);
      await uploadBytes(r, file);
      const url = await getDownloadURL(r);
      await setDoc(docPerfil(db, user.uid), { photoURL: url, actualizadoEn: serverTimestamp() }, { merge: true });
      setSnack({ tipo: "success", msg: "Foto actualizada" });
    } catch (err) {
      setSnack({ tipo: "error", msg: err.message || "No se pudo subir la foto" });
    } finally {
      setSubiendoFoto(false);
    }
  }

  async function enviarReset() {
    try {
      await sendPasswordResetEmail(auth, user.email);
      setSnack({ tipo: "success", msg: "Correo de recuperación enviado a " + user.email });
    } catch (err) {
      setSnack({ tipo: "error", msg: err.message || "No se pudo enviar" });
    }
  }

  async function cambiarPassword() {
    try {
      const cred = EmailAuthProvider.credential(user.email, passActual);
      await reauthenticateWithCredential(auth.currentUser, cred);
      await updatePassword(auth.currentUser, passNueva);
      setDialogoPassword(false);
      setPassActual("");
      setPassNueva("");
      setSnack({ tipo: "success", msg: "Contraseña actualizada" });
    } catch (err) {
      setSnack({ tipo: "error", msg: err.message || "No se pudo cambiar la contraseña" });
    }
  }

  async function borrarSubcolecciones(uid) {
    const cols = [colCamaras, colCompartidas, colEventos, colNotificaciones, colClips];
    for (const fn of cols) {
      const snap = await getDocs(fn(db, uid));
      await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)));
    }
  }

  async function eliminarCuenta() {
    try {
      const cred = EmailAuthProvider.credential(user.email, passEliminar);
      await reauthenticateWithCredential(auth.currentUser, cred);
      await borrarSubcolecciones(user.uid);
      await deleteDoc(docPerfil(db, user.uid));
      await deleteUser(auth.currentUser);
      setDialogoEliminar(false);
    } catch (err) {
      setSnack({ tipo: "error", msg: err.message || "No se pudo eliminar la cuenta" });
    }
  }

  return (
    <div>
      <GridContainer>
        <GridItem xs={12} sm={12} md={8}>
          <Card>
            <CardHeader color="primary">
              <h4 className={classes.cardTitleWhite}>Editar perfil</h4>
              <p className={classes.cardCategoryWhite}>Un solo documento por usuario en Firestore.</p>
            </CardHeader>
            <CardBody>
              <form onSubmit={onSubmit} className={classes.form} noValidate autoComplete="off">
                <TextField label="Nombre" value={form.nombre} onChange={set("nombre")} required />
                <TextField label="Apellido" value={form.apellido} onChange={set("apellido")} />
                <TextField label="Teléfono" value={form.telefono} onChange={set("telefono")} />
                <TextField label="Ciudad" value={form.ciudad} onChange={set("ciudad")} />
                <TextField label="País" value={form.pais} onChange={set("pais")} />
                <TextField label="Código Postal" value={form.codigopostal} onChange={set("codigopostal")} />
                <Button type="submit" color="primary" disabled={guardando}>
                  {guardando ? <CircularProgress size={18} color="inherit" /> : "Guardar"}
                </Button>
              </form>
            </CardBody>
            <CardFooter />
          </Card>
        </GridItem>
        <GridItem xs={12} sm={12} md={4}>
          <Card profile>
            <CardAvatar profile>
              {perfil?.photoURL ? (
                <img src={perfil.photoURL} alt="perfil" />
              ) : (
                <Avatar sx={{ width: 120, height: 120, fontSize: 48 }}>
                  {(form.nombre || user?.email || "?").charAt(0).toUpperCase()}
                </Avatar>
              )}
            </CardAvatar>
            <CardBody profile>
              <h4>
                {form.nombre} {form.apellido}
              </h4>
              <Typography color="textSecondary">{user?.email}</Typography>
              <input
                accept="image/*"
                type="file"
                id="foto-perfil"
                style={{ display: "none" }}
                onChange={subirFoto}
              />
              <label htmlFor="foto-perfil">
                <Button color="primary" size="sm" component="span" disabled={subiendoFoto}>
                  {subiendoFoto ? "Subiendo…" : "Cambiar foto"}
                </Button>
              </label>
              <div style={{ marginTop: 16 }}>
                <Button color="info" size="sm" onClick={enviarReset}>
                  Recuperar contraseña
                </Button>
                <Button color="primary" size="sm" onClick={() => setDialogoPassword(true)}>
                  Cambiar contraseña
                </Button>
                <Button color="danger" size="sm" onClick={() => setDialogoEliminar(true)}>
                  Eliminar cuenta
                </Button>
              </div>
            </CardBody>
          </Card>
        </GridItem>
      </GridContainer>

      <Dialog open={dialogoPassword} onClose={() => setDialogoPassword(false)}>
        <DialogTitle>Cambiar contraseña</DialogTitle>
        <DialogContent>
          <TextField label="Contraseña actual" type="password" value={passActual} onChange={(e) => setPassActual(e.target.value)} fullWidth margin="dense" />
          <TextField label="Nueva contraseña" type="password" value={passNueva} onChange={(e) => setPassNueva(e.target.value)} fullWidth margin="dense" helperText="Mínimo 6 caracteres" />
        </DialogContent>
        <DialogActions>
          <Button color="transparent" onClick={() => setDialogoPassword(false)}>Cancelar</Button>
          <Button color="primary" onClick={cambiarPassword} disabled={!passActual || passNueva.length < 6}>Cambiar</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={dialogoEliminar} onClose={() => setDialogoEliminar(false)}>
        <DialogTitle>¿Eliminar tu cuenta?</DialogTitle>
        <DialogContent>
          Se borrarán tus cámaras, eventos, clips y notificaciones. Esta acción no se puede deshacer.
          <TextField label="Confirma tu contraseña" type="password" value={passEliminar} onChange={(e) => setPassEliminar(e.target.value)} fullWidth margin="dense" />
        </DialogContent>
        <DialogActions>
          <Button color="transparent" onClick={() => setDialogoEliminar(false)}>Cancelar</Button>
          <Button color="danger" onClick={eliminarCuenta} disabled={!passEliminar}>Eliminar definitivamente</Button>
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
