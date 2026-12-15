//Se importan los componentes necesarios
import React, { Component } from 'react';
import { makeStyles } from '@mui/styles';
import Button from '@mui/material/Button';
import PropTypes from 'prop-types';
import Typography from '@mui/material/Typography';
import Card from '@mui/material/Card';
import CardActionArea from '@mui/material/CardActionArea';
import CardActions from '@mui/material/CardActions';
import CardContent from '@mui/material/CardContent';
import CardMedia from '@mui/material/CardMedia';

//Se define el estilo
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

/** 
 * Este componente guarda los siguientes datos de la cámara, ID, IP, Nombre, Ubicación, Usuario, Contraseña
 **/
export default function ComponenteCamara(props) {
  const camId = props.camId;
  const ubicacionCam = props.ubicacionCam;
  const ipCam = props.ipCam;
  const camaraUsuario = props.camaraUsuario;
  const camaraContraseña = props.camaraContraseña;
  function handleRemove(id) {
    props.removeCamera(id);
  }
  const classes = useStyles();
  return (
    <div>

      <Card className={classes.root}>
        <CardActionArea>
          <CardMedia
            className={classes.media}
            image={require('../img/fotoseg.jpg')}
            title="segcam"
          />
          <CardContent>
            <Typography gutterBottom variant="h5" component="h2">
              {ipCam}
            </Typography>
            <Typography variant="body2" color="textSecondary" component="p">
              Cámara enfocando petrolera y gas. <br />
                  Ubicacion: {ubicacionCam}
            </Typography>
          </CardContent>
        </CardActionArea>
        <CardActions>
          <Button size="small" color="primary">
            Ver
        </Button>

          <Button onClick={() => handleRemove(camId)} size="small" color="primary">
            Borrar
        </Button>
        </CardActions>
      </Card>


    </div>

  );
};
ComponenteCamara.propTypes = {
  name: PropTypes.string
};

