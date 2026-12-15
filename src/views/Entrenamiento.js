import React, { useRef, useState } from "react";
import * as cocoSsd from "@tensorflow-models/coco-ssd";
import "@tensorflow/tfjs";
import { makeStyles } from "@mui/styles";
import Card from "components/Card/Card.js";
import CardHeader from "components/Card/CardHeader.js";
import CardBody from "components/Card/CardBody.js";
import Button from "components/CustomButtons/Button.js";
import CircularProgress from "@mui/material/CircularProgress";
import Alert from "@mui/material/Alert";
import Table from "components/Table/Table.js";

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
  preview: {
    maxWidth: "100%",
    maxHeight: 420,
    marginTop: 12,
    border: "1px solid #eee",
    borderRadius: 8,
  },
  acciones: {
    display: "flex",
    gap: 12,
    marginTop: 12,
  },
};

const useStyles = makeStyles(styles);

export default function Entrenamiento() {
  const classes = useStyles();
  const [modelo, setModelo] = useState(null);
  const [cargandoModelo, setCargandoModelo] = useState(false);
  const [resultado, setResultado] = useState(null);
  const [cargandoDeteccion, setCargandoDeteccion] = useState(false);
  const [error, setError] = useState(null);
  const [imageURL, setImageURL] = useState(null);
  const imageRef = useRef();
  const inputRef = useRef();

  async function cargarModelo() {
    setCargandoModelo(true);
    setError(null);
    try {
      const m = await cocoSsd.load();
      setModelo(m);
    } catch (err) {
      setError(err.message || "No se pudo cargar el modelo");
    } finally {
      setCargandoModelo(false);
    }
  }

  function subir() {
    inputRef.current?.click();
  }

  function handleUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageURL(URL.createObjectURL(file));
    setResultado(null);
  }

  async function detectar() {
    if (!modelo || !imageRef.current) return;
    setCargandoDeteccion(true);
    setError(null);
    try {
      const preds = await modelo.detect(imageRef.current);
      setResultado(preds);
    } catch (err) {
      setError(err.message || "Fallo al detectar");
    } finally {
      setCargandoDeteccion(false);
    }
  }

  const filas = (resultado || []).map((p) => [
    p.class,
    `${(p.score * 100).toFixed(1)}%`,
    `[${p.bbox.map((n) => Math.round(n)).join(", ")}]`,
  ]);

  return (
    <div>
      <Card>
        <CardHeader color="primary">
          <h4 className={classes.cardTitleWhite}>Detección de objetos (COCO-SSD)</h4>
          <p className={classes.cardCategoryWhite}>
            Prueba el mismo tipo de modelo que usará el pipeline de cámaras. El
            entrenamiento fino de modelos custom llega con el backend de IA.
          </p>
        </CardHeader>
        <CardBody>
          {error && <Alert severity="error">{error}</Alert>}
          <div className={classes.acciones}>
            <Button color="primary" onClick={cargarModelo} disabled={cargandoModelo || !!modelo}>
              {cargandoModelo ? (
                <CircularProgress size={18} color="inherit" />
              ) : modelo ? (
                "Modelo cargado"
              ) : (
                "Cargar modelo"
              )}
            </Button>
            <Button color="info" onClick={subir} disabled={!modelo}>
              Subir imagen
            </Button>
            <Button color="success" onClick={detectar} disabled={!modelo || !imageURL || cargandoDeteccion}>
              {cargandoDeteccion ? <CircularProgress size={18} color="inherit" /> : "Detectar objetos"}
            </Button>
          </div>
          <input
            type="file"
            accept="image/*"
            capture="environment"
            ref={inputRef}
            style={{ display: "none" }}
            onChange={handleUpload}
          />
          {imageURL && (
            <div>
              <img src={imageURL} alt="previsualización" ref={imageRef} className={classes.preview} />
            </div>
          )}
          {filas.length > 0 && (
            <Table
              tableHeaderColor="success"
              tableHead={["Clase", "Confianza", "Caja [x,y,w,h]"]}
              tableData={filas}
            />
          )}
        </CardBody>
      </Card>
    </div>
  );
}
