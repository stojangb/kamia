import {
  collection,
  doc,
  setDoc,
  addDoc,
  deleteDoc,
  getDoc,
  onSnapshot,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
  Timestamp,
} from "firebase/firestore";
import { useFirestore, useUser } from "reactfire";
import { useEffect, useState } from "react";

export const colCamaras = (db, uid) => collection(db, "users", uid, "camaras");
export const colCompartidas = (db, uid) =>
  collection(db, "users", uid, "camarasCompartidas");
export const colEventos = (db, uid) => collection(db, "users", uid, "eventos");
export const colNotificaciones = (db, uid) =>
  collection(db, "users", uid, "notificaciones");
export const colClips = (db, uid) => collection(db, "users", uid, "clips");
export const docPerfil = (db, uid) => doc(db, "users", uid);

export {
  serverTimestamp,
  Timestamp,
  addDoc,
  deleteDoc,
  setDoc,
  getDoc,
  query,
  where,
  orderBy,
  limit,
  doc,
};

export function useColeccion(colRef, deps = []) {
  const [docs, setDocs] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);
  const path = colRef ? colRef.path : null;
  useEffect(() => {
    if (!path) return undefined;
    setCargando(true);
    const unsub = onSnapshot(
      colRef,
      (snap) => {
        setDocs(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setCargando(false);
        setError(null);
      },
      (err) => {
        setError(err);
        setCargando(false);
      }
    );
    return () => unsub();
  }, [path, ...deps]);
  return { docs, cargando, error };
}

export function usePerfil() {
  const db = useFirestore();
  const user = useUser();
  const [perfil, setPerfil] = useState(null);
  const [cargando, setCargando] = useState(true);
  useEffect(() => {
    if (!user?.uid) return undefined;
    const ref = docPerfil(db, user.uid);
    const unsub = onSnapshot(ref, (snap) => {
      setPerfil(snap.exists() ? { id: snap.id, ...snap.data() } : null);
      setCargando(false);
    });
    return () => unsub();
  }, [db, user?.uid]);
  return { perfil, cargando };
}

export async function registrarEmailUsuario(db, user) {
  if (!user?.email) return;
  const email = user.email.toLowerCase();
  await setDoc(
    doc(db, "emails", email),
    { uid: user.uid, email: user.email, actualizadoEn: serverTimestamp() },
    { merge: true }
  );
}

export async function buscarUidPorEmail(db, email) {
  const snap = await getDoc(doc(db, "emails", (email || "").trim().toLowerCase()));
  if (!snap.exists()) return null;
  return snap.data().uid;
}

export async function crearNotificacion(db, destinoUid, datos) {
  await addDoc(colNotificaciones(db, destinoUid), {
    leida: false,
    fecha: serverTimestamp(),
    ...datos,
  });
}

export function formatearFecha(ts) {
  if (!ts) return "—";
  const d = ts.toDate ? ts.toDate() : new Date(ts);
  return d.toLocaleString("es-CL", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatearTamano(bytes) {
  if (!bytes && bytes !== 0) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function esDireccionValida(valor) {
  const v = (valor || "").trim();
  if (!v) return false;
  if (/^(rtsp|https?):\/\//i.test(v)) return true;
  return /^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}(:\d+)?(\/.*)?$/.test(v) || /^\d{1,3}(\.\d{1,3}){3}(:\d+)?(\/.*)?$/.test(v);
}
