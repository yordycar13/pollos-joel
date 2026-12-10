import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  LockKeyhole,
  LogIn,
  Mail,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import Logo from "../components/Logo";
import {
  IS_LIVE,
  MIN_PASSWORD_LENGTH,
  registerAdmin,
  signInAdmin,
} from "../lib/adminAuth";

export default function AdminLogin() {
  const navigate = useNavigate();
  const location = useLocation();
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const isRegister = mode === "register";
  const destination = location.state?.from || "/admin/products";

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError("");
    setNotice("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setNotice("");

    if (isRegister && password !== confirmPassword) {
      setError("Las contraseñas no coinciden.");
      return;
    }

    setLoading(true);
    try {
      if (isRegister) {
        const result = await registerAdmin(email, password);
        if (result.session) {
          navigate(destination, { replace: true });
        } else {
          setNotice(
            "Cuenta creada. Revisá tu correo de Gmail para confirmar la cuenta y después iniciá sesión."
          );
          setMode("login");
        }
      } else {
        await signInAdmin(email, password);
        navigate(destination, { replace: true });
      }
    } catch (err) {
      console.error(err);
      const message = err.message || "No pudimos validar tus datos.";
      setError(
        message.includes("Invalid login credentials")
          ? "El correo o la contraseña no son correctos."
          : message.includes("User already registered")
          ? "Ya existe una cuenta con ese correo."
          : message
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-night text-paper">
      <div className="halftone absolute inset-0 opacity-25" aria-hidden="true" />
      <div className="stripes-yellow absolute inset-x-0 top-0 z-10 h-2" aria-hidden="true" />

      <header className="relative z-20 border-b border-[#3a2817] bg-night-soft/90">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4">
          <Link
            to="/"
            className="group flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-paper/75 transition-colors hover:text-brand-yellow"
          >
            <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
            Volver al inicio
          </Link>
          <div className="flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#9c8265]">
            <ShieldCheck className="h-4 w-4 text-leaf" /> Panel protegido
          </div>
        </div>
      </header>

      <main className="relative z-20 mx-auto flex min-h-[calc(100vh-73px)] max-w-6xl items-center justify-center px-4 py-10">
        <div className="grid w-full max-w-4xl overflow-hidden rounded-2xl border-2 border-[#463222] bg-night-soft shadow-2xl lg:grid-cols-[0.9fr_1.1fr]">
          <section className="relative hidden overflow-hidden border-r-2 border-[#463222] bg-brand-red p-8 lg:flex lg:flex-col lg:justify-between">
            <div className="halftone absolute inset-0 opacity-30" aria-hidden="true" />
            <div className="relative">
              <Logo className="h-16 w-16 border-4 border-brand-yellow shadow-[0_6px_0_#7f1d1d]" />
              <p className="mt-6 text-xs font-extrabold uppercase tracking-[0.35em] text-brand-yellow">
                Pollos Joel
              </p>
              <h1 className="mt-2 font-display text-4xl uppercase leading-tight text-cream">
                Gestión del
                <span className="block text-brand-yellow">Panel Admin</span>
              </h1>
              <p className="mt-5 text-sm font-semibold leading-relaxed text-cream/85">
                Ingresá con tu correo de Gmail para administrar productos, caja y
                cocina.
              </p>
            </div>
            <div className="relative rounded-xl border-2 border-brand-yellow/50 bg-brand-red-deep/45 p-4">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-brand-yellow">
                <LockKeyhole className="h-4 w-4" /> Acceso del equipo
              </div>
              <p className="mt-2 text-xs font-semibold leading-relaxed text-cream/75">
                Las credenciales se validan de forma segura con Supabase Auth.
                {IS_LIVE ? "" : " Actualmente estás viendo el modo demo local."}
              </p>
            </div>
          </section>

          <section className="p-6 sm:p-9">
            <div className="mb-7">
              <p className="text-xs font-extrabold uppercase tracking-[0.25em] text-cobre">
                {isRegister ? "Crear cuenta" : "Bienvenido"}
              </p>
              <h2 className="mt-1 font-display text-3xl uppercase tracking-wide text-paper">
                {isRegister ? "Registro del equipo" : "Iniciar sesión"}
              </h2>
              <p className="mt-2 text-sm font-semibold text-[#9c8265]">
                {isRegister
                  ? "Registrá un correo de Gmail y una contraseña segura."
                  : "Usá el correo y la contraseña registrados para el panel."}
              </p>
            </div>

            <div className="mb-6 grid grid-cols-2 rounded-xl border-2 border-[#463222] bg-[#241812] p-1">
              <button
                type="button"
                onClick={() => switchMode("login")}
                className={`flex cursor-pointer items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-xs font-extrabold uppercase tracking-wider transition-colors ${
                  !isRegister
                    ? "bg-brand-yellow text-ink"
                    : "text-[#9c8265] hover:text-paper"
                }`}
              >
                <LogIn className="h-4 w-4" /> Entrar
              </button>
              <button
                type="button"
                onClick={() => switchMode("register")}
                className={`flex cursor-pointer items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-xs font-extrabold uppercase tracking-wider transition-colors ${
                  isRegister
                    ? "bg-brand-yellow text-ink"
                    : "text-[#9c8265] hover:text-paper"
                }`}
              >
                <UserPlus className="h-4 w-4" /> Registrarse
              </button>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-4 flex items-start gap-2 rounded-lg border-2 border-brand-red bg-brand-red/10 p-3 text-sm font-bold text-[#fca5a5]"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                {error}
              </div>
            )}

            {notice && (
              <div
                role="status"
                className="mb-4 flex items-start gap-2 rounded-lg border-2 border-leaf bg-leaf/10 p-3 text-sm font-bold text-[#86efac]"
              >
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
                {notice}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <label className="block">
                <span className="mb-1.5 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#d6b98c]">
                  <Mail className="h-3.5 w-3.5 text-brand-yellow" /> Correo de Gmail
                </span>
                <input
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="equipo@gmail.com"
                  className="dark-input input-field w-full"
                />
              </label>

              <label className="block">
                <span className="mb-1.5 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#d6b98c]">
                  <KeyRound className="h-3.5 w-3.5 text-brand-yellow" /> Contraseña
                </span>
                <span className="relative block">
                  <input
                    type={showPassword ? "text" : "password"}
                    autoComplete={isRegister ? "new-password" : "current-password"}
                    required
                    minLength={MIN_PASSWORD_LENGTH}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder={`Mínimo ${MIN_PASSWORD_LENGTH} caracteres`}
                    className="dark-input input-field w-full pr-12"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                    className="absolute right-1 top-1 flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-[#9c8265] transition-colors hover:bg-[#463222] hover:text-brand-yellow"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </span>
                {isRegister && (
                  <span className="mt-1.5 block text-xs font-semibold text-[#9c8265]">
                    Debe tener al menos {MIN_PASSWORD_LENGTH} caracteres.
                  </span>
                )}
              </label>

              {isRegister && (
                <label className="block">
                  <span className="mb-1.5 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#d6b98c]">
                    <LockKeyhole className="h-3.5 w-3.5 text-brand-yellow" /> Confirmar contraseña
                  </span>
                  <input
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    minLength={MIN_PASSWORD_LENGTH}
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    placeholder="Repetí tu contraseña"
                    className="dark-input input-field w-full"
                  />
                </label>
              )}

              <button
                type="submit"
                disabled={loading}
                className="btn-chunky btn-chunky-yellow flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand-yellow py-3.5 font-display text-lg uppercase tracking-wider text-ink disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" /> Validando…
                  </>
                ) : isRegister ? (
                  <>
                    <UserPlus className="h-5 w-5" /> Crear cuenta
                  </>
                ) : (
                  <>
                    <LogIn className="h-5 w-5" /> Entrar al panel
                  </>
                )}
              </button>
            </form>

            <p className="mt-5 text-center text-xs font-semibold leading-relaxed text-[#6b5540]">
              {isRegister
                ? "Al registrarte, el acceso quedará habilitado para tu cuenta."
                : "¿Todavía no tenés cuenta? Usá la pestaña Registrarse."}
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
