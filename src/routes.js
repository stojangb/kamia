//Importar Archivos necesarios de material-ui
import Dashboard from "@mui/icons-material/Dashboard";
import Person from "@mui/icons-material/Person";
import CameraAlt from "@mui/icons-material/CameraAlt";
import LocationOn from "@mui/icons-material/LocationOn";
import Notifications from "@mui/icons-material/Notifications";
import PresentToAll from "@mui/icons-material/PresentToAll";
import GetApp from "@mui/icons-material/GetApp";
import Share from "@mui/icons-material/Share";
import Equalizer from "@mui/icons-material/Equalizer"
import PowerSettingsNewOutlinedIcon from '@mui/icons-material/PowerSettingsNewOutlined';
//Importar componentes necesarios
import DashboardPage from "views/Dashboard.js";
import UserProfile from "views/UserProfile.js";
import MisCamaras from "views/MisCamaras.js";
import Maps from "views/Maps.js";
import Descargar from "views/Descargar.js";
import Entrenamiento from "views/Entrenamiento.js";
import Compartir from "views/Compartir.js";
import NotificationsPage from "views/Notifications.js";
import InicioSesion from "views/InicioSesion.js";
import Datos from "views/Datos.js";
import CerrarSesion from "views/CerrarSesion";
import MostrarCamara from "views/MostrarCamara";
import shareQrCode from "views/shareQrCode";


//Estos son los elementos del menú
export const dashboardRoutes = [
  {
    //icono panel
    path: "/dashboard",
    name: "Panel",
    icon: Dashboard,
    component: DashboardPage,
    layout: "/admin"
  },

  {
    //icono camaras
    path: "/miscamaras",
    name: "Mis Cámaras",
    icon: CameraAlt,
    component: MisCamaras,
    layout: "/admin"
  },
  {
    //icono equalizer
    path: "/Datos",
    name: "Datos",
    icon: Equalizer,
    component: Datos,
    layout: "/admin"
  },
  {
    //icono compartir
    path: "/Compartir",
    name: "Compartir",
    icon: Share,
    component: Compartir,
    layout: "/admin"
  },
  {
    //icono descarga
    path: "/descargar",
    name: "Descargar vídeos",
    icon: GetApp,
    component: Descargar,
    layout: "/admin"
  },
  {
    //icono mapas
    path: "/Maps",
    name: "Ubicación de cámaras",
    icon: LocationOn,
    component: Maps,
    layout: "/admin"
  },
  {
    //icono entrenamiento
    path: "/entrenamiento",
    name: "Entrenamiento",
    icon: PresentToAll,
    component: Entrenamiento,
    layout: "/admin"
  },
 
    {
    //icono perfil
    path: "/user",
    name: "Perfil",
    icon: Person,
    component: UserProfile,
    layout: "/admin"
  } ,
  {
    //icono notificaciones
    path: "/notifications",
    name: "Notificaciones",
    icon: Notifications,
    component: NotificationsPage,
    layout: "/admin"
  },
  {
    //icono notificaciones
    path: "/desconection",
    name: "Cerrar sesión",
    icon: PowerSettingsNewOutlinedIcon,
    component: CerrarSesion,
    layout: "/admin"
  }
];


export const dashboardRoutes2 = [
  {
    //Conection!
    path: "conection",
    name: "Por favor inicia sesión desde la página principal: www.daikiry.cl",
    icon: Notifications,
    component: InicioSesion,
    layout: "/user"
  }]
//SubRutas, acceso por componentes
  export const dashboardRoutes3 = [
    {
      path: "/camara/:id",
      name: "Cámara",
      component: MostrarCamara,
      layout: "/admin"
    },
    {
      path: "/camara/compartida/:id",
      name: "Cámara compartida",
      component: MostrarCamara,
      layout: "/admin"
    },
    {
      path: "/compartir/:id",
      name: "Compartir",
      component: Compartir,
      layout: "/admin"
    },
    {
      path: "/compartir/:id/qr",
      name: "QR",
      component: shareQrCode,
      layout: "/admin"
    }
  ]