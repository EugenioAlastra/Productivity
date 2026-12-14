import { browserLocale, tx } from "./i18n/copy";
import { useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "./db";
import {
  currentSyncState,
  initializeSync,
  supabaseConfigured,
  type SyncViewState,
} from "./supabase";
import { Workspace } from "./app/Workspace";
import { useProfileTheme } from "./app/theme";
import { PROFILE_ID, SETUP_VERSION, createDefaultProfile } from "./app/shared";
import { PrivateLogin } from "./pages/Login";
import { Onboarding } from "./pages/Onboarding";

export function App() {
  const [syncState, setSyncState] = useState(currentSyncState);
  const profile = useLiveQuery(
    () => db.profiles.get(PROFILE_ID),
    [syncState.storageScope],
    null,
  );
  useProfileTheme(profile);
  const syncRequired =
    supabaseConfigured && import.meta.env.VITE_SYNC_REQUIRED === "true";
  useEffect(() => {
    if (
      profile === undefined &&
      (!syncRequired || (syncState.session && syncState.hydrated))
    )
      void db.profiles.put(createDefaultProfile());
  }, [profile, syncRequired, syncState.session, syncState.hydrated]);
  useEffect(() => {
    const update = (event: Event) =>
      setSyncState((event as CustomEvent<SyncViewState>).detail);
    window.addEventListener("productivity:sync-state", update);
    void initializeSync();
    return () => window.removeEventListener("productivity:sync-state", update);
  }, []);
  if (syncRequired && !syncState.initialized)
    return <main className="loading">Productivity…</main>;
  if (syncRequired && !syncState.session) return <PrivateLogin />;
  if (syncRequired && !profile && !syncState.hydrated)
    return <main className="loading">{tx(browserLocale(), "syncingData")}</main>;
  if (!profile) return <main className="loading">Productivity…</main>;
  if (!profile.onboardingDone || profile.setupVersion < SETUP_VERSION)
    return <Onboarding profile={profile} />;
  return (
    <Workspace
      key={syncState.storageScope}
      profile={profile}
      syncState={syncState}
    />
  );
}
