import React, { useState, useEffect } from "react";
import { makeStyles } from "@mui/styles";
import { useNavigate } from "react-router-dom";
import GridItem from "components/Grid/GridItem.js";
import GridContainer from "components/Grid/GridContainer.js";
import Button from "components/CustomButtons/Button.js";
import Card from "components/Card/Card.js";
import CardHeader from "components/Card/CardHeader.js";
import CardBody from "components/Card/CardBody.js";
import CardFooter from "components/Card/CardFooter.js";
import TextField from "@mui/material/TextField";
import Snackbar from "@mui/material/Snackbar";
import Alert from "@mui/material/Alert";
import CircularProgress from "@mui/material/CircularProgress";
import { useAuth, useUser, useFirestore } from "reactfire";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
} from "firebase/auth";
import { registrarEmailUsuario, EMAIL_RE } from "utils/datos.js";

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
    maxWidth: 360,
  },
};

export default function IniciarSesion() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);
  const [snack, setSnack] = useState(null);
  const auth = useAuth();
  const db = useFirestore();
  const user = useUser();
  const navigate = useNavigate();
  const classes = makeStyles(styles)();

  useEffect(() => {
    if (user?.uid) {
      registrarEmailUsuario(db, user).catch(() => {});
      navigate("/admin/dashboard");
    }
  }, [user, navigate, db]);

  function validar() {
    if (!EMAIL_RE.test(email)) {
      setError("Ingresa un email válido.");
      return false;
    }
    if (password.length < 6) {
      setError("La contraseña debe tener al menos 6 caracteres.");
      return false;
    }
    setError("");
    return true;
  }

  const submit = async () => {
    if (!validar()) return;
    setCargando(true);
    try {
      await createUserWithEmailAndPassword(auth, email, password);
    } catch (err) {
      setError(mapearError(err));
    } finally {
      setCargando(false);
    }
  };

  const login = async () => {
    if (!validar()) return;
    setCargando(true);
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (err) {
      setError(mapearError(err));
    } finally {
      setCargando(false);
    }
  };

  const recuperar = async () => {
    if (!EMAIL_RE.test(email)) {
      setError("Ingresa un email válido para recuperar la contraseña.");
      return;
    }
    try {
      await sendPasswordResetEmail(auth, email);
      setSnack({ tipo: "success", msg: "Correo de recuperación enviado" });
    } catch (err) {
      setError(mapearError(err));
    }
  };

  function mapearError(err) {
    const code = err?.code || "";
    if (code.includes("invalid-credential") || code.includes("wrong-password"))
      return "Email o contraseña incorrectos.";
    if (code.includes("email-already-in-use")) return "Ese email ya está registrado.";
    if (code.includes("user-not-found")) return "No existe una cuenta con ese email.";
    if (code.includes("too-many-requests"))
      return "Demasiados intentos. Intenta más tarde.";
    return err?.message || "Error de autenticación.";
  }

  return (
    <div>
      <br />
      {user?.email && "Sesión iniciada como: " + user.email}
      <GridContainer>
        <GridItem xs={12} sm={12} md={8}>
          {!user?.email && (
            <Card>
              <CardHeader color="primary">
                <h4 className={classes.cardTitleWhite}>Iniciar sesión</h4>
                <p className={classes.cardCategoryWhite}>
                  También puedes crear una cuenta.
                </p>
              </CardHeader>
              <CardBody>
                <form
                  noValidate
                  autoComplete="off"
                  className={classes.form}
                  onSubmit={(e) => {
                    e.preventDefault();
                    login();
                  }}
                >
                  <TextField
                    label="Email"
                    type="email"
                    value={email}
                    onChange={(ev) => setEmail(ev.target.value)}
                    required
                  />
                  <TextField
                    label="Contraseña"
                    type="password"
                    value={password}
                    onChange={(ev) => setPassword(ev.target.value)}
                    required
                    autoComplete="current-password"
                  />
                  {error && <Alert severity="error">{error}</Alert>}
                </form>
              </CardBody>
              <CardFooter>
                <GridItem>
                  <Button onClick={login} color="primary" disabled={cargando}>
                    {cargando ? <CircularProgress size={18} color="inherit" /> : "Iniciar Sesión"}
                  </Button>
                  <Button onClick={submit} color="info" disabled={cargando}>
                    Crear Cuenta
                  </Button>
                  <Button color="transparent" size="sm" onClick={recuperar}>
                    ¿Olvidaste tu contraseña?
                  </Button>
                </GridItem>
              </CardFooter>
            </Card>
          )}
        </GridItem>
      </GridContainer>
      <Snackbar open={!!snack} autoHideDuration={4000} onClose={() => setSnack(null)}>
        <Alert severity={snack?.tipo || "info"} onClose={() => setSnack(null)}>
          {snack?.msg}
        </Alert>
      </Snackbar>
    </div>
  );
}
