// =============================================================
// Autenticación del panel administrativo.
// En producción usa Supabase Auth (correo + contraseña).
// Sin credenciales de Supabase funciona en modo demo local.
// =============================================================
import { getSupabase, IS_LIVE } from "./supabase";

const DEMO_USERS_KEY = "pj_admin_users_v1";
const DEMO_SESSION_KEY = "pj_admin_session_v1";
const MIN_PASSWORD_LENGTH = 8;

function readLS(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeLS(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

async function hashPassword(password, salt = "pollos-joel-demo-v1") {
  const bytes = new TextEncoder().encode(`${salt}:${password}`);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export function validateAdminCredentials(email, password) {
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail) return "Ingresá tu correo de Gmail.";
  if (!normalizedEmail.endsWith("@gmail.com")) {
    return "Por ahora solo se permiten cuentas de Gmail (@gmail.com).";
  }
  if (!password || password.length < MIN_PASSWORD_LENGTH) {
    return "La contraseña debe tener al menos 8 caracteres.";
  }
  return null;
}

export async function registerAdmin(email, password) {
  const validationError = validateAdminCredentials(email, password);
  if (validationError) throw new Error(validationError);

  const normalizedEmail = email.trim().toLowerCase();
  const db = getSupabase();
  if (db) {
    const { data, error } = await db.auth.signUp({
      email: normalizedEmail,
      password,
      options: {
        data: { role: "admin" },
        emailRedirectTo: `${window.location.origin}/admin/login`,
      },
    });
    if (error) throw new Error(error.message);
    return { session: data.session, email: normalizedEmail };
  }

  const users = readLS(DEMO_USERS_KEY, []);
  if (users.some((user) => user.email === normalizedEmail)) {
    throw new Error("Ya existe una cuenta con ese correo.");
  }
  users.push({
    email: normalizedEmail,
    passwordHash: await hashPassword(password),
    createdAt: new Date().toISOString(),
  });
  writeLS(DEMO_USERS_KEY, users);
  writeLS(DEMO_SESSION_KEY, { email: normalizedEmail, demo: true });
  return { session: { demo: true }, email: normalizedEmail };
}

export async function signInAdmin(email, password) {
  const validationError = validateAdminCredentials(email, password);
  if (validationError) throw new Error(validationError);

  const normalizedEmail = email.trim().toLowerCase();
  const db = getSupabase();
  if (db) {
    const { data, error } = await db.auth.signInWithPassword({
      email: normalizedEmail,
      password,
    });
    if (error) throw new Error(error.message);
    return { session: data.session, email: data.user?.email || normalizedEmail };
  }

  const users = readLS(DEMO_USERS_KEY, []);
  const user = users.find((item) => item.email === normalizedEmail);
  const passwordHash = await hashPassword(password);
  if (!user || user.passwordHash !== passwordHash) {
    throw new Error("El correo o la contraseña no son correctos.");
  }
  const session = { email: normalizedEmail, demo: true };
  writeLS(DEMO_SESSION_KEY, session);
  return { session, email: normalizedEmail };
}

export async function getAdminSession() {
  const db = getSupabase();
  if (db) {
    const { data } = await db.auth.getSession();
    return data.session
      ? { email: data.session.user.email, userId: data.session.user.id, demo: false }
      : null;
  }
  return readLS(DEMO_SESSION_KEY, null);
}

export async function signOutAdmin() {
  const db = getSupabase();
  if (db) {
    const { error } = await db.auth.signOut();
    if (error) throw new Error(error.message);
    return;
  }
  localStorage.removeItem(DEMO_SESSION_KEY);
}

export { IS_LIVE, MIN_PASSWORD_LENGTH };