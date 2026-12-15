import React, { useState, useEffect } from "react";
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
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import CircularProgress from "@mui/material/CircularProgress";
import { useParams, useNavigate } from "react-router-dom";
import { useUser, useFirestore } from "reactfire";
import {
  doc,
  updateDoc,
  setDoc,
  deleteDoc,
  arrayUnion,
  arrayRemove,
  serverTimestamp,
} from "firebase/firestore";
import {
  colCamaras,
  colCompartidas,
  useColeccion,
  buscarUidPorEmail,
  crearNotificacion,
  EMAIL_RE,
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
  camaraItem: {
    border: "1px solid #eee",
    borderRadius: "8px",
    padding: "16px",
    marginBottom: "12px",
  },
  seccion: { marginTop: "24px" },
};
const useStyles = makeStyles(styles);

export default function Compartir() {
  const classes = useStyles();
  const user = useUser();
  const db = useFirestore();
  const params = useParams();
  const navigate = useNavigate();

  const { docs: camaras } = useColeccion(user?.uid ? colCamaras(db, user.uid) : null);
  const { docs: compartidas, cargando } = useColeccion(
    user?.uid ? colCompartidas(db, user.uid) : null
  );

  const [dialogo, setDialogo] = useState(null);
  const [emailCompartir, setEmailCompartir] = useState("");
  const [accesos, setAccesos] = useState(null);
  const [cargandoAcceso, setCargandoAcceso] = useState(false);
  const [snack, setSnack] = useState(null);
  const [reclamar, setReclamar] = useState(null);
  const [tokenReclamo, setTokenReclamo] = useState("");

  useEffect(() => {
    if (!params.id || camaras.length === 0) return;
    const cam = camaras.find((c) => c.id === params.id);
    if (cam) setDialogo(cam);
  }, [params.id, camaras]);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("reclamar");
    if (q) {
      setTokenReclamo(q);
      try {
        const json = JSON.parse(decodeURIComponent(escape(atob(q))));
        if (json.v === 1 && json.ownerUid && json.camaraId) setReclamar(json);
      } catch {
        setSnack({ tipo: "error", msg: "Enlace de reclamo inválido" });
      }
    }
  }, []);

  async function compartir(e) {
    e.preventDefault();
    const email = emailCompartir.trim().toLowerCase();
    if (!EMAIL_RE.test(email)) {
      setSnack({ tipo: "error", msg: "Email inválido" });
      return;
    }
    if (email === user.email?.toLowerCase()) {
      setSnack({ tipo: "error", msg: "No puedes compartir contigo mismo" });
      return;
    }
    setCargandoAcceso(true);
    try {
      const destinoUid = await buscarUidPorEmail(db, email);
      if (!destinoUid) {
        setSnack({
          tipo: "error",
          msg: "Ese usuario no tiene cuenta en KamIA todavía",
        });
        return;
      }
      await updateDoc(doc(db, "users", user.uid, "camaras", dialogo.id), {
        compartidaCon: arrayUnion(email),
        actualizadaEn: serverTimestamp(),
      });
      await setDoc(
        doc(db, "users", destinoUid, "camarasCompartidas", `${user.uid}_${dialogo.id}`),
        {
          ownerUid: user.uid,
          ownerEmail: user.email,
          camaraId: dialogo.id,
          nombre: dialogo.nombre,
          ip: dialogo.ip,
          ubicacion: dialogo.ubicacion,
          geo: dialogo.geo || null,
          compartidaEn: serverTimestamp(),
        },
        { merge: true }
      );
      await crearNotificacion(db, destinoUid, {
        tipo: "compartida",
        titulo: "Cámara compartida contigo",
        mensaje: `${user.email} te compartió la cámara "${dialogo.nombre}".`,
        camaraNombre: dialogo.nombre,
        ownerUid: user.uid,
        camaraId: dialogo.id,
      });
      setEmailCompartir("");
      setSnack({ tipo: "success", msg: `Compartida con ${email}` });
      verAccesos(dialogo);
    } catch (err) {
      setSnack({ tipo: "error", msg: err.message || "No se pudo compartir" });
    } finally {
      setCargandoAcceso(false);
    }
  }

  async function verAccesos(camara) {
    setDialogo(camara);
    setCargandoAcceso(true);
    setAccesos(camara.compartidaCon || []);
    setCargandoAcceso(false);
  }

  async function revocar(email) {
    try {
      const destinoSnap = await buscarUidPorEmail(db, email);
      await updateDoc(doc(db, "users", user.uid, "camaras", dialogo.id), {
        compartidaCon: arrayRemove(email),
      });
      if (destinoSnap) {
        await deleteDoc(
          doc(db, "users", destinoSnap, "camarasCompartidas", `${user.uid}_${dialogo.id}`)
        );
      }
      setAccesos((acc) => (acc || []).filter((a) => a !== email));
      setSnack({ tipo: "success", msg: `Acceso revocado a ${email}` });
    } catch (err) {
      setSnack({ tipo: "error", msg: err.message || "No se pudo revocar" });
    }
  }

  async function reclamarCamara() {
    if (!reclamar || !user?.uid) return;
    if (reclamar.exp && Date.now() > reclamar.exp) {
      setSnack({ tipo: "error", msg: "Este enlace QR expiró" });
      return;
    }
    try {
      const id = `${reclamar.ownerUid}_${reclamar.camaraId}`;
      await setDoc(
        doc(db, "users", user.uid, "camarasCompartidas", id),
        {
          ownerUid: reclamar.ownerUid,
          ownerEmail: reclamar.ownerEmail || "",
          camaraId: reclamar.camaraId,
          nombre: reclamar.nombre,
          ip: reclamar.ip,
          ubicacion: reclamar.ubicacion || "",
          geo: reclamar.geo || null,
          compartidaEn: serverTimestamp(),
          viaQR: true,
        },
        { merge: true }
      );
      setSnack({ tipo: "success", msg: "Cámara compartida agregada" });
      setReclamar(null);
      setTokenReclamo("");
      window.history.replaceState({}, "", "/admin/compartir");
    } catch (err) {
      setSnack({ tipo: "error", msg: err.message || "No se pudo reclamar" });
    }
  }

  return (
    <div>
      {reclamar && (
        <Card>
          <CardHeader color="success">
            <h4 className={classes.cardTitleWhite}>Cámara compartida por QR</h4>
          </CardHeader>
          <CardBody>
            <p>
              <strong>{reclamar.nombre}</strong> — {reclamar.ip}
              {reclamar.ubicacion ? ` · ${reclamar.ubicacion}` : ""}
            </p>
            <p>Compartida por: {reclamar.ownerEmail || "usuario desconocido"}</p>
            <Button color="success" onClick={reclamarCamara}>
              Agregar a mis cámaras compartidas
            </Button>
          </CardBody>
        </Card>
      )}

      <Card>
        <CardHeader color="primary">
          <h4 className={classes.cardTitleWhite}>Mis cámaras</h4>
          <p className={classes.cardCategoryWhite}>
            Comparte por email (permiso completo) o por QR (solo visualización, sin credenciales).
          </p>
        </CardHeader>
        <CardBody>
          {camaras.length === 0 && <p>No tienes cámaras propias todavía.</p>}
          {camaras.map((camara) => (
            <div key={camara.id} className={classes.camaraItem}>
              <h4>{camara.nombre}</h4>
              <p>
                {camara.ip} · {camara.ubicacion || "sin ubicación"} ·{" "}
                {(camara.compartidaCon || []).length} con acceso
              </p>
              <Button color="primary" size="sm" onClick={() => verAccesos(camara)}>
                Compartir
              </Button>
              <Button
                color="info"
                size="sm"
                onClick={() => navigate(`/admin/compartir/${camara.id}/qr`)}
              >
                Ver QR
              </Button>
            </div>
          ))}
        </CardBody>
      </Card>

      <div className={classes.seccion}>
        <Card>
          <CardHeader color="info">
            <h4 className={classes.cardTitleWhite}>Cámaras compartidas conmigo</h4>
          </CardHeader>
          <CardBody>
            {cargando && <CircularProgress size={24} />}
            {!cargando && compartidas.length === 0 && (
              <p>Nadie te ha compartido cámaras todavía.</p>
            )}
            {compartidas.map((c) => (
              <div key={c.id} className={classes.camaraItem}>
                <h4>{c.nombre}</h4>
                <p>
                  {c.ip} · {c.ubicacion || "—"} · propietario: {c.ownerEmail || "—"}
                </p>
                <Button color="primary" size="sm" onClick={() => navigate(`/admin/camara/compartida/${c.id}`)}>
                  Ver cámara
                </Button>
              </div>
            ))}
          </CardBody>
        </Card>
      </div>

      <Dialog open={!!dialogo} onClose={() => setDialogo(null)} maxWidth="sm" fullWidth>
        <DialogTitle>
          {accesos ? `Accesos — ${dialogo?.nombre}` : `Compartir "${dialogo?.nombre}"`}
        </DialogTitle>
        <DialogContent>
          {accesos ? (
            accesos.length === 0 ? (
              <p>Nadie más tiene acceso.</p>
            ) : (
              accesos.map((email) => (
                <div key={email} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0" }}>
                  <span>{email}</span>
                  <Button color="danger" size="sm" onClick={() => revocar(email)}>
                    Revocar
                  </Button>
                </div>
              ))
            )
          ) : (
            <form onSubmit={compartir}>
              <TextField
                label="Email del usuario"
                type="email"
                value={emailCompartir}
                onChange={(e) => setEmailCompartir(e.target.value)}
                fullWidth
                margin="dense"
                helperText="El usuario debe tener cuenta en KamIA"
              />
            </form>
          )}
        </DialogContent>
        <DialogActions>
          {accesos ? (
            <Button color="primary" onClick={() => setAccesos(null)}>
              Compartir con otro
            </Button>
          ) : (
            <Button
              color="primary"
              onClick={compartir}
              disabled={cargandoAcceso || !emailCompartir}
            >
              {cargandoAcceso ? <CircularProgress size={18} color="inherit" /> : "Compartir"}
            </Button>
          )}
          <Button
            color="transparent"
            onClick={() => {
              setDialogo(null);
              setAccesos(null);
            }}
          >
            Cerrar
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
