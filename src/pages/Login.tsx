import { useState } from "react";
import { browserLocale, tx } from "../i18n/copy";
import { signIn } from "../supabase";

export function PrivateLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const locale = browserLocale();
  return (
    <main className="setup-shell compact-setup">
      <section className="setup-card">
        <div className="brand-row">
          <img className="brand-small" src="/assets/productivity-symbol-ui-v2.png" alt="" />
          <strong>Productivity</strong>
        </div>
        <h1>{tx(locale, "privateAccess")}</h1>
        <p>{tx(locale, "privateAccessHint")}</p>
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
                  : tx(locale, "signInFailed"),
              );
            } finally {
              setBusy(false);
            }
          }}
        >
          <label>
            {tx(locale, "email")}
            <input
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>
          <label>
            {tx(locale, "password")}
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
            {busy ? tx(locale, "signingIn") : tx(locale, "signIn")}
          </button>
        </form>
      </section>
    </main>
  );
}
