import React, { useMemo, useState } from "react";
import { Map } from "pigeon-maps";
import Marker from "pigeon-marker";
import { useUser, useFirestore } from "reactfire";
import { useNavigate } from "react-router-dom";
import Card from "components/Card/Card.js";
import CardHeader from "components/Card/CardHeader.js";
import CardBody from "components/Card/CardBody.js";
import Button from "components/CustomButtons/Button.js";
import CircularProgress from "@mui/material/CircularProgress";
import { colCamaras, colCompartidas, useColeccion } from "utils/datos.js";

const CENTRO_CL = [-35.6751, -71.543];

export default function Maps() {
  const user = useUser();
  const db = useFirestore();
  const navigate = useNavigate();
  const { docs: camaras, cargando } = useColeccion(
    user?.uid ? colCamaras(db, user.uid) : null
  );
  const { docs: compartidas } = useColeccion(
    user?.uid ? colCompartidas(db, user.uid) : null
  );

  const [seleccion, setSeleccion] = useState(null);

  const marcadores = useMemo(() => {
    const propias = camaras
      .filter((c) => c.geo && typeof c.geo.lat === "number" && typeof c.geo.lng === "number")
      .map((c) => ({ ...c, propia: true }));
    const con = compartidas
      .filter((c) => c.geo && typeof c.geo.lat === "number" && typeof c.geo.lng === "number")
      .map((c) => ({ ...c, propia: false }));
    return [...propias, ...con];
  }, [camaras, compartidas]);

  const centro = marcadores.length
    ? [
        marcadores.reduce((s, m) => s + m.geo.lat, 0) / marcadores.length,
        marcadores.reduce((s, m) => s + m.geo.lng, 0) / marcadores.length,
      ]
    : CENTRO_CL;

  return (
    <div style={{ textAlign: "center" }}>
      <Card>
        <CardHeader color="info">
          <h4 style={{ color: "#FFF", marginTop: 0, fontWeight: 300 }}>
            Ubicación de cámaras
          </h4>
        </CardHeader>
        <CardBody>
          {cargando && <CircularProgress size={24} />}
          {!cargando && marcadores.length === 0 && (
            <p>
              Ninguna cámara tiene ubicación. Agrega latitud y longitud en
              "Mis Cámaras" para verlas en el mapa.
            </p>
          )}
          <Map center={centro} zoom={marcadores.length ? 10 : 5} width={700} height={450}>
            {marcadores.map((m) => (
              <Marker
                key={`${m.propia ? "p" : "c"}-${m.id}`}
                anchor={[m.geo.lat, m.geo.lng]}
                payload={m.id}
                onClick={({ payload }) => {
                  const cam = marcadores.find((x) => x.id === payload);
                  setSeleccion(cam);
                }}
                color={m.propia ? "#1976d2" : "#f50057"}
              />
            ))}
          </Map>
          {seleccion && (
            <div style={{ marginTop: 16, textAlign: "left", maxWidth: 420, margin: "16px auto" }}>
              <h4>{seleccion.nombre}</h4>
              <p>
                {seleccion.ubicacion || "sin ubicación"} ·{" "}
                {seleccion.propia ? "propia" : `compartida por ${seleccion.ownerEmail || "—"}`}
              </p>
              <Button
                color="primary"
                size="sm"
                onClick={() =>
                  navigate(
                    seleccion.propia
                      ? `/admin/camara/${seleccion.id}`
                      : `/admin/camara/compartida/${seleccion.id}`
                  )
                }
              >
                Ver cámara
              </Button>
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
