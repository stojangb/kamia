import React, { useState } from "react";
import Button from "components/CustomButtons/Button.js";
import { useAuth, useUser } from 'reactfire';
import { signOut } from 'firebase/auth';

export default function CerrarSesion() {
  const auth = useAuth();
  const user = useUser();

  const logout = async () => { await signOut(auth); };

  return (
    <div>
      <br />
      {user && <Button onClick={logout} color="primary">Cerrar Sesion</Button>}
      <br />
      Conectado como: {user && user.email}
    </div>
  );
}
