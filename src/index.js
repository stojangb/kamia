import React, { Suspense } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { FirebaseAppProvider, AuthProvider, FirestoreProvider } from 'reactfire';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import { DB_CONFIG } from './config/config.js';
import Admin from "layouts/Admin.js";
import User from "layouts/User.js";
import "assets/css/material-dashboard-react.css?v=1.8.0";

const app = initializeApp(DB_CONFIG);
const auth = getAuth(app);
const firestore = getFirestore(app);
const appTheme = createTheme();

const root = createRoot(document.getElementById("root"));
root.render(
  <ThemeProvider theme={appTheme}>
  <FirebaseAppProvider firebaseApp={app}>
    <AuthProvider sdk={auth}>
      <FirestoreProvider sdk={firestore}>
        <Suspense fallback={<div>Conectando...</div>}>
          <Router>
            <Routes>
              <Route path="/admin/*" element={<Admin />} />
              <Route path="/user/*" element={<User />} />
              <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
            </Routes>
          </Router>
        </Suspense>
      </FirestoreProvider>
    </AuthProvider>
  </FirebaseAppProvider>
  </ThemeProvider>
);
