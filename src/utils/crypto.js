const STORAGE_KEY = "kamia_cam_key_v1";

function toB64(bytes) {
  let s = "";
  bytes.forEach((b) => (s += String.fromCharCode(b)));
  return btoa(s);
}

function fromB64(b64) {
  const s = atob(b64);
  const bytes = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) bytes[i] = s.charCodeAt(i);
  return bytes;
}

async function getOrCreateKey() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw) {
    return crypto.subtle.importKey("raw", fromB64(raw), { name: "AES-GCM" }, false, [
      "encrypt",
      "decrypt",
    ]);
  }
  const key = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, [
    "encrypt",
    "decrypt",
  ]);
  const exported = await crypto.subtle.exportKey("raw", key);
  localStorage.setItem(STORAGE_KEY, toB64(new Uint8Array(exported)));
  return key;
}

export async function encryptSecret(plain) {
  if (!plain) return null;
  const key = await getOrCreateKey();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    new TextEncoder().encode(plain)
  );
  return { iv: toB64(iv), data: toB64(new Uint8Array(data)) };
}

export async function decryptSecret(payload) {
  if (!payload || !payload.iv || !payload.data) return "";
  try {
    const key = await getOrCreateKey();
    const plain = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: fromB64(payload.iv) },
      key,
      fromB64(payload.data)
    );
    return new TextDecoder().decode(plain);
  } catch {
    return "";
  }
}
