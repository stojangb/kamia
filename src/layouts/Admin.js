//Se importan los Archivos necesarios
import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import PerfectScrollbar from "perfect-scrollbar";
import "perfect-scrollbar/css/perfect-scrollbar.css";
import { makeStyles } from "@mui/styles";
import Navbar from "components/Navbars/Navbar.js";
import Sidebar from "components/Sidebar/Sidebar.js";
import { dashboardRoutes, dashboardRoutes2, dashboardRoutes3 } from "routes.js";
import styles from "assets/jss/material-dashboard-react/layouts/adminStyle.js";
import bgImage from "assets/img/sidebar-1.jpg";
import logo from "assets/img/reactlogo.png";
import {  useUser, useFirestore } from 'reactfire';
import { doc, setDoc, getDocs, deleteDoc, collection, serverTimestamp } from 'firebase/firestore';
import { registrarEmailUsuario, docPerfil } from 'utils/datos.js';

let ps;
const switchRoutes = (
  <Routes>
    {dashboardRoutes.map((prop, key) => {
      if (prop.layout === "/admin") {
        return (
          <Route
            path={prop.path.replace(/^\//, "")}
            element={<prop.component />}
            key={key}
          />
        );
      }
      return null;
    })}
    {dashboardRoutes3.map((prop, key) => {
      if (prop.layout === "/admin") {
        return (
          <Route
            path={prop.path.replace(/^\//, "")}
            element={<prop.component />}
            key={key}
          />
        );
      }
      return null;
    })}
  </Routes>
);
const useStyles = makeStyles(styles);
export default function Admin({ ...rest }) {
      const user = useUser();
      const db = useFirestore();
  // Estilos
  const classes = useStyles();
  const mainPanel = React.createRef();
  // Estados y funciones
  const [image] = React.useState(bgImage);
  const [color] = React.useState("blue");
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  React.useEffect(() => {
    if (!user?.uid) return;
    const clave = `kamia_migrado_v1_${user.uid}`;
    if (localStorage.getItem(clave)) return;
    let cancelado = false;
    (async () => {
      try {
        await registrarEmailUsuario(db, user);
        const vieja = collection(db, "users", user.uid, "informacionPersonal");
        const snap = await getDocs(vieja);
        if (!snap.empty) {
          const primero = snap.docs[0].data();
          await setDoc(
            docPerfil(db, user.uid),
            { ...primero, migradoDe: "informacionPersonal", actualizadoEn: serverTimestamp() },
            { merge: true }
          );
          await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)));
        }
        if (!cancelado) localStorage.setItem(clave, "1");
      } catch {
        // la migración se reintentará en la próxima sesión
      }
    })();
    return () => {
      cancelado = true;
    };
  }, [db, user?.uid, user]);

  const getRoute = () => {
    return window.location.pathname !== "/admin/maps";
  };
  const resizeFunction = () => {
    if (window.innerWidth >= 960) {
      setMobileOpen(false);
    }
  };
  // Iniciar y destruir la aplicación "PerfectScrollbar" que sirve para mejorar el diseño de la scrollbar
  React.useEffect(() => {
    if (navigator.platform.indexOf("Win") > -1) {
      ps = new PerfectScrollbar(mainPanel.current, {
        suppressScrollX: true,
        suppressScrollY: false
      });
      document.body.style.overflow = "hidden";
    }
    window.addEventListener("resize", resizeFunction);
    // Limpia el proceso de PerfectScrollbar
    return function cleanup() {
      if (navigator.platform.indexOf("Win") > -1) {
        ps.destroy();
      }
      window.removeEventListener("resize", resizeFunction);
    };
  }, [mainPanel]);
  return (
    <div className={classes.wrapper}>
        {!user && <Navigate to="/user/conection" replace />}
      <Sidebar
        routes={dashboardRoutes}
        logoText={"KamIA"}
        logo={logo}
        image={image}
        handleDrawerToggle={handleDrawerToggle}
        open={mobileOpen}
        color={color}
        {...rest}
      />
      <div className={classes.mainPanel} ref={mainPanel}>
        <Navbar
          routes={dashboardRoutes}
          handleDrawerToggle={handleDrawerToggle}
          {...rest}
        />

        {getRoute() ? (
          <div className={classes.content}>
            <div className={classes.container}>{switchRoutes}</div>
          </div>
        ) : (
          <div className={classes.map}>{switchRoutes}</div>
        )}
     

      </div>
    </div>
  );
}
