import React from "react";
import classNames from "classnames";
import PropTypes from "prop-types";
// @mui/material components
import { makeStyles } from "@mui/styles";
import AppBar from "@mui/material/AppBar";
import Toolbar from "@mui/material/Toolbar";
import IconButton from "@mui/material/IconButton";
import Hidden from "@mui/material/Hidden";
import Badge from "@mui/material/Badge";
import { useNavigate } from "react-router-dom";
// @mui/icons-material
import Menu from "@mui/icons-material/Menu";
import NotificationsIcon from "@mui/icons-material/Notifications";
// core components
import Button from "components/CustomButtons/Button.js";
import { useUser, useFirestore } from "reactfire";
import { colNotificaciones, useColeccion } from "utils/datos.js";

import styles from "assets/jss/material-dashboard-react/components/headerStyle.js";

const useStyles = makeStyles(styles);

export default function Header(props) {
  const classes = useStyles();
  const navigate = useNavigate();
  const user = useUser();
  const db = useFirestore();
  const { docs: notificaciones } = useColeccion(
    user?.uid ? colNotificaciones(db, user.uid) : null
  );
  const sinLeer = notificaciones.filter((n) => !n.leida).length;

  function makeBrand() {
    var name;
    props.routes.map(prop => {
      if (window.location.href.indexOf(prop.layout + prop.path) !== -1) {
        name = props.rtlActive ? prop.rtlName : prop.name;
      }
      return null;
    });
    return name;
  }
  const { color } = props;
  const appBarClasses = classNames({
    [" " + classes[color]]: color
  });
  return (
    <AppBar className={classes.appBar + appBarClasses}>
      <Toolbar className={classes.container}>
        <div className={classes.flex}>
          {/* Here we create navbar brand, based on route name */}
          <Button color="transparent" href="#" className={classes.title}>
            {makeBrand()}
          </Button>
        </div>

        {user?.uid && (
          <IconButton color="inherit" onClick={() => navigate("/admin/notifications")} title="Notificaciones">
            <Badge badgeContent={sinLeer} color="error">
              <NotificationsIcon />
            </Badge>
          </IconButton>
        )}

        <Hidden mdUp implementation="css">
          <IconButton
            color="inherit"
            aria-label="open drawer"
            onClick={props.handleDrawerToggle}
          >
            <Menu />
          </IconButton>
        </Hidden>
      </Toolbar>
    </AppBar>
  );
}

Header.propTypes = {
  color: PropTypes.oneOf(["primary", "info", "success", "warning", "danger"]),
  rtlActive: PropTypes.bool,
  handleDrawerToggle: PropTypes.func,
  routes: PropTypes.arrayOf(PropTypes.object)
};
