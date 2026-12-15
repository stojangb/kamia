import React, { useState, useEffect } from "react";
import { useParams, useLocation, useNavigate } from "react-router-dom";
import Iframe from "react-iframe";
import Card from "components/Card/Card.js";
import CardHeader from "components/Card/CardHeader.js";
import CardBody from "components/Card/CardBody.js";
import Button from "components/CustomButtons/Button.js";
import Alert from "@mui/material/Alert";
import CircularProgress from "@mui/material/CircularProgress";
import { useUser, useFirestore } from "reactfire";
import { doc, getDoc } from "firebase/firestore";
import { colCamaras, colCompartidas } from "utils/datos.js";
import { decryptSecret } from "utils/crypto.js";

export default function MostrarCamara() {
  const db = useFirestore();
  const user = useUser();
  const params = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const esCompartida = location.pathname.includes("/camara/compartida/");
  const id = params.id;

  const [camara, setCamara] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);
  const [passDescifrada, setPassDescifrada] = useState("");

  useEffect(() => {
    if (!user?.uid || !id) return;
    let cancelado = false;
    setCargando(true);
    const ref = esCompartida
      ? doc(colCompartidas(db, user.uid), id)
      : doc(colCamaras(db, user.uid), id);
    getDoc(ref)
      .then(async (snap) => {
        if (cancelado) return;
        if (!snap.exists()) {
          setError("Cámara no encontrada");
          setCamara(null);
          return;
        }
        const data = { id: snap.id, ...snap.data() };
        setCamara(data);
        setError(null);
        if (data.credenciales?.passCifrado && !esCompartida) {
          const p = await decryptSecret(data.credenciales.passCifrado);
          if (!cancelado) setPassDescifrada(p);
        }
      })
      .catch((err) => {
        if (!cancelado) setError(err.message);
      })
      .finally(() => {
        if (!cancelado) setCargando(false);
      });
    return () => {
      cancelado = true;
    };
  }, [db, user?.uid, id, esCompartida]);

  const urlStream = camara?.ip
    ? /^(https?|rtsp):\/\//i.test(camara.ip)
      ? camara.ip.replace(/^rtsp:\/\//i, "http://")
      : `http://${camara.ip}`
    : "";

  return (
    <div>
      <Card>
        <CardHeader color="primary">
          <h4 style={{ color: "#FFF", marginTop: 0, fontWeight: 300 }}>
            {camara?.nombre || "Cámara"}
            {esCompartida ? " (compartida)" : ""}
          </h4>
        </CardHeader>
        <CardBody>
          {cargando && <CircularProgress size={24} />}
          {error && (
            <div>
              <Alert severity="error">{error}</Alert>
              <br />
              <Button color="primary" onClick={() => navigate("/admin/miscamaras")}>
                Volver a Mis Cámaras
              </Button>
            </div>
          )}
          {!cargando && !error && camara && (
            <div>
              <p>
                <strong>IP/Stream:</strong> {camara.ip}
                <br />
                <strong>Ubicación:</strong> {camara.ubicacion || "—"}
                <br />
                {!esCompartida && (
                  <>
                    <strong>Usuario:</strong> {camara.credenciales?.usuario || "—"}
                    <br />
                    <strong>Contraseña:</strong>{" "}
                    {camara.credenciales?.passCifrado
                      ? passDescifrada
                        ? "•••••• (cifrada en dispositivo)"
                        : "cifrada (no legible en este dispositivo)"
                      : "no guardada"}
                    <br />
                  </>
                )}
              </p>

              {camara.geo && (
                <Button
                  color="info"
                  size="sm"
                  onClick={() =>
                    window.open(
                      `https://www.openstreetmap.org/?mlat=${camara.geo.lat}&mlon=${camara.geo.lng}#map=16/${camara.geo.lat}/${camara.geo.lng}`,
                      "_blank",
                      "noopener"
                    )
                  }
                >
                  Ver en mapa
                </Button>
              )}

              <div style={{ marginTop: 16 }}>
                <Iframe url={urlStream} width="100%" height="560" />
              </div>

              <Alert severity="info" style={{ marginTop: 16 }}>
                El stream se intenta cargar directamente desde la cámara. Bajo HTTPS
                el navegador puede bloquearlo (mixed content); el proxy de streams
                seguro está pendiente según el plan (Fase backend).
                {urlStream.startsWith("rtsp") &&
                  " RTSP no se puede ver en el navegador directamente: usa una URL HTTP/HLS de la cámara."}
              </Alert>
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
