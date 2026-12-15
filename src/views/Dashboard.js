import React, { useMemo } from "react";
import { ChartistGraph } from "react-chartist";
import { makeStyles } from "@mui/styles";
import Icon from "@mui/material/Icon";
import Store from "@mui/icons-material/Store";
import DateRange from "@mui/icons-material/DateRange";
import Update from "@mui/icons-material/Update";
import AccessTime from "@mui/icons-material/AccessTime";
import NotificationsActive from "@mui/icons-material/NotificationsActive";
import Videocam from "@mui/icons-material/Videocam";
import CircularProgress from "@mui/material/CircularProgress";
import { Link } from "react-router-dom";
import GridItem from "components/Grid/GridItem.js";
import GridContainer from "components/Grid/GridContainer.js";
import Table from "components/Table/Table.js";
import Card from "components/Card/Card.js";
import CardHeader from "components/Card/CardHeader.js";
import CardIcon from "components/Card/CardIcon.js";
import CardBody from "components/Card/CardBody.js";
import CardFooter from "components/Card/CardFooter.js";
import { useUser, useFirestore } from "reactfire";
import {
  colCamaras,
  colCompartidas,
  colEventos,
  colNotificaciones,
  useColeccion,
  usePerfil,
  formatearFecha,
} from "utils/datos.js";
import styles from "assets/jss/material-dashboard-react/views/dashboardStyle.js";

const useStyles = makeStyles(styles);

export default function Dashboard() {
  const classes = useStyles();
  const user = useUser();
  const db = useFirestore();
  const { perfil } = usePerfil();

  const { docs: camaras, cargando: cargandoCamaras } = useColeccion(
    user?.uid ? colCamaras(db, user.uid) : null
  );
  const { docs: compartidas } = useColeccion(
    user?.uid ? colCompartidas(db, user.uid) : null
  );
  const { docs: eventos } = useColeccion(
    user?.uid ? colEventos(db, user.uid) : null
  );
  const { docs: notificaciones } = useColeccion(
    user?.uid ? colNotificaciones(db, user.uid) : null
  );

  const sinLeer = notificaciones.filter((n) => !n.leida).length;
  const eventosHoy = useMemo(() => {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    return eventos.filter((e) => {
      const d = e.fecha?.toDate ? e.fecha.toDate() : e.fecha ? new Date(e.fecha) : null;
      return d && d >= hoy;
    }).length;
  }, [eventos]);

  const chartDias = useMemo(() => {
    const dias = [];
    const labels = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - i);
      const fin = new Date(d);
      fin.setDate(fin.getDate() + 1);
      dias.push(
        eventos.filter((e) => {
          const t = e.fecha?.toDate ? e.fecha.toDate() : e.fecha ? new Date(e.fecha) : null;
          return t && t >= d && t < fin;
        }).length
      );
      labels.push(d.toLocaleDateString("es-CL", { weekday: "short" }));
    }
    return { labels, series: [dias] };
  }, [eventos]);

  const ultimosEventos = useMemo(
    () =>
      [...eventos]
        .sort((a, b) => (b.fecha?.toMillis?.() || 0) - (a.fecha?.toMillis?.() || 0))
        .slice(0, 5)
        .map((e) => [
          formatearFecha(e.fecha),
          e.camaraNombre || "—",
          e.clase || e.tipo || "—",
        ]),
    [eventos]
  );

  return (
    <div>
      {cargandoCamaras && <CircularProgress size={24} />}
      <GridContainer>
        <GridItem xs={12} sm={6} md={3}>
          <Card>
            <CardHeader color="warning" stats icon>
              <CardIcon color="warning">
                <Videocam />
              </CardIcon>
              <p className={classes.cardCategory}>Cámaras</p>
              <h3 className={classes.cardTitle}>
                {camaras.length}
                {compartidas.length > 0 ? ` +${compartidas.length} compartidas` : ""}
              </h3>
            </CardHeader>
            <CardFooter stats>
              <div className={classes.stats}>
                <Link to="/admin/miscamaras">Gestionar cámaras</Link>
              </div>
            </CardFooter>
          </Card>
        </GridItem>
        <GridItem xs={12} sm={6} md={3}>
          <Card>
            <CardHeader color="success" stats icon>
              <CardIcon color="success">
                <Store />
              </CardIcon>
              <p className={classes.cardCategory}>Plan</p>
              <h3 className={classes.cardTitle}>{perfil?.plan || "Free"}</h3>
            </CardHeader>
            <CardFooter stats>
              <div className={classes.stats}>
                <DateRange />
                {user?.email}
              </div>
            </CardFooter>
          </Card>
        </GridItem>
        <GridItem xs={12} sm={6} md={3}>
          <Card>
            <CardHeader color="danger" stats icon>
              <CardIcon color="danger">
                <NotificationsActive />
              </CardIcon>
              <p className={classes.cardCategory}>Alertas sin leer</p>
              <h3 className={classes.cardTitle}>{sinLeer}</h3>
            </CardHeader>
            <CardFooter stats>
              <div className={classes.stats}>
                <Link to="/admin/notifications">Ver notificaciones</Link>
              </div>
            </CardFooter>
          </Card>
        </GridItem>
        <GridItem xs={12} sm={6} md={3}>
          <Card>
            <CardHeader color="info" stats icon>
              <CardIcon color="info">
                <Icon>event</Icon>
              </CardIcon>
              <p className={classes.cardCategory}>Eventos hoy</p>
              <h3 className={classes.cardTitle}>{eventosHoy}</h3>
            </CardHeader>
            <CardFooter stats>
              <div className={classes.stats}>
                <Update />
                Total histórico: {eventos.length}
              </div>
            </CardFooter>
          </Card>
        </GridItem>
      </GridContainer>

      <GridContainer>
        <GridItem xs={12} sm={12} md={6}>
          <Card chart>
            <CardHeader color="success">
              <ChartistGraph
                className="ct-chart"
                data={chartDias}
                type="Line"
                options={{ low: 0, showPoint: true, fullWidth: true }}
              />
            </CardHeader>
            <CardBody>
              <h4 className={classes.cardTitle}>Eventos de los últimos 7 días</h4>
              <p className={classes.cardCategory}>Detecciones registradas por día.</p>
            </CardBody>
            <CardFooter chart>
              <div className={classes.stats}>
                <AccessTime /> Se actualiza en tiempo real.
              </div>
            </CardFooter>
          </Card>
        </GridItem>
        <GridItem xs={12} sm={12} md={6}>
          <Card>
            <CardHeader color="warning">
              <h4 className={classes.cardTitleWhite}>Últimos eventos</h4>
            </CardHeader>
            <CardBody>
              {ultimosEventos.length === 0 ? (
                <p>Sin eventos todavía. Se poblarán desde el backend de cámaras.</p>
              ) : (
                <Table
                  tableHeaderColor="warning"
                  tableHead={["Fecha", "Cámara", "Clase"]}
                  tableData={ultimosEventos}
                />
              )}
            </CardBody>
          </Card>
        </GridItem>
      </GridContainer>
    </div>
  );
}
