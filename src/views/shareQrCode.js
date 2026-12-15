import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import Card from "components/Card/Card.js";
import CardHeader from "components/Card/CardHeader.js";
import CardBody from "components/Card/CardBody.js";
import { useUser, useFirestore } from "reactfire";
import { doc, getDoc } from "firebase/firestore";
import { colCamaras } from "utils/datos.js";

function codificarToken(obj) {
  const json = JSON.stringify(obj);
  return btoa(unescape(encodeURIComponent(json)));
}

export default function ShareQrCode() {
  const params = useParams();
  const user = useUser();
  const db = useFirestore();
  const [camara, setCamara] = useState(null);
  const [token, setToken] = useState("");
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!user?.uid || !params.id) return;
    let cancelado = false;
    getDoc(doc(colCamaras(db, user.uid), params.id))
      .then((snap) => {
        if (cancelado) return;
        if (!snap.exists()) {
          setError("Cámara no encontrada");
          return;
        }
        const data = { id: snap.id, ...snap.data() };
        setCamara(data);
        setToken(
          codificarToken({
            v: 1,
            ownerUid: user.uid,
            ownerEmail: user.email,
            camaraId: data.id,
            nombre: data.nombre,
            ip: data.ip,
            ubicacion: data.ubicacion || "",
            geo: data.geo || null,
            exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
          })
        );
      })
      .catch((err) => setError(err.message));
    return () => {
      cancelado = true;
    };
  }, [db, user?.uid, user?.email, params.id]);

  const urlReclamo = token
    ? `${window.location.origin}/admin/compartir?reclamar=${token}`
    : "";

  return (
    <div>
      <Card>
        <CardHeader color="info">
          <h4
            style={{
              color: "#FFFFFF",
              marginTop: 0,
              fontWeight: 300,
              marginBottom: 3,
            }}
          >
            Compartir por QR
          </h4>
        </CardHeader>
        <CardBody>
          {error && <p>{error}</p>}
          {!error && !camara && <p>Cargando…</p>}
          {camara && (
            <div style={{ textAlign: "center" }}>
              <h3>{camara.nombre}</h3>
              <p>
                {camara.ip} · {camara.ubicacion || "sin ubicación"}
              </p>
              {token ? (
                <QRCodeSVG value={urlReclamo} size={220} includeMargin />
              ) : (
                <p>Generando QR…</p>
              )}
              <p style={{ marginTop: 16, maxWidth: 480, marginLeft: "auto", marginRight: "auto" }}>
                Quien escanee este código (y tenga cuenta KamIA) podrá ver la cámara
                <strong> sin credenciales</strong>. El enlace expira en 7 días. Para
                acceso completo usa el compartir por email.
              </p>
              <p style={{ wordBreak: "break-all", fontSize: 12, color: "#888" }}>{urlReclamo}</p>
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
