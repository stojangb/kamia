import React, { useState } from "react";
import GridItem from "components/Grid/GridItem.js";
import GridContainer from "components/Grid/GridContainer.js";
import { makeStyles } from "@mui/styles";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import Card from "@mui/material/Card";
import CardActionArea from "@mui/material/CardActionArea";
import CardActions from "@mui/material/CardActions";
import CardContent from "@mui/material/CardContent";
import CardMedia from "@mui/material/CardMedia";
import CircularProgress from "@mui/material/CircularProgress";
import Snackbar from "@mui/material/Snackbar";
import Alert from "@mui/material/Alert";
import { useUser, useFirestore } from "reactfire";
import { getDownloadURL, ref as storageRef, getStorage } from "firebase/storage";
import {
  colClips,
  useColeccion,
  formatearFecha,
  formatearTamano,
} from "utils/datos.js";

const styles = {
  root: {
    maxWidth: 345,
    flexGrow: 1,
    marginTop: 20,
    padding: 20,
  },
  media: {
    height: 180,
  },
  button: {
    marginTop: 20,
  },
};

const useStyles = makeStyles(styles);

export default function Descargar() {
  const classes = useStyles();
  const user = useUser();
  const db = useFirestore();
  const { docs: clips, cargando } = useColeccion(user?.uid ? colClips(db, user.uid) : null);
  const [descargando, setDescargando] = useState(null);
  const [snack, setSnack] = useState(null);

  async function descargarClip(clip) {
    setDescargando(clip.id);
    try {
      const storage = getStorage();
      const url = await getDownloadURL(storageRef(storage, clip.storagePath));
      const a = document.createElement("a");
      a.href = url;
      a.download = clip.nombre || `${clip.camaraNombre || "clip"}-${clip.id}`;
      a.target = "_blank";
      a.rel = "noopener";
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (err) {
      setSnack({ tipo: "error", msg: err.message || "No se pudo descargar" });
    } finally {
      setDescargando(null);
    }
  }

  async function descargarTodos() {
    if (clips.length === 0) return;
    setDescargando("todos");
    try {
      for (const clip of clips) {
        // eslint-disable-next-line no-await-in-loop
        const storage = getStorage();
        // eslint-disable-next-line no-await-in-loop
        const url = await getDownloadURL(storageRef(storage, clip.storagePath));
        // eslint-disable-next-line no-await-in-loop
        await fetch(url).then((r) => r.blob()).then((blob) => {
          const a = document.createElement("a");
          a.href = URL.createObjectURL(blob);
          a.download = clip.nombre || clip.id;
          document.body.appendChild(a);
          a.click();
          a.remove();
          URL.revokeObjectURL(a.href);
        });
      }
      setSnack({ tipo: "success", msg: "Descargas iniciadas" });
    } catch (err) {
      setSnack({ tipo: "error", msg: err.message || "Fallo al descargar todos" });
    } finally {
      setDescargando(null);
    }
  }

  return (
    <div>
      {cargando && <CircularProgress size={24} />}
      {!cargando && clips.length === 0 && (
        <Alert severity="info">
          No hay clips grabados todavía. Cuando el backend de cámaras grabe
          eventos, aparecerán aquí para descargar.
        </Alert>
      )}
      <GridContainer>
        {clips.map((clip) => (
          <GridItem xs={12} sm={6} md={4} key={clip.id}>
            <Card className={classes.root}>
              <CardActionArea onClick={() => descargarClip(clip)}>
                {clip.snapshotUrl ? (
                  <CardMedia className={classes.media} image={clip.snapshotUrl} title={clip.nombre} />
                ) : (
                  <CardMedia className={classes.media} title={clip.nombre} />
                )}
                <CardContent>
                  <Typography gutterBottom variant="h5" component="h2">
                    {clip.camaraNombre || "Clip"}
                  </Typography>
                  <Typography variant="body2" color="textSecondary" component="p">
                    {formatearFecha(clip.fecha)} · {formatearTamano(clip.tamano)}
                    {clip.duracion ? ` · ${clip.duracion}s` : ""}
                  </Typography>
                </CardContent>
              </CardActionArea>
              <CardActions>
                <Button
                  size="small"
                  color="primary"
                  onClick={() => descargarClip(clip)}
                  disabled={descargando === clip.id}
                >
                  {descargando === clip.id ? "Descargando…" : "Descargar"}
                </Button>
              </CardActions>
            </Card>
          </GridItem>
        ))}
      </GridContainer>
      {clips.length > 0 && (
        <Button
          className={classes.button}
          variant="outlined"
          color="secondary"
          onClick={descargarTodos}
          disabled={!!descargando}
        >
          {descargando === "todos" ? "Descargando…" : "Descargar todos los vídeos"}
        </Button>
      )}
      <Snackbar open={!!snack} autoHideDuration={4000} onClose={() => setSnack(null)}>
        <Alert severity={snack?.tipo || "info"} onClose={() => setSnack(null)}>
          {snack?.msg}
        </Alert>
      </Snackbar>
    </div>
  );
}
