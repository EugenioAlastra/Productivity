import { useState } from "react";
import { signIn } from "../supabase";

export function PrivateLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <main className="setup-shell compact-setup">
      <section className="setup-card">
        <div className="brand-row">
          <img className="brand-small" src="/assets/productivity-symbol-ui-v2.png" alt="" />
          <strong>Productivity</strong>
        </div>
        <h1>Acceso privado</h1>
        <p>
          Iniciá sesión con el único usuario autorizado. La sesión permanecerá
          activa en este dispositivo.
        </p>
        <form
          onSubmit={async (event) => {
            event.preventDefault();
            setBusy(true);
            setError("");
            try {
              await signIn(email.trim(), password);
            } catch (reason) {
              setError(
                reason instanceof Error
                  ? reason.message
                  : "No se pudo iniciar sesión.",
              );
            } finally {
              setBusy(false);
            }
          }}
        >
          <label>
            Correo
            <input
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>
          <label>
            Contraseña
            <input
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>
          {error && <p className="setup-error" role="alert">{error}</p>}
          <button className="primary" disabled={busy}>
            {busy ? "Ingresando…" : "Ingresar"}
          </button>
        </form>
      </section>
    </main>
  );
}
