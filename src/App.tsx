import { useEffect, useRef, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import {
  Archive,
  BarChart3,
  Check,
  ChevronLeft,
  ChevronRight,
  CirclePlus,
  Download,
  Flame,
  Languages,
  Menu,
  Moon,
  Palette,
  Settings,
  Share2,
  Sun,
  Target,
  Trash2,
  Volume2,
  WalletCards,
} from "lucide-react";
import { createId, db } from "./db";
import type {
  Area,
  AreaStatus,
  FinancialClassification,
  FinancialTransaction,
  Habit,
  HabitLog,
  Profile,
  Project,
  Theme,
  UsdHoldings,
  UsdInvestment,
} from "./domain";
import {
  equalWeights,
  expectedQuarterProgress,
  financialSummary,
  isHabitScheduled,
  localDate,
  objectiveProgress,
  progressStatus,
  quarterFor,
  quartersForYear,
} from "./domain";
import {
  classificationDistribution,
  usdHoldingsSummary,
  type DistributionItem,
} from "./financeAnalytics";
import { habitCompletionHistory, type HabitHistoryPoint } from "./habitAnalytics";
import { formatDisplayDate, parseDisplayDate } from "./dates";
import {
  currentSyncState,
  initializeSync,
  signIn,
  signOut,
  supabaseConfigured,
  synchronize,
  type SyncViewState,
} from "./supabase";

type Tab = "today" | "goals" | "habits" | "finance" | "progress" | "settings";
type Locale = Profile["language"];
const PROFILE_ID = "local-user";
const SETUP_VERSION = 2;
const colors = [
  "#c7a75a",
  "#5b9cf6",
  "#52b788",
  "#d66d75",
  "#a78bfa",
  "#f59e0b",
];

const copy = {
  es: {
    today: "Hoy",
    goals: "Objetivos",
    habits: "Hábitos",
    finance: "Finanzas",
    progress: "Progreso",
    settings: "Configuración",
    more: "Más",
    hello: "Buen día",
    dayState: "Tu trimestre avanza con cada acción confirmada.",
    habitsToday: "Hábitos de hoy",
    noHabits: "No hay hábitos programados para hoy.",
    createHabit: "Crear hábito",
    completed: "completados",
    monthlyFinance: "Resumen financiero mensual",
    income: "Ingresos",
    expenses: "Gastos",
    balance: "Balance",
    addTransaction: "Registrar movimiento",
    editMovement: "Editar movimiento",
    viewFinance: "Ver finanzas",
    overall: "Estado general",
    actual: "Progreso real",
    expected: "Progreso esperado",
    difference: "Diferencia",
    viewProgress: "Ver progreso completo",
    noGoals: "Creá objetivos para calcular tu progreso general.",
    good: "Bien",
    fair: "Más o menos",
    poor: "Mal",
    done: "Completado",
    areasGoals: "Áreas y objetivos",
    addArea: "Añadir área",
    currentQuarter: "Trimestre actual",
    allAreas: "Todas las áreas",
    editArea: "Editar área",
    editOutcome: "Editar resultado trimestral",
    addGoal: "Añadir objetivo",
    daysLeft: "días restantes",
    goal: "OBJETIVO",
    pending: "Pendiente",
    overdue: "Vencido",
    complete: "Completar",
    reopen: "Reabrir",
    edit: "Editar",
    archive: "Archivar",
    remove: "Eliminar",
    criterion: "Se considera cumplido cuando:",
    habitsLinked: "Hábitos relacionados",
    start: "INICIO",
    end: "FINAL",
    currentDay: "HOY",
    consistency: "Constancia",
    habitHelp: "Marcá acciones concretas y observá tu consistencia.",
    addHabit: "Añadir hábito",
    allAreasFilter: "Todas las áreas",
    history: "Historial",
    habitCompliance: "Cumplimiento de hábitos",
    completedHabits: "Hábitos cumplidos",
    scheduledHabits: "Hábitos programados",
    personalFinance: "Finanzas personales locales",
    financeHelp:
      "Registro descriptivo sin conexión bancaria ni asesoramiento financiero.",
    movements: "Movimientos",
    noMovements: "Todavía no hay movimientos.",
    month: "Mes",
    year: "Año",
    incomeDistribution: "Distribución de ingresos",
    expenseDistribution: "Distribución de gastos",
    noIncomeRecorded: "Sin ingresos registrados",
    noExpensesRecorded: "Sin gastos registrados",
    usdHoldings: "Patrimonio en dólares",
    usdSavings: "Dólares ahorrados",
    usdInvestments: "Dólares invertidos",
    investedCapital: "Capital invertido",
    currentValue: "Valor actual",
    gain: "Ganancia",
    loss: "Pérdida",
    totalHoldings: "Patrimonio total",
    lastUpdated: "Última actualización",
    addInvestment: "Añadir inversión",
    editInvestment: "Editar inversión",
    noInvestments: "Sin inversiones registradas",
    investmentType: "Tipo o categoría",
    note: "Nota opcional",
    usdManualNotice:
      "Valores cargados manualmente; pueden no representar una cotización o valuación en tiempo real.",
    duplicate: "Duplicar",
    movement: "Movimiento",
    actions: "Acciones",
    progressByArea: "Progreso por áreas",
    howCalculated: "¿Cómo se calcula?",
    calculationHelp:
      "Cada objetivo activo pesa lo mismo. El progreso del área es la proporción de objetivos completados.",
    statistics: "Estadísticas",
    preferences: "Preferencias",
    appearance: "Apariencia",
    language: "Idioma",
    accent: "Color principal",
    notifications: "Notificaciones",
    notificationHelp: "Avisos locales de hábitos y revisiones.",
    enableNotifications: "Activar notificaciones",
    data: "Datos",
    export: "Exportar datos",
    share: "Compartir Productivity",
    newArea: "Nueva área",
    name: "Nombre",
    description: "Descripción opcional",
    desiredState: "Resultado final del trimestre",
    color: "Color",
    cancel: "Cancelar",
    save: "Guardar",
    permanentDelete: "Eliminar o reasignar",
    newGoal: "Nuevo objetivo",
    editGoal: "Editar objetivo",
    deadline: "Fecha límite",
    details: "Más detalles",
    measurable: "Resultado medible",
    completionCriterion: "Criterio de cumplimiento",
    reason: "Motivo",
    deadlineWarning: "La fecha debe estar dentro del trimestre seleccionado.",
    newHabit: "Nuevo hábito",
    editHabit: "Editar hábito",
    area: "Área",
    linkedGoal: "Objetivo relacionado",
    none: "Ninguno",
    frequency: "Frecuencia",
    daily: "Todos los días",
    weekdays: "Días hábiles",
    weekly: "Cantidad semanal",
    timesWeek: "Veces por semana",
    newMovement: "Nuevo movimiento",
    type: "Tipo",
    expense: "Gasto",
    incomeOne: "Ingreso",
    amount: "Importe",
    date: "Fecha",
    category: "Categoría",
    classification: "Clasificación",
    descriptionField: "Descripción",
    payment: "Medio de pago",
    confirmMovement: "Confirmar movimiento",
    confirm: "Confirmar",
    fixed: "Fijo",
    variable: "Variable",
    smallExpense: "Gasto hormiga",
    occasional: "Eventual",
    currentMonth: "Mes actual",
    previousYear: "Año anterior",
    nextYear: "Año siguiente",
    previousDay: "Día anterior",
    nextDay: "Día siguiente",
    onTrack: "En orden",
    atRisk: "En riesgo",
    ahead: "Adelantado",
    statusCompleted: "Cumplido",
    archivedGoals: "Objetivos archivados",
    restore: "Restaurar",
    light: "Claro",
    dark: "Oscuro",
    system: "Sistema",
  },
  en: {
    today: "Today",
    goals: "Goals",
    habits: "Habits",
    finance: "Finance",
    progress: "Progress",
    settings: "Settings",
    more: "More",
    hello: "Good day",
    dayState: "Your quarter moves forward with every confirmed action.",
    habitsToday: "Today's habits",
    noHabits: "There are no habits scheduled for today.",
    createHabit: "Create habit",
    completed: "completed",
    monthlyFinance: "Monthly financial summary",
    income: "Income",
    expenses: "Expenses",
    balance: "Balance",
    addTransaction: "Add transaction",
    editMovement: "Edit transaction",
    viewFinance: "View finance",
    overall: "Overall status",
    actual: "Actual progress",
    expected: "Expected progress",
    difference: "Difference",
    viewProgress: "View full progress",
    noGoals: "Create goals to calculate your overall progress.",
    good: "Good",
    fair: "Fair",
    poor: "Poor",
    done: "Completed",
    areasGoals: "Areas and goals",
    addArea: "Add area",
    currentQuarter: "Current quarter",
    allAreas: "All areas",
    editArea: "Edit area",
    editOutcome: "Edit quarterly outcome",
    addGoal: "Add goal",
    daysLeft: "days left",
    goal: "GOAL",
    pending: "Pending",
    overdue: "Overdue",
    complete: "Complete",
    reopen: "Reopen",
    edit: "Edit",
    archive: "Archive",
    remove: "Delete",
    criterion: "Completion criterion:",
    habitsLinked: "Related habits",
    start: "START",
    end: "END",
    currentDay: "TODAY",
    consistency: "Consistency",
    habitHelp: "Track concrete actions and see your consistency.",
    addHabit: "Add habit",
    allAreasFilter: "All areas",
    history: "History",
    habitCompliance: "Habit completion",
    completedHabits: "Completed habits",
    scheduledHabits: "Scheduled habits",
    personalFinance: "Local personal finance",
    financeHelp:
      "Descriptive records without bank connections or financial advice.",
    movements: "Transactions",
    noMovements: "There are no transactions yet.",
    month: "Month",
    year: "Year",
    incomeDistribution: "Income distribution",
    expenseDistribution: "Expense distribution",
    noIncomeRecorded: "No income recorded",
    noExpensesRecorded: "No expenses recorded",
    usdHoldings: "USD holdings",
    usdSavings: "USD savings",
    usdInvestments: "USD investments",
    investedCapital: "Invested capital",
    currentValue: "Current value",
    gain: "Gain",
    loss: "Loss",
    totalHoldings: "Total holdings",
    lastUpdated: "Last updated",
    addInvestment: "Add investment",
    editInvestment: "Edit investment",
    noInvestments: "No investments recorded",
    investmentType: "Type or category",
    note: "Optional note",
    usdManualNotice:
      "Values are entered manually and may not represent real-time prices or valuations.",
    duplicate: "Duplicate",
    movement: "Movement",
    actions: "Actions",
    progressByArea: "Progress by area",
    howCalculated: "How is it calculated?",
    calculationHelp:
      "Every active goal has equal weight. Area progress is the share of completed goals.",
    statistics: "Statistics",
    preferences: "Preferences",
    appearance: "Appearance",
    language: "Language",
    accent: "Accent color",
    notifications: "Notifications",
    notificationHelp: "Local reminders for habits and reviews.",
    enableNotifications: "Enable notifications",
    data: "Data",
    export: "Export data",
    share: "Share Productivity",
    newArea: "New area",
    name: "Name",
    description: "Optional description",
    desiredState: "Quarterly final outcome",
    color: "Color",
    cancel: "Cancel",
    save: "Save",
    permanentDelete: "Delete or reassign",
    newGoal: "New goal",
    editGoal: "Edit goal",
    deadline: "Deadline",
    details: "More details",
    measurable: "Measurable result",
    completionCriterion: "Completion criterion",
    reason: "Reason",
    deadlineWarning: "The deadline must be within the selected quarter.",
    newHabit: "New habit",
    editHabit: "Edit habit",
    area: "Area",
    linkedGoal: "Related goal",
    none: "None",
    frequency: "Frequency",
    daily: "Every day",
    weekdays: "Weekdays",
    weekly: "Weekly count",
    timesWeek: "Times per week",
    newMovement: "New transaction",
    type: "Type",
    expense: "Expense",
    incomeOne: "Income",
    amount: "Amount",
    date: "Date",
    category: "Category",
    classification: "Classification",
    descriptionField: "Description",
    payment: "Payment method",
    confirmMovement: "Confirm transaction",
    confirm: "Confirm",
    fixed: "Fixed",
    variable: "Variable",
    smallExpense: "Ant expense",
    occasional: "Occasional",
    currentMonth: "Current month",
    previousYear: "Previous year",
    nextYear: "Next year",
    previousDay: "Previous day",
    nextDay: "Next day",
    onTrack: "On track",
    atRisk: "At risk",
    ahead: "Ahead",
    statusCompleted: "Completed",
    archivedGoals: "Archived goals",
    restore: "Restore",
    light: "Light",
    dark: "Dark",
    system: "System",
  },
} as const;
type CopyKey = keyof typeof copy.es;
const tx = (locale: Locale, key: CopyKey) => copy[locale][key];

const defaultProfile: Profile = {
  id: PROFILE_ID,
  nickname: "",
  onboardingDone: false,
  setupVersion: 0,
  theme: "dark",
  accent: "#c7a75a",
  language: navigator.language.startsWith("en") ? "en" : "es",
  notificationsEnabled: true,
};

export function App() {
  const profile = useLiveQuery(() => db.profiles.get(PROFILE_ID), [], null);
  const [syncState, setSyncState] = useState(currentSyncState);
  const syncRequired =
    supabaseConfigured && import.meta.env.VITE_SYNC_REQUIRED === "true";
  useEffect(() => {
    if (
      profile === undefined &&
      (!syncRequired || (syncState.session && syncState.hydrated))
    )
      void db.profiles.put(defaultProfile);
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
    return <main className="loading">Sincronizando…</main>;
  if (!profile) return <main className="loading">Productivity…</main>;
  if (!profile.onboardingDone || profile.setupVersion < SETUP_VERSION)
    return <Onboarding profile={profile} />;
  return <Workspace profile={profile} syncState={syncState} />;
}

function PrivateLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <main className="setup-shell compact-setup">
      <section className="setup-card">
        <div className="brand-row">
          <img className="brand-small" src="/assets/productivity-symbol-ui.png" alt="" />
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

function Onboarding({ profile }: { profile: Profile }) {
  const locale = profile.language;
  const quarter = quarterFor();
  const [nickname, setNickname] = useState(profile.nickname);
  const [areaName, setAreaName] = useState("");
  const [desiredState, setDesiredState] = useState("");
  const [areaId] = useState(createId);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const savingRef = useRef(false);
  const finish = async () => {
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    setSaveError("");
    const now = new Date().toISOString();
    try {
      await withTimeout(
        db.transaction(
          "rw",
          [db.profiles, db.quarters, db.areas],
          async () => {
            await db.quarters.put({
              ...quarter,
              reviewCompleted: false,
              createdAt: now,
            });
            if (areaName.trim())
              await db.areas.put({
                id: areaId,
                quarterId: quarter.id,
                year: Number(quarter.id.slice(0, 4)),
                name: areaName.trim(),
                desiredState: desiredState.trim(),
                color: colors[0],
                archived: false,
                createdAt: now,
              });
            await db.profiles.put({
              ...profile,
              nickname: nickname.trim(),
              onboardingDone: true,
              setupVersion: SETUP_VERSION,
            });
          },
        ),
        12_000,
      );
      setSaving(false);
      savingRef.current = false;
    } catch (error) {
      if (import.meta.env.DEV)
        console.error("Onboarding save failed", {
          type: error instanceof Error ? error.name : "UnknownError",
          message: error instanceof Error ? error.message : String(error),
        });
      setSaveError(
        locale === "es"
          ? "No pudimos guardar la configuración. Intentá nuevamente."
          : "We couldn't save your setup. Please try again.",
      );
      setSaving(false);
      savingRef.current = false;
    }
  };
  return (
    <main className="setup-shell compact-setup">
      <div className="brand-row">
        <img
          className="brand-small"
          src="/assets/productivity-symbol-ui.png"
          alt=""
        />
        <strong>Productivity</strong>
      </div>
      <section className="setup-card">
        <h1>
          {locale === "es" ? "Prepará tu trimestre" : "Set up your quarter"}
        </h1>
        <p>
          {locale === "es"
            ? "Empezá con tu nombre y una primera área. Podrás completar el resto después."
            : "Start with your name and one area. You can complete the rest later."}
        </p>
        <label>
          {locale === "es" ? "Nombre o apodo" : "Name or nickname"}
          <input
            autoFocus
            value={nickname}
            onChange={(event) => setNickname(event.target.value)}
          />
        </label>
        <label>
          {locale === "es" ? "Primera área" : "First area"}
          <input
            placeholder={locale === "es" ? "Ej.: Estudios" : "E.g. Studies"}
            value={areaName}
            onChange={(event) => setAreaName(event.target.value)}
          />
        </label>
        <label>
          {tx(locale, "desiredState")}
          <textarea
            value={desiredState}
            onChange={(event) => setDesiredState(event.target.value)}
          />
        </label>
        <button
          type="button"
          className="primary"
          disabled={!nickname.trim() || saving}
          aria-busy={saving}
          onClick={() => void finish()}
        >
          {saving
            ? locale === "es"
              ? "Guardando…"
              : "Saving…"
            : locale === "es"
              ? "Entrar a Productivity"
              : "Enter Productivity"}
        </button>
        {saveError && (
          <p className="setup-error" role="alert">
            {saveError}
          </p>
        )}
      </section>
    </main>
  );
}

function Workspace({
  profile,
  syncState,
}: {
  profile: Profile;
  syncState: SyncViewState;
}) {
  const locale = profile.language;
  const [tab, setTab] = useState<Tab>("today");
  const [more, setMore] = useState(false);
  const [areaDialog, setAreaDialog] = useState<Area | "new">();
  const [goalDialog, setGoalDialog] = useState<{
    areaId: string;
    goal?: Project;
    quarter: ReturnType<typeof quarterFor>;
  }>();
  const [habitDialog, setHabitDialog] = useState<Habit | "new">();
  const [movementDialog, setMovementDialog] = useState<
    FinancialTransaction | "new"
  >();
  const [investmentDialog, setInvestmentDialog] = useState<
    UsdInvestment | "new"
  >();
  const areas =
    useLiveQuery(
      () => db.areas.filter((area) => !area.archived).toArray(),
      [],
    ) ?? [];
  const projects =
    useLiveQuery(
      () => db.projects.filter((project) => !project.archived).toArray(),
      [],
    ) ?? [];
  const habits =
    useLiveQuery(
      () => db.habits.filter((habit) => !habit.archived).toArray(),
      [],
    ) ?? [];
  const logs = useLiveQuery(() => db.habitLogs.toArray(), []) ?? [];
  const finances =
    useLiveQuery(() => db.financialTransactions.toArray(), []) ?? [];
  const usdHoldings = useLiveQuery(() => db.usdHoldings.get("usd-holdings"), []);
  const usdInvestments = useLiveQuery(() => db.usdInvestments.toArray(), []) ?? [];
  const quarter = quarterFor();
  useEffect(() => {
    const theme =
      profile.theme === "system"
        ? matchMedia("(prefers-color-scheme: light)").matches
          ? "light"
          : "dark"
        : profile.theme;
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.setProperty("--accent", profile.accent);
    document.documentElement.lang = locale;
  }, [profile.theme, profile.accent, locale]);
  const nav: { tab: Tab; icon: React.ReactNode; label: CopyKey }[] = [
    { tab: "today", icon: <BarChart3 />, label: "today" },
    { tab: "goals", icon: <Target />, label: "goals" },
    { tab: "habits", icon: <Flame />, label: "habits" },
    { tab: "finance", icon: <WalletCards />, label: "finance" },
    { tab: "progress", icon: <BarChart3 />, label: "progress" },
  ];
  const go = (next: Tab) => {
    setTab(next);
    setMore(false);
  };
  return (
    <div className="app-shell compact-ui">
      <aside className="sidebar">
        <div className="brand-row">
          <img
            className="brand-small"
            src="/assets/productivity-symbol-ui.png"
            alt=""
          />
          <strong>Productivity</strong>
        </div>
        <button
          className={`sync-indicator ${syncState.status}`}
          onClick={() => void synchronize()}
          title={syncState.message}
        >
          {syncLabel(syncState, locale)}
        </button>
        {syncState.status === "error" && syncState.message && (
          <small className="sync-error" role="alert">
            {syncState.message}
          </small>
        )}
        <nav>
          {nav.map((item) => (
            <Nav
              key={item.tab}
              {...item}
              current={tab}
              onClick={go}
              locale={locale}
            />
          ))}
        </nav>
        <Nav
          tab="settings"
          icon={<Settings />}
          label="settings"
          current={tab}
          onClick={go}
          locale={locale}
        />
      </aside>
      <main className="workspace">
        {tab === "today" && (
          <Today
            profile={profile}
            areas={areas}
            projects={projects}
            habits={habits}
            logs={logs}
            finances={finances}
            quarter={quarter}
            onHabit={() => setHabitDialog("new")}
            onManual={() => setMovementDialog("new")}
            onNavigate={go}
          />
        )}
        {tab === "goals" && (
          <GoalsPage
            locale={locale}
            areas={areas}
            projects={projects}
            onArea={setAreaDialog}
            onGoal={(areaId, goal, selectedQuarter) =>
              setGoalDialog({ areaId, goal, quarter: selectedQuarter })
            }
          />
        )}
        {tab === "habits" && (
          <HabitsPage
            locale={locale}
            areas={areas}
            projects={projects}
            habits={habits}
            logs={logs}
            quarter={quarter}
            onHabit={setHabitDialog}
          />
        )}
        {tab === "finance" && (
          <FinancePage
            locale={locale}
            profile={profile}
            items={finances}
            holdings={usdHoldings}
            investments={usdInvestments}
            onManual={() => setMovementDialog("new")}
            onEdit={setMovementDialog}
            onInvestment={setInvestmentDialog}
          />
        )}
        {tab === "progress" && (
          <ProgressPage
            locale={locale}
            areas={areas}
            projects={projects}
            quarter={quarter}
          />
        )}
        {tab === "settings" && (
          <>
            <SettingsPage profile={profile} />
            <button className="ghost" onClick={() => void signOut()}>
              {locale === "es" ? "Cerrar sesión" : "Sign out"}
            </button>
          </>
        )}
      </main>
      <nav className="bottom-nav">
        {nav.slice(0, 4).map((item) => (
          <button
            key={item.tab}
            aria-label={tx(locale, item.label)}
            className={tab === item.tab ? "active" : ""}
            onClick={() => go(item.tab)}
          >
            {item.icon}
          </button>
        ))}
        <button
          aria-label={tx(locale, "more")}
          onClick={() => setMore((value) => !value)}
        >
          <Menu />
        </button>
      </nav>
      {more && (
        <nav className="more-menu">
          <button onClick={() => go("progress")}>
            {tx(locale, "progress")}
          </button>
          <button onClick={() => go("settings")}>
            {tx(locale, "settings")}
          </button>
        </nav>
      )}
      {areaDialog && (
        <AreaDialog
          locale={locale}
          existing={areaDialog === "new" ? undefined : areaDialog}
          quarterId={quarter.id}
          onClose={() => setAreaDialog(undefined)}
        />
      )}
      {goalDialog && (
        <GoalDialog
          locale={locale}
          areaId={goalDialog.areaId}
          existing={goalDialog.goal}
          quarter={goalDialog.quarter}
          onClose={() => setGoalDialog(undefined)}
        />
      )}
      {habitDialog && (
        <HabitDialog
          locale={locale}
          areas={areas}
          projects={projects}
          existing={habitDialog === "new" ? undefined : habitDialog}
          onClose={() => setHabitDialog(undefined)}
        />
      )}
      {movementDialog && (
        <MovementDialog
          locale={locale}
          currency={profile.currency ?? "ARS"}
          existing={movementDialog === "new" ? undefined : movementDialog}
          onClose={() => setMovementDialog(undefined)}
        />
      )}
      {investmentDialog && (
        <InvestmentDialog
          locale={locale}
          existing={
            investmentDialog === "new" ? undefined : investmentDialog
          }
          onClose={() => setInvestmentDialog(undefined)}
        />
      )}
    </div>
  );
}

function Nav({
  tab,
  icon,
  label,
  current,
  onClick,
  locale,
}: {
  tab: Tab;
  icon: React.ReactNode;
  label: CopyKey;
  current: Tab;
  onClick: (tab: Tab) => void;
  locale: Locale;
}) {
  return (
    <button
      className={`nav-button${tab === current ? " active" : ""}`}
      onClick={() => onClick(tab)}
    >
      {icon}
      <span>{tx(locale, label)}</span>
    </button>
  );
}

function Today({
  profile,
  areas,
  projects,
  habits,
  logs,
  finances,
  quarter,
  onHabit,
  onManual,
  onNavigate,
}: {
  profile: Profile;
  areas: Area[];
  projects: Project[];
  habits: Habit[];
  logs: HabitLog[];
  finances: FinancialTransaction[];
  quarter: ReturnType<typeof quarterFor>;
  onHabit: () => void;
  onManual: () => void;
  onNavigate: (tab: Tab) => void;
}) {
  const locale = profile.language;
  const today = localDate(new Date());
  const scheduled = habits.filter((habit) =>
    isHabitScheduled(habit, new Date()),
  );
  const monthKey = today.slice(0, 7);
  const monthly = finances.filter((item) => item.date.startsWith(monthKey));
  const summary = financialSummary(monthly);
  const money = moneyFormatter(locale, profile.currency ?? "ARS");
  const activeAreaMetrics = areas
    .map((area) => ({
      area,
      ...areaMetric(area, projects, quarter, new Date()),
    }))
    .filter((metric) => metric.total > 0);
  return (
    <>
      <header className="page-header compact-header">
        <div>
          <p className="eyebrow">{formatLongDate(new Date(), locale)}</p>
          <h1>
            {tx(locale, "hello")}, {profile.nickname}.
          </h1>
          <p>{tx(locale, "dayState")}</p>
        </div>
      </header>
      <div className="today-summary-grid">
        <section className="panel today-habits">
          <div className="panel-heading">
            <div>
              <h2>{tx(locale, "habitsToday")}</h2>
              <small>
                {
                  scheduled.filter((habit) =>
                    logs.some(
                      (log) =>
                        log.habitId === habit.id &&
                        log.date === today &&
                        log.completed,
                    ),
                  ).length
                }
                /{scheduled.length} {tx(locale, "completed")}
              </small>
            </div>
          </div>
          {areas.map((area) => {
            const areaHabits = scheduled.filter(
              (habit) => habit.areaId === area.id,
            );
            if (!areaHabits.length) return null;
            return (
              <div className="habit-today-group" key={area.id}>
                <h3>{area.name}</h3>
                {areaHabits.map((habit) => (
                  <HabitQuick
                    key={habit.id}
                    habit={habit}
                    area={area}
                    project={projects.find(
                      (project) => project.id === habit.projectId,
                    )}
                    date={today}
                    done={logs.some(
                      (log) =>
                        log.habitId === habit.id &&
                        log.date === today &&
                        log.completed,
                    )}
                  />
                ))}
              </div>
            );
          })}
          {!scheduled.length && (
            <Empty
              text={tx(locale, "noHabits")}
              action={tx(locale, "createHabit")}
              onAction={onHabit}
            />
          )}
        </section>
        <section className="panel finance-summary">
          <h2>{tx(locale, "monthlyFinance")}</h2>
          <div className="compact-metrics">
            <Metric
              label={tx(locale, "income")}
              value={money(summary.income)}
              tone="positive"
            />
            <Metric
              label={tx(locale, "expenses")}
              value={money(summary.expense)}
              tone="negative"
            />
            <Metric
              label={tx(locale, "balance")}
              value={money(summary.balance)}
            />
          </div>
          <div className="toolbar-actions">
            <button className="primary" onClick={onManual}>
              <CirclePlus />
              {tx(locale, "addTransaction")}
            </button>
            <button
              className="text-button"
              onClick={() => onNavigate("finance")}
            >
              {tx(locale, "viewFinance")}
            </button>
          </div>
        </section>
        <section className="panel overall-summary">
          <h2>{tx(locale, "overall")}</h2>
          <LifeWheel metrics={activeAreaMetrics} locale={locale} compact />
          <button
            className="text-button"
            onClick={() => onNavigate("progress")}
          >
            {tx(locale, "viewProgress")}
          </button>
        </section>
      </div>
    </>
  );
}

function GoalsPage({
  locale,
  areas,
  projects,
  onArea,
  onGoal,
}: {
  locale: Locale;
  areas: Area[];
  projects: Project[];
  onArea: (area: Area | "new") => void;
  onGoal: (
    areaId: string,
    goal: Project | undefined,
    quarter: ReturnType<typeof quarterFor>,
  ) => void;
}) {
  const current = quarterFor();
  const [year, setYear] = useState(Number(current.id.slice(0, 4)));
  const [q, setQ] = useState(Number(current.id.slice(-1)));
  const [selected, setSelected] = useState<string>();
  const selectedQuarter = quartersForYear(year)[q - 1];
  const visibleAreas = areas.filter(
    (area) => (area.year ?? Number(area.quarterId.slice(0, 4))) === year,
  );
  const visibleProjects = projects.filter(
    (project) =>
      !project.quarterIds?.length ||
      project.quarterIds.includes(selectedQuarter.id),
  );
  const area = visibleAreas.find((item) => item.id === selected);
  if (area)
    return (
      <AreaRoadmap
        locale={locale}
        area={area}
        projects={visibleProjects.filter(
          (project) => project.areaId === area.id,
        )}
        quarter={selectedQuarter}
        onBack={() => setSelected(undefined)}
        onEditArea={() => onArea(area)}
        onGoal={(goal) => onGoal(area.id, goal, selectedQuarter)}
      />
    );
  return (
    <>
      <header className="page-header compact-header">
        <div>
          <h1>{tx(locale, "areasGoals")}</h1>
        </div>
        <button className="primary" onClick={() => onArea("new")}>
          <CirclePlus />
          {tx(locale, "addArea")}
        </button>
      </header>
      <QuarterSelector
        locale={locale}
        year={year}
        quarter={q}
        current={current}
        onChange={(nextYear, nextQuarter) => {
          setYear(nextYear);
          setQ(nextQuarter);
          setSelected(undefined);
        }}
      />
      <div className="cards-grid compact-cards">
        {visibleAreas.map((item) => {
          const metric = areaMetric(
            item,
            visibleProjects,
            selectedQuarter,
            new Date(),
          );
          return (
            <button
              className="area-card"
              key={item.id}
              onClick={() => setSelected(item.id)}
            >
              <h2>{item.name}</h2>
              <p>{item.desiredState}</p>
              <ProgressBar value={metric.actual} color={item.color} />
              <strong>{percent(metric.actual, locale)}</strong>
              <small>
                {statusLabel(
                  progressStatus(metric.actual, metric.expected),
                  locale,
                )}
              </small>
            </button>
          );
        })}
      </div>
    </>
  );
}

function QuarterSelector({
  locale,
  year,
  quarter,
  current,
  onChange,
}: {
  locale: Locale;
  year: number;
  quarter: number;
  current: ReturnType<typeof quarterFor>;
  onChange: (year: number, quarter: number) => void;
}) {
  const key = (event: React.KeyboardEvent) => {
    if (event.key === "ArrowLeft")
      onChange(
        quarter === 1 ? year - 1 : year,
        quarter === 1 ? 4 : quarter - 1,
      );
    if (event.key === "ArrowRight")
      onChange(
        quarter === 4 ? year + 1 : year,
        quarter === 4 ? 1 : quarter + 1,
      );
  };
  return (
    <section className="quarter-selector" onKeyDown={key}>
      <div className="year-nav">
        <button
          className="icon-button"
          aria-label={tx(locale, "previousYear")}
          onClick={() => onChange(year - 1, quarter)}
        >
          <ChevronLeft />
        </button>
        <strong>{year}</strong>
        <button
          className="icon-button"
          aria-label={tx(locale, "nextYear")}
          onClick={() => onChange(year + 1, quarter)}
        >
          <ChevronRight />
        </button>
        <button
          className="ghost"
          onClick={() =>
            onChange(
              Number(current.id.slice(0, 4)),
              Number(current.id.slice(-1)),
            )
          }
        >
          {tx(locale, "currentQuarter")}
        </button>
      </div>
      <div className="quarter-strip">
        {quartersForYear(year).map((item, index) => (
          <button
            key={item.id}
            aria-current={quarter === index + 1 ? "date" : undefined}
            onClick={() => onChange(year, index + 1)}
          >
            <strong>
              {locale === "es" ? `T${index + 1}` : `Q${index + 1}`}
            </strong>
            <small>
              {formatShortDate(item.startsAt, locale)}–
              {formatShortDate(item.endsAt, locale)}
            </small>
          </button>
        ))}
      </div>
    </section>
  );
}

function AreaRoadmap({
  locale,
  area,
  projects,
  quarter,
  onBack,
  onEditArea,
  onGoal,
}: {
  locale: Locale;
  area: Area;
  projects: Project[];
  quarter: ReturnType<typeof quarterFor>;
  onBack: () => void;
  onEditArea: () => void;
  onGoal: (goal?: Project) => void;
}) {
  const habits =
    useLiveQuery(
      () =>
        db.habits
          .where("areaId")
          .equals(area.id)
          .filter((habit) => !habit.archived)
          .toArray(),
      [area.id],
    ) ?? [];
  const metric = areaMetric(area, projects, quarter, new Date());
  const status = progressStatus(metric.actual, metric.expected);
  const toggle = async (goal: Project) => {
    if (
      goal.completed &&
      !window.confirm(
        locale === "es" ? "¿Reabrir este objetivo?" : "Reopen this goal?",
      )
    )
      return;
    await db.projects.update(goal.id, {
      completed: !goal.completed,
      completedAt: !goal.completed ? new Date().toISOString() : undefined,
    });
  };
  return (
    <>
      <div className="toolbar-actions">
        <button className="ghost" onClick={onBack}>
          <ChevronLeft />
          {tx(locale, "allAreas")}
        </button>
        <button className="ghost" onClick={onEditArea}>
          {tx(locale, "editArea")}
        </button>
        <button className="primary" onClick={() => onGoal()}>
          <CirclePlus />
          {tx(locale, "addGoal")}
        </button>
      </div>
      <header className="area-hero compact-hero">
        <p className="eyebrow">
          {area.name} · {quarter.id}
        </p>
        <h1>{area.desiredState}</h1>
        <span>
          {daysUntil(quarter.endsAt)} {tx(locale, "daysLeft")}
        </span>
        <div className="progress-comparison">
          <strong>
            {tx(locale, "actual")} {percent(metric.actual, locale)}
          </strong>
          <span>
            {tx(locale, "expected")} {percent(metric.expected, locale)}
          </span>
          <b className={status}>{statusLabel(status, locale)}</b>
        </div>
      </header>
      <section className="roadmap">
        <div className="timeline-boundary">
          {formatDate(quarter.startsAt, locale)} · {tx(locale, "start")}
        </div>
        <div className="today-marker">{tx(locale, "currentDay")}</div>
        {[...projects]
          .sort((a, b) => a.endDate.localeCompare(b.endDate))
          .map((goal) => {
            const overdue =
              !goal.completed && goal.endDate < localDate(new Date());
            const linked = habits.filter(
              (habit) => habit.projectId === goal.id,
            );
            return (
              <article
                className={`roadmap-item${goal.completed ? " done" : ""}${overdue ? " overdue" : ""}`}
                key={goal.id}
              >
                <div className="roadmap-dot" />
                <div className="roadmap-card">
                  <span className="card-kicker">
                    {tx(locale, "goal")} · {formatDate(goal.endDate, locale)}
                  </span>
                  <div className="panel-heading">
                    <div>
                      <h2>{goal.name}</h2>
                      <small>
                        {goal.completed
                          ? tx(locale, "done")
                          : overdue
                            ? tx(locale, "overdue")
                            : tx(locale, "pending")}
                      </small>
                    </div>
                    <strong>{objectiveProgress(goal)}%</strong>
                  </div>
                  {goal.measurableResult && <p>{goal.measurableResult}</p>}
                  {goal.completionCriteria && (
                    <div className="criterion">
                      <strong>{tx(locale, "criterion")}</strong>{" "}
                      {goal.completionCriteria}
                    </div>
                  )}
                  {goal.reason && <small>{goal.reason}</small>}
                  {goal.completedAt && (
                    <small>{formatDate(goal.completedAt, locale)}</small>
                  )}
                  <div className="goal-actions">
                    <button
                      className="text-button"
                      onClick={() => void toggle(goal)}
                    >
                      {goal.completed
                        ? tx(locale, "reopen")
                        : tx(locale, "complete")}
                    </button>
                    <button
                      className="text-button"
                      onClick={() => onGoal(goal)}
                    >
                      {tx(locale, "edit")}
                    </button>
                    <button
                      className="text-button"
                      onClick={() =>
                        void db.projects
                          .update(goal.id, { archived: true })
                          .then(() =>
                            rebalanceGoalWeights(
                              goal.areaId,
                              goal.quarterIds?.[0],
                            ),
                          )
                      }
                    >
                      {tx(locale, "archive")}
                    </button>
                  </div>
                  {linked.length > 0 && (
                    <details>
                      <summary>
                        {tx(locale, "habitsLinked")} ({linked.length})
                      </summary>
                      {linked.map((habit) => (
                        <p key={habit.id}>{habit.name}</p>
                      ))}
                    </details>
                  )}
                </div>
              </article>
            );
          })}
        <div className="timeline-boundary">
          {formatDate(quarter.endsAt, locale)} · {tx(locale, "end")}
        </div>
      </section>
    </>
  );
}

function HabitsPage({
  locale,
  areas,
  projects,
  habits,
  logs,
  quarter,
  onHabit,
}: {
  locale: Locale;
  areas: Area[];
  projects: Project[];
  habits: Habit[];
  logs: HabitLog[];
  quarter: ReturnType<typeof quarterFor>;
  onHabit: (habit: Habit | "new") => void;
}) {
  const [filter, setFilter] = useState("all");
  const today = localDate(new Date());
  const [date, setDate] = useState(today);
  const selectedDate = new Date(`${date}T12:00:00`);
  const changeDay = (days: number) => {
    const next = new Date(selectedDate);
    next.setDate(next.getDate() + days);
    setDate(localDate(next));
  };
  const firstHabitDate = habits
    .filter((habit) => !habit.archived)
    .map((habit) => habit.createdAt.slice(0, 10))
    .sort()[0];
  const historyStartsAt =
    firstHabitDate && firstHabitDate > quarter.startsAt
      ? firstHabitDate
      : quarter.startsAt;
  const history = habitCompletionHistory(habits, logs, historyStartsAt, today);
  const areasWithHabits = areas
    .filter((area) => filter === "all" || filter === area.id)
    .map((area) => ({
      area,
      items: habits.filter(
        (habit) =>
          habit.areaId === area.id && isHabitScheduled(habit, selectedDate),
      ),
    }))
    .filter(({ items }) => filter !== "all" || items.length > 0);
  return (
    <>
      <header className="page-header compact-header habits-header">
        <div>
          <p className="eyebrow">{tx(locale, "consistency")}</p>
          <h1>{tx(locale, "habits")}</h1>
          <p>{tx(locale, "habitHelp")}</p>
        </div>
        <button className="primary" onClick={() => onHabit("new")}>
          <CirclePlus />
          {tx(locale, "addHabit")}
        </button>
      </header>
      <section className="habit-date-selector" aria-label={tx(locale, "date")}>
        <button
          className="icon-button"
          aria-label={tx(locale, "previousDay")}
          onClick={() => changeDay(-1)}
        >
          <ChevronLeft />
        </button>
        <DateInput value={date} onChange={setDate} />
        <button
          className="icon-button"
          aria-label={tx(locale, "nextDay")}
          disabled={date >= today}
          onClick={() => changeDay(1)}
        >
          <ChevronRight />
        </button>
        <button className="ghost" onClick={() => setDate(today)}>
          {tx(locale, "today")}
        </button>
      </section>
      <div className="filter-row habit-filters">
        <button
          className={filter === "all" ? "active" : ""}
          onClick={() => setFilter("all")}
        >
          {tx(locale, "allAreasFilter")}
        </button>
        {areas.map((area) => (
          <button
            className={filter === area.id ? "active" : ""}
            key={area.id}
            onClick={() => setFilter(area.id)}
          >
            {localizedAreaName(area.name, locale)}
          </button>
        ))}
      </div>
      <div className="habit-area-grid">
        {areasWithHabits.map(({ area, items }) => (
          <section className="panel habit-area" key={area.id}>
            <h2>{localizedAreaName(area.name, locale)}</h2>
            {items.length ? (
              <div className="habit-buttons">
                {items.map((habit) => (
                  <div className="managed-row habit-managed-row" key={habit.id}>
                    <HabitQuick
                      habit={habit}
                      area={{ ...area, name: localizedAreaName(area.name, locale) }}
                      project={projects.find(
                        (project) => project.id === habit.projectId,
                      )}
                      date={date}
                      done={logs.some(
                        (log) =>
                          log.habitId === habit.id &&
                          log.date === date &&
                          log.completed,
                      )}
                    />
                    <button
                      className="text-button"
                      onClick={() => onHabit(habit)}
                    >
                      {tx(locale, "edit")}
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <Empty text={tx(locale, "noHabits")} />
            )}
          </section>
        ))}
      </div>
      <HabitHistoryChart locale={locale} points={history} />
    </>
  );
}

function HabitHistoryChart({
  locale,
  points,
}: {
  locale: Locale;
  points: HabitHistoryPoint[];
}) {
  const [selected, setSelected] = useState<HabitHistoryPoint>();
  const width = Math.max(680, points.length * 38 + 64);
  const x = (index: number) => 48 + index * 38;
  const y = (percentage: number) => 24 + (100 - percentage) * 1.35;
  const polyline = points
    .map((point, index) => `${x(index)},${y(point.percentage)}`)
    .join(" ");
  return (
    <section className="panel habit-history">
      <div className="panel-heading">
        <div>
          <p className="eyebrow">{tx(locale, "history")}</p>
          <h2>{tx(locale, "habitCompliance")}</h2>
        </div>
      </div>
      <div className="habit-history-scroll">
        <svg
          viewBox={`0 0 ${width} 210`}
          style={{ width }}
          role="img"
          aria-label={tx(locale, "habitCompliance")}
        >
          {[0, 50, 100].map((value) => (
            <g key={value}>
              <line x1="42" y1={y(value)} x2={width - 12} y2={y(value)} />
              <text x="36" y={y(value) + 4} textAnchor="end">
                {value}%
              </text>
            </g>
          ))}
          <polyline className="habit-history-line" points={polyline} />
          {points.map((point, index) => {
            const detail = `${formatDate(point.date, locale)} · ${point.completed}/${point.scheduled} · ${number(point.percentage, locale)}%`;
            return (
              <g key={point.date}>
                <circle
                  className="habit-history-point"
                  cx={x(index)}
                  cy={y(point.percentage)}
                  r="5"
                  tabIndex={0}
                  aria-label={detail}
                  onClick={() => setSelected(point)}
                  onFocus={() => setSelected(point)}
                >
                  <title>{detail}</title>
                </circle>
                <text
                  className="habit-history-date"
                  x={x(index)}
                  y="184"
                  transform={`rotate(-55 ${x(index)} 184)`}
                >
                  {formatDate(point.date, locale)}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      {selected && (
        <p className="history-detail" role="status">
          <strong>{formatDate(selected.date, locale)}</strong> ·{" "}
          {tx(locale, "completedHabits")}: {selected.completed} ·{" "}
          {tx(locale, "scheduledHabits")}: {selected.scheduled} ·{" "}
          {number(selected.percentage, locale)}%
        </p>
      )}
    </section>
  );
}

function FinancePage({
  locale,
  profile,
  items,
  holdings,
  investments,
  onManual,
  onEdit,
  onInvestment,
}: {
  locale: Locale;
  profile: Profile;
  items: FinancialTransaction[];
  holdings?: UsdHoldings;
  investments: UsdInvestment[];
  onManual: () => void;
  onEdit: (item: FinancialTransaction) => void;
  onInvestment: (item: UsdInvestment | "new") => void;
}) {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const periodKey = `${year}-${String(month).padStart(2, "0")}`;
  const currency = profile.currency ?? "ARS";
  const money = codedMoneyFormatter(locale, profile.currency ?? "ARS");
  const periodItems = items.filter(
    (item) => item.date.startsWith(periodKey) && item.currency === currency,
  );
  const summary = financialSummary(periodItems);
  const incomeDistribution = classificationDistribution(periodItems, "income");
  const expenseDistribution = classificationDistribution(periodItems, "expense");
  return (
    <>
      <header className="page-header compact-header">
        <div>
          <p className="eyebrow">{tx(locale, "personalFinance")}</p>
          <h1>{tx(locale, "finance")}</h1>
          <p>{tx(locale, "financeHelp")}</p>
        </div>
        <div className="toolbar-actions">
          <button className="primary" onClick={onManual}>
            <CirclePlus />
            {tx(locale, "addTransaction")}
          </button>
        </div>
      </header>
      <MonthSelector
        locale={locale}
        year={year}
        month={month}
        now={now}
        allowFuture
        onChange={(nextYear, nextMonth) => {
          setYear(nextYear);
          setMonth(nextMonth);
        }}
      />
      <div className="metric-grid compact-metrics">
        <Metric
          label={tx(locale, "income")}
          value={money(summary.income)}
          tone="positive"
        />
        <Metric
          label={tx(locale, "expenses")}
          value={money(summary.expense)}
          tone="negative"
        />
        <Metric label={tx(locale, "balance")} value={money(summary.balance)} />
      </div>
      <div className="finance-chart-grid">
        <DistributionPie
          locale={locale}
          title={tx(locale, "incomeDistribution")}
          empty={tx(locale, "noIncomeRecorded")}
          items={incomeDistribution}
          money={money}
        />
        <DistributionPie
          locale={locale}
          title={tx(locale, "expenseDistribution")}
          empty={tx(locale, "noExpensesRecorded")}
          items={expenseDistribution}
          money={money}
        />
      </div>
      <UsdHoldingsSection
        locale={locale}
        holdings={holdings}
        investments={investments}
        onInvestment={onInvestment}
      />
      <section className="panel transaction-section">
        <h2>{tx(locale, "movements")}</h2>
        {periodItems.length ? (
          <div className="transaction-table" role="table">
            <div className="transaction-head" role="row">
              <strong role="columnheader">{tx(locale, "date")}</strong>
              <strong role="columnheader">{tx(locale, "movement")}</strong>
              <strong role="columnheader">{tx(locale, "amount")}</strong>
              <strong role="columnheader">{tx(locale, "type")}</strong>
              <strong role="columnheader">{tx(locale, "actions")}</strong>
            </div>
            {[...periodItems]
              .sort((a, b) => b.date.localeCompare(a.date))
              .map((item) => (
                <div className="transaction-row" role="row" key={item.id}>
                  <span data-label={tx(locale, "date")} role="cell">
                    {formatDate(item.date, locale)}
                  </span>
                  <strong
                    data-label={tx(locale, "movement")}
                    role="cell"
                    className={item.type}
                  >
                    {tx(locale, item.type === "income" ? "incomeOne" : "expense")}
                  </strong>
                  <span data-label={tx(locale, "amount")} role="cell">
                    {money(item.amountMinor)}
                  </span>
                  <span data-label={tx(locale, "type")} role="cell">
                    {classificationLabel(locale, item.classification)}
                  </span>
                  <div className="transaction-actions" role="cell">
                    <button className="text-button" onClick={() => onEdit(item)}>
                      {tx(locale, "edit")}
                    </button>
                    <button
                      className="text-button"
                      onClick={() =>
                        void db.financialTransactions.add({
                          ...item,
                          id: createId(),
                          createdAt: new Date().toISOString(),
                        })
                      }
                    >
                      {tx(locale, "duplicate")}
                    </button>
                    <button
                      className="danger-button"
                      onClick={() =>
                        window.confirm(`${tx(locale, "remove")}?`) &&
                        void db.financialTransactions.delete(item.id)
                      }
                    >
                      {tx(locale, "remove")}
                    </button>
                  </div>
                </div>
              ))}
          </div>
        ) : (
          <Empty text={tx(locale, "noMovements")} />
        )}
      </section>
    </>
  );
}

const pieColors = [
  "#c7a75a",
  "#5b9cf6",
  "#52b788",
  "#d66d75",
  "#a78bfa",
  "#f59e0b",
  "#2dd4bf",
  "#f472b6",
  "#94a3b8",
  "#fb7185",
];

function DistributionPie({
  locale,
  title,
  empty,
  items,
  money,
}: {
  locale: Locale;
  title: string;
  empty: string;
  items: DistributionItem[];
  money: (value: number) => string;
}) {
  const [selected, setSelected] = useState<DistributionItem>();
  let offset = 0;
  return (
    <section className="panel finance-chart">
      <h2>{title}</h2>
      {!items.length ? (
        <Empty text={empty} />
      ) : (
        <div className="pie-layout">
          <svg
            className="donut-chart"
            viewBox="0 0 200 200"
            role="img"
            aria-label={title}
          >
            <circle className="donut-track" cx="100" cy="100" r="72" />
            {items.map((item, index) => {
              const startOffset = offset;
              offset += item.percentage;
              const label = classificationLabel(
                locale,
                item.category as FinancialClassification,
              );
              const detail = `${label}: ${money(item.amountMinor)} · ${number(item.percentage, locale)}%`;
              return (
                <circle
                  key={item.category}
                  className="donut-segment"
                  cx="100"
                  cy="100"
                  r="72"
                  pathLength="100"
                  fill="none"
                  stroke={pieColors[index % pieColors.length]}
                  strokeDasharray={`${item.percentage} ${100 - item.percentage}`}
                  strokeDashoffset={-startOffset}
                  tabIndex={0}
                  onClick={() => setSelected(item)}
                  onFocus={() => setSelected(item)}
                  aria-label={detail}
                >
                  <title>{detail}</title>
                </circle>
              );
            })}
            <text x="100" y="96" className="donut-total">
              100%
            </text>
            <text x="100" y="116" className="donut-caption">
              {items.length === 1
                ? classificationLabel(
                    locale,
                    items[0].category as FinancialClassification,
                  )
                : title}
            </text>
          </svg>
          <div className="pie-legend">
            {items.map((item, index) => (
              <button
                key={item.category}
                className="pie-legend-row"
                onClick={() => setSelected(item)}
              >
                <i style={{ background: pieColors[index % pieColors.length] }} />
                <span>
                  {classificationLabel(
                    locale,
                    item.category as FinancialClassification,
                  )}
                </span>
                <strong>{money(item.amountMinor)}</strong>
                <small>{number(item.percentage, locale)}%</small>
              </button>
            ))}
          </div>
          {selected && (
            <p className="pie-detail" role="status">
              <strong>
                {classificationLabel(
                  locale,
                  selected.category as FinancialClassification,
                )}
              </strong>{" "}
              · {money(selected.amountMinor)}{" "}
              · {number(selected.percentage, locale)}%
            </p>
          )}
        </div>
      )}
    </section>
  );
}

function UsdHoldingsSection({
  locale,
  holdings,
  investments,
  onInvestment,
}: {
  locale: Locale;
  holdings?: UsdHoldings;
  investments: UsdInvestment[];
  onInvestment: (item: UsdInvestment | "new") => void;
}) {
  const [savings, setSavings] = useState(
    holdings ? holdings.savingsMinor / 100 : 0,
  );
  useEffect(() => {
    setSavings(holdings ? holdings.savingsMinor / 100 : 0);
  }, [holdings]);
  const summary = usdHoldingsSummary(holdings, investments);
  const usd = usdFormatter(locale);
  return (
    <section className="panel usd-holdings">
      <div className="panel-heading">
        <div>
          <h2>{tx(locale, "usdHoldings")}</h2>
          <p>{tx(locale, "usdManualNotice")}</p>
        </div>
        <button className="ghost" onClick={() => onInvestment("new")}>
          <CirclePlus />
          {tx(locale, "addInvestment")}
        </button>
      </div>
      <div className="usd-savings-editor">
        <label>
          {tx(locale, "usdSavings")}
          <input
            type="number"
            min="0"
            step=".01"
            value={savings}
            onChange={(event) => setSavings(Number(event.target.value))}
          />
        </label>
        <button
          className="primary"
          onClick={() =>
            void db.usdHoldings.put({
              id: "usd-holdings",
              savingsMinor: Math.round(savings * 100),
              updatedAt: new Date().toISOString(),
            })
          }
        >
          {tx(locale, "save")}
        </button>
      </div>
      <div className="holdings-metrics">
        <Metric label={tx(locale, "usdSavings")} value={usd(summary.savings)} />
        <Metric
          label={tx(locale, "usdInvestments")}
          value={usd(summary.currentInvestments)}
        />
        <Metric
          label={tx(locale, "totalHoldings")}
          value={usd(summary.totalHoldings)}
        />
      </div>
      <div className="investment-list">
        {investments.length ? investments.map((investment) => (
          <div className="stat-row" key={investment.id}>
            <span>
              <strong>{investment.name}</strong>
              {investment.category ? ` · ${investment.category}` : ""}
            </span>
            <span>{usd(investment.investedMinor)}</span>
            <strong>{usd(investment.currentMinor)}</strong>
            <button
              className="text-button"
              onClick={() => onInvestment(investment)}
            >
              {tx(locale, "edit")}
            </button>
            <button
              className="danger-button"
              onClick={() =>
                window.confirm(`${tx(locale, "remove")}?`) &&
                void db.usdInvestments.delete(investment.id)
              }
            >
              {tx(locale, "remove")}
            </button>
          </div>
        )) : <Empty text={tx(locale, "noInvestments")} />}
      </div>
    </section>
  );
}

function ProgressPage({
  locale,
  areas,
  projects,
  quarter,
}: {
  locale: Locale;
  areas: Area[];
  projects: Project[];
  quarter: ReturnType<typeof quarterFor>;
}) {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const snapshots =
    useLiveQuery(
      () =>
        db.areaProgressSnapshots
          .where("[year+month]")
          .equals([year, month])
          .toArray(),
      [year, month],
    ) ?? [];
  const current = year === now.getFullYear() && month === now.getMonth() + 1;
  const cutoff = current ? now : new Date(year, month, 0, 23, 59, 59);
  const calculated = areas
    .map((area) => ({
      area,
      ...areaMetric(area, projects, quarter, cutoff),
    }))
    .filter((metric) => metric.total > 0);
  const metrics = calculated.map((metric) => {
    const saved = !current
      ? snapshots.find((item) => item.areaId === metric.area.id)
      : undefined;
    return saved
      ? {
          ...metric,
          actual: saved.actual,
          expected: saved.expected,
          completed: saved.completedGoals,
          total: saved.totalGoals,
          savedStatus: saved.status,
        }
      : { ...metric, savedStatus: undefined };
  });
  const snapshotPayload = JSON.stringify(
    calculated.map((metric) => ({
      id: `${metric.area.id}-${year}-${month}`,
      areaId: metric.area.id,
      year,
      month,
      areaName: metric.area.name,
      desiredState: metric.area.desiredState,
      actual: metric.actual,
      expected: metric.expected,
      completedGoals: metric.completed,
      totalGoals: metric.total,
      status: progressStatus(metric.actual, metric.expected),
      cutoff: localDate(now),
      createdAt: new Date(year, month - 1, 1).toISOString(),
    })),
  );
  useEffect(() => {
    if (current)
      void db.areaProgressSnapshots.bulkPut(JSON.parse(snapshotPayload));
  }, [current, snapshotPayload]);
  return (
    <>
      <div className="progress-first-screen">
        <header className="page-header compact-header">
          <div>
            <h1>{tx(locale, "progressByArea")}</h1>
            <details>
              <summary>{tx(locale, "howCalculated")}</summary>
              <p>{tx(locale, "calculationHelp")}</p>
            </details>
          </div>
        </header>
        <MonthSelector
          locale={locale}
          year={year}
          month={month}
          now={now}
          onChange={(nextYear, nextMonth) => {
            setYear(nextYear);
            setMonth(nextMonth);
          }}
        />
        {metrics.length ? (
          <LifeWheel metrics={metrics} locale={locale} />
        ) : (
          <Empty text={tx(locale, "noGoals")} />
        )}
      </div>
      {metrics.length ? (
          <div className="rating-grid compact-cards">
            {metrics.map((metric) => {
              const status =
                metric.savedStatus ??
                progressStatus(metric.actual, metric.expected);
              return (
                <article
                  className="panel progress-area-card"
                  key={metric.area.id}
                >
                  <h2>{localizedAreaName(metric.area.name, locale)}</h2>
                  <p>{metric.area.desiredState}</p>
                  <strong>
                    {number(metric.actual / 10, locale)}/10 ·{" "}
                    {percent(metric.actual, locale)}
                  </strong>
                  <small>
                    {tx(locale, "expected")}: {percent(metric.expected, locale)}{" "}
                    · {tx(locale, "difference")}:{" "}
                    {signedPercent(metric.actual - metric.expected, locale)}
                  </small>
                  <b className={status}>{statusLabel(status, locale)}</b>
                  <span>
                    {metric.completed}/{metric.total} {tx(locale, "completed")}
                  </span>
                </article>
              );
            })}
          </div>
      ) : null}
    </>
  );
}

function MonthSelector({
  locale,
  year,
  month,
  now,
  allowFuture = false,
  onChange,
}: {
  locale: Locale;
  year: number;
  month: number;
  now: Date;
  allowFuture?: boolean;
  onChange: (year: number, month: number) => void;
}) {
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  const keyboard = (event: React.KeyboardEvent) => {
    if (event.key === "ArrowLeft")
      onChange(month === 1 ? year - 1 : year, month === 1 ? 12 : month - 1);
    if (
      event.key === "ArrowRight" &&
      (allowFuture || year < currentYear || month < currentMonth)
    )
      onChange(month === 12 ? year + 1 : year, month === 12 ? 1 : month + 1);
  };
  return (
    <section className="month-selector" onKeyDown={keyboard}>
      <div className="year-nav">
        <button
          className="icon-button"
          aria-label={tx(locale, "previousYear")}
          onClick={() => onChange(year - 1, month)}
        >
          <ChevronLeft />
        </button>
        <strong>{year}</strong>
        <button
          className="icon-button"
          aria-label={tx(locale, "nextYear")}
          disabled={!allowFuture && year >= currentYear}
          onClick={() =>
            onChange(
              year + 1,
              allowFuture ? month : Math.min(month, currentMonth),
            )
          }
        >
          <ChevronRight />
        </button>
        <button
          className="ghost"
          onClick={() => onChange(currentYear, currentMonth)}
        >
          {tx(locale, "currentMonth")}
        </button>
      </div>
      <div className="month-strip">
        {Array.from({ length: 12 }, (_, index) => {
          const value = index + 1;
          const disabled = !allowFuture && (
            year > currentYear ||
            (year === currentYear && value > currentMonth));
          return (
            <button
              key={value}
              disabled={disabled}
              aria-current={month === value ? "date" : undefined}
              onClick={() => onChange(year, value)}
            >
              {monthName(value, locale)}
            </button>
          );
        })}
      </div>
    </section>
  );
}

function SettingsPage({ profile }: { profile: Profile }) {
  const locale = profile.language;
  const archived =
    useLiveQuery(
      () => db.projects.filter((project) => project.archived).toArray(),
      [],
    ) ?? [];
  return (
    <>
      <header className="page-header compact-header">
        <div>
          <p className="eyebrow">{tx(locale, "preferences")}</p>
          <h1>{tx(locale, "settings")}</h1>
        </div>
      </header>
      <div className="settings-grid compact-cards">
        <section className="panel">
          <Palette />
          <h2>{tx(locale, "appearance")}</h2>
          <div className="theme-controls">
            <ThemeButton
              locale={locale}
              value="light"
              current={profile.theme}
              icon={<Sun />}
            />
            <ThemeButton
              locale={locale}
              value="dark"
              current={profile.theme}
              icon={<Moon />}
            />
            <ThemeButton
              locale={locale}
              value="system"
              current={profile.theme}
              icon={<Settings />}
            />
          </div>
          <label>
            {tx(locale, "accent")}
            <input
              type="color"
              value={profile.accent}
              onChange={(event) =>
                void updateProfile({ accent: event.target.value })
              }
            />
          </label>
        </section>
        <section className="panel">
          <Languages />
          <h2>{tx(locale, "language")}</h2>
          <select
            aria-label={tx(locale, "language")}
            value={locale}
            onChange={(event) =>
              void updateProfile({ language: event.target.value as Locale })
            }
          >
            <option value="es">Español</option>
            <option value="en">English</option>
          </select>
        </section>
        <section className="panel">
          <Volume2 />
          <h2>{tx(locale, "notifications")}</h2>
          <p>{tx(locale, "notificationHelp")}</p>
          <label className="toggle-line">
            <input
              type="checkbox"
              checked={profile.notificationsEnabled}
              onChange={(event) =>
                void updateProfile({
                  notificationsEnabled: event.target.checked,
                })
              }
            />
            {tx(locale, "enableNotifications")}
          </label>
        </section>
        <section className="panel">
          <Download />
          <h2>{tx(locale, "data")}</h2>
          <button className="ghost" onClick={() => void exportData()}>
            <Download />
            {tx(locale, "export")}
          </button>
          <button
            className="ghost"
            onClick={() => void shareProductivity(locale)}
          >
            <Share2 />
            {tx(locale, "share")}
          </button>
        </section>
        {archived.length > 0 && (
          <section className="panel">
            <Archive />
            <h2>{tx(locale, "archivedGoals")}</h2>
            {archived.map((goal) => (
              <div className="stat-row" key={goal.id}>
                <span>{goal.name}</span>
                <button
                  className="text-button"
                  onClick={() =>
                    void db.projects
                      .update(goal.id, { archived: false })
                      .then(() =>
                        rebalanceGoalWeights(goal.areaId, goal.quarterIds?.[0]),
                      )
                  }
                >
                  {tx(locale, "restore")}
                </button>
              </div>
            ))}
          </section>
        )}
      </div>
    </>
  );
}

function AreaDialog({
  locale,
  existing,
  quarterId,
  onClose,
}: {
  locale: Locale;
  existing?: Area;
  quarterId: string;
  onClose: () => void;
}) {
  const [name, setName] = useState(existing?.name ?? "");
  const [description, setDescription] = useState(existing?.description ?? "");
  const [desiredState, setDesiredState] = useState(
    existing?.desiredState ?? "",
  );
  const [color, setColor] = useState(existing?.color ?? colors[0]);
  const remove = async () => {
    if (!existing || !window.confirm(`${tx(locale, "remove")}?`)) return;
    await db.areas.update(existing.id, {
      archived: true,
      archivedAt: new Date().toISOString(),
    });
    onClose();
  };
  return (
    <Modal onClose={onClose}>
      <form
        onSubmit={async (event) => {
          event.preventDefault();
          const now = new Date().toISOString();
          await db.areas.put({
            id: existing?.id ?? createId(),
            quarterId,
            year: existing?.year ?? Number(quarterId.slice(0, 4)),
            name: name.trim(),
            description: description.trim() || undefined,
            desiredState: desiredState.trim(),
            color,
            archived: false,
            createdAt: existing?.createdAt ?? now,
          });
          onClose();
        }}
      >
        <h2>{tx(locale, existing ? "editArea" : "newArea")}</h2>
        <label>
          {tx(locale, "name")}
          <input
            required
            autoFocus
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        <label>
          {tx(locale, "description")}
          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
        </label>
        <label>
          {tx(locale, "desiredState")}
          <textarea
            required
            value={desiredState}
            onChange={(event) => setDesiredState(event.target.value)}
          />
        </label>
        <label>
          {tx(locale, "color")}
          <input
            type="color"
            value={color}
            onChange={(event) => setColor(event.target.value)}
          />
        </label>
        <footer>
          {existing && (
            <button
              type="button"
              className="danger-button"
              onClick={() => void remove()}
            >
              <Archive />
              {tx(locale, "archive")}
            </button>
          )}
          <span className="footer-spacer" />
          <button type="button" className="ghost" onClick={onClose}>
            {tx(locale, "cancel")}
          </button>
          <button className="primary">{tx(locale, "save")}</button>
        </footer>
      </form>
    </Modal>
  );
}

function GoalDialog({
  locale,
  areaId,
  existing,
  quarter,
  onClose,
}: {
  locale: Locale;
  areaId: string;
  existing?: Project;
  quarter: ReturnType<typeof quarterFor>;
  onClose: () => void;
}) {
  const [name, setName] = useState(existing?.name ?? "");
  const [endDate, setEndDate] = useState(existing?.endDate ?? quarter.endsAt);
  const [measurable, setMeasurable] = useState(
    existing?.measurableResult ?? "",
  );
  const [criterion, setCriterion] = useState(
    existing?.completionCriteria ?? "",
  );
  const [reason, setReason] = useState(existing?.reason ?? "");
  const validDate = endDate >= quarter.startsAt && endDate <= quarter.endsAt;
  const remove = async () => {
    if (!existing || !window.confirm(`${tx(locale, "remove")}?`)) return;
    await db.projects.delete(existing.id);
    await db.habits
      .where("projectId")
      .equals(existing.id)
      .modify({ projectId: undefined });
    await rebalanceGoalWeights(areaId, quarter.id);
    onClose();
  };
  return (
    <Modal onClose={onClose}>
      <form
        onSubmit={async (event) => {
          event.preventDefault();
          if (!validDate) return;
          await db.projects.put({
            id: existing?.id ?? createId(),
            areaId,
            name: name.trim(),
            endDate,
            originalEndDate: existing?.originalEndDate ?? endDate,
            measurableResult: measurable.trim(),
            completionCriteria: criterion.trim(),
            reason: reason.trim() || undefined,
            completed: existing?.completed ?? false,
            completedAt: existing?.completedAt,
            archived: false,
            quarterIds: [quarter.id],
            createdAt: existing?.createdAt ?? new Date().toISOString(),
          });
          await rebalanceGoalWeights(areaId, quarter.id);
          onClose();
        }}
      >
        <h2>{tx(locale, existing ? "editGoal" : "newGoal")}</h2>
        <label>
          {tx(locale, "name")}
          <input
            required
            autoFocus
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        <label>
          {tx(locale, "deadline")}
          <DateInput value={endDate} onChange={setEndDate} />
        </label>
        {!validDate && (
          <p className="field-error" role="alert">
            {tx(locale, "deadlineWarning")}
          </p>
        )}
        <details>
          <summary>{tx(locale, "details")}</summary>
          <label>
            {tx(locale, "measurable")}
            <input
              value={measurable}
              onChange={(event) => setMeasurable(event.target.value)}
            />
          </label>
          <label>
            {tx(locale, "completionCriterion")}
            <textarea
              value={criterion}
              onChange={(event) => setCriterion(event.target.value)}
            />
          </label>
          <label>
            {tx(locale, "reason")}
            <input
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
          </label>
        </details>
        <footer>
          {existing && (
            <>
              <button
                type="button"
                className="ghost"
                onClick={() =>
                  void db.projects
                    .update(existing.id, { archived: true })
                    .then(() => rebalanceGoalWeights(areaId, quarter.id))
                    .then(onClose)
                }
              >
                <Archive />
                {tx(locale, "archive")}
              </button>
              <button
                type="button"
                className="danger-button"
                onClick={() => void remove()}
              >
                <Trash2 />
                {tx(locale, "remove")}
              </button>
            </>
          )}
          <span className="footer-spacer" />
          <button type="button" className="ghost" onClick={onClose}>
            {tx(locale, "cancel")}
          </button>
          <button className="primary" disabled={!validDate}>
            {tx(locale, "save")}
          </button>
        </footer>
      </form>
    </Modal>
  );
}

function HabitDialog({
  locale,
  areas,
  projects,
  existing,
  onClose,
}: {
  locale: Locale;
  areas: Area[];
  projects: Project[];
  existing?: Habit;
  onClose: () => void;
}) {
  const [name, setName] = useState(existing?.name ?? "");
  const [areaId, setAreaId] = useState(existing?.areaId ?? areas[0]?.id ?? "");
  const [projectId, setProjectId] = useState(existing?.projectId ?? "");
  const [frequency, setFrequency] = useState<Habit["frequency"]>(
    existing?.frequency ?? "daily",
  );
  const [weeklyTarget, setWeeklyTarget] = useState(existing?.weeklyTarget ?? 3);
  return (
    <Modal onClose={onClose}>
      <form
        onSubmit={async (event) => {
          event.preventDefault();
          await db.habits.put({
            id: existing?.id ?? createId(),
            name: name.trim(),
            areaId,
            projectId: projectId || undefined,
            frequency,
            weeklyTarget:
              frequency === "weekly-count" ? weeklyTarget : undefined,
            daysOfWeek: frequency === "weekdays" ? [1, 2, 3, 4, 5] : undefined,
            archived: false,
            createdAt: existing?.createdAt ?? new Date().toISOString(),
          });
          onClose();
        }}
      >
        <h2>{tx(locale, existing ? "editHabit" : "newHabit")}</h2>
        <label>
          {tx(locale, "name")}
          <input
            required
            autoFocus
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        <label>
          {tx(locale, "area")}
          <select
            required
            value={areaId}
            onChange={(event) => {
              setAreaId(event.target.value);
              setProjectId("");
            }}
          >
            {areas.map((area) => (
              <option key={area.id} value={area.id}>
                {localizedAreaName(area.name, locale)}
              </option>
            ))}
          </select>
        </label>
        <label>
          {tx(locale, "linkedGoal")}
          <select
            value={projectId}
            onChange={(event) => setProjectId(event.target.value)}
          >
            <option value="">{tx(locale, "none")}</option>
            {projects
              .filter((project) => project.areaId === areaId)
              .map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
          </select>
        </label>
        <label>
          {tx(locale, "frequency")}
          <select
            value={frequency}
            onChange={(event) =>
              setFrequency(event.target.value as Habit["frequency"])
            }
          >
            <option value="daily">{tx(locale, "daily")}</option>
            <option value="weekdays">{tx(locale, "weekdays")}</option>
            <option value="weekly-count">{tx(locale, "weekly")}</option>
          </select>
        </label>
        {frequency === "weekly-count" && (
          <label>
            {tx(locale, "timesWeek")}
            <input
              type="number"
              min="1"
              max="7"
              value={weeklyTarget}
              onChange={(event) => setWeeklyTarget(Number(event.target.value))}
            />
          </label>
        )}
        <footer>
          {existing && (
            <button
              type="button"
              className="danger-button"
              onClick={() =>
                void db
                  .transaction("rw", [db.habits, db.habitLogs], async () => {
                    await db.habitLogs
                      .where("habitId")
                      .equals(existing.id)
                      .delete();
                    await db.habits.delete(existing.id);
                  })
                  .then(onClose)
              }
            >
              {tx(locale, "remove")}
            </button>
          )}
          <span className="footer-spacer" />
          <button type="button" className="ghost" onClick={onClose}>
            {tx(locale, "cancel")}
          </button>
          <button className="primary">{tx(locale, "save")}</button>
        </footer>
      </form>
    </Modal>
  );
}

function MovementDialog({
  locale,
  currency,
  existing,
  onClose,
}: {
  locale: Locale;
  currency: string;
  existing?: FinancialTransaction;
  onClose: () => void;
}) {
  const [type, setType] = useState<"income" | "expense">(
    existing?.type ?? "expense",
  );
  const [date, setDate] = useState(
    () => existing?.date ?? localDate(new Date()),
  );
  return (
    <Modal onClose={onClose}>
      <form
        onSubmit={async (event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          await db.financialTransactions.put({
            id: existing?.id ?? createId(),
            type,
            amountMinor: Math.round(Number(data.get("amount")) * 100),
            currency,
            date,
            categoryName: String(data.get("category") || "") || undefined,
            classification:
              (String(
                data.get("classification") || "",
              ) as FinancialClassification) || undefined,
            description: String(data.get("description") || "") || undefined,
            paymentMethod: String(data.get("payment") || "") || undefined,
            createdAt: existing?.createdAt ?? new Date().toISOString(),
          });
          onClose();
        }}
      >
        <h2>{existing ? tx(locale, "editMovement") : tx(locale, "newMovement")}</h2>
        <label>
          {tx(locale, "type")}
          <select
            name="type"
            value={type}
            onChange={(event) =>
              setType(event.target.value as "income" | "expense")
            }
          >
            <option value="expense">{tx(locale, "expense")}</option>
            <option value="income">{tx(locale, "incomeOne")}</option>
          </select>
        </label>
        <label>
          {tx(locale, "amount")}
          <input
            required
            name="amount"
            type="number"
            min=".01"
            step=".01"
            defaultValue={existing ? existing.amountMinor / 100 : undefined}
          />
        </label>
        <label>
          {tx(locale, "date")}
          <DateInput value={date} onChange={setDate} />
        </label>
        <label>
          {tx(locale, "category")}
          <input name="category" defaultValue={existing?.categoryName} />
        </label>
        <label>
          {tx(locale, "classification")}
          <select name="classification" defaultValue={existing?.classification}>
            <option value="">{tx(locale, "none")}</option>
            <option value="fixed">{tx(locale, "fixed")}</option>
            <option value="variable">{tx(locale, "variable")}</option>
            {type === "expense" ? (
              <option value="smallExpense">{tx(locale, "smallExpense")}</option>
            ) : (
              <option value="occasional">{tx(locale, "occasional")}</option>
            )}
          </select>
        </label>
        <label>
          {tx(locale, "descriptionField")}
          <input name="description" defaultValue={existing?.description} />
        </label>
        <label>
          {tx(locale, "payment")}
          <input name="payment" defaultValue={existing?.paymentMethod} />
        </label>
        <footer>
          <button type="button" className="ghost" onClick={onClose}>
            {tx(locale, "cancel")}
          </button>
          <button className="primary">{tx(locale, "confirmMovement")}</button>
        </footer>
      </form>
    </Modal>
  );
}

function InvestmentDialog({
  locale,
  existing,
  onClose,
}: {
  locale: Locale;
  existing?: UsdInvestment;
  onClose: () => void;
}) {
  const [date, setDate] = useState(
    () => existing?.updatedDate ?? localDate(new Date()),
  );
  return (
    <Modal onClose={onClose}>
      <form
        onSubmit={async (event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          await db.usdInvestments.put({
            id: existing?.id ?? createId(),
            name: String(data.get("name")).trim(),
            category: String(data.get("category") || "") || undefined,
            investedMinor: Math.round(Number(data.get("invested")) * 100),
            currentMinor: Math.round(Number(data.get("current")) * 100),
            updatedDate: date,
            note: String(data.get("note") || "") || undefined,
            createdAt: existing?.createdAt ?? new Date().toISOString(),
          });
          onClose();
        }}
      >
        <h2>{existing ? tx(locale, "editInvestment") : tx(locale, "addInvestment")}</h2>
        <label>
          {tx(locale, "name")}
          <input required name="name" defaultValue={existing?.name} />
        </label>
        <label>
          {tx(locale, "investmentType")}
          <input name="category" defaultValue={existing?.category} />
        </label>
        <label>
          {tx(locale, "investedCapital")}
          <input
            required
            name="invested"
            type="number"
            min="0"
            step=".01"
            defaultValue={existing ? existing.investedMinor / 100 : undefined}
          />
        </label>
        <label>
          {tx(locale, "currentValue")}
          <input
            required
            name="current"
            type="number"
            min="0"
            step=".01"
            defaultValue={existing ? existing.currentMinor / 100 : undefined}
          />
        </label>
        <label>
          {tx(locale, "lastUpdated")}
          <DateInput value={date} onChange={setDate} />
        </label>
        <label>
          {tx(locale, "note")}
          <textarea name="note" defaultValue={existing?.note} />
        </label>
        <footer>
          <button type="button" className="ghost" onClick={onClose}>
            {tx(locale, "cancel")}
          </button>
          <button className="primary">{tx(locale, "save")}</button>
        </footer>
      </form>
    </Modal>
  );
}

function HabitQuick({
  habit,
  area,
  project,
  date,
  done,
}: {
  habit: Habit;
  area: Area;
  project?: Project;
  date: string;
  done: boolean;
}) {
  return (
    <button
      className={`habit-quick${done ? " done" : ""}`}
      onClick={() =>
        void db.habitLogs.put({
          id: `${habit.id}-${date}`,
          habitId: habit.id,
          date,
          completed: !done,
        })
      }
    >
      <span className="check-button">{done && <Check />}</span>
      <span>
        <strong>{habit.name}</strong>
        <small>
          {area.name}
          {project ? ` · ${project.name}` : ""}
        </small>
      </span>
    </button>
  );
}
function Metric({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: string;
}) {
  return (
    <div className={`metric ${tone ?? ""}`}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}
function ProgressBar({ value, color }: { value: number; color: string }) {
  return (
    <div className="metric-line">
      <span />
      <div>
        <i style={{ width: `${value}%`, background: color }} />
      </div>
    </div>
  );
}
function LifeWheel({
  metrics,
  locale,
  compact = false,
}: {
  metrics: { area: Area; actual: number; expected: number }[];
  locale: Locale;
  compact?: boolean;
}) {
  if (!metrics.length)
    return (
      <div
        className={`life-visualization radial-visualization${compact ? " radar-compact" : ""}`}
      >
        <div className="radial-item">
          <svg viewBox="0 0 120 120" role="img">
            <title>{tx(locale, "overall")}</title>
            <circle className="radial-track" cx="60" cy="60" r="48" />
          </svg>
        </div>
      </div>
    );
  if (metrics.length < 3)
    return (
      <div
        className={`life-visualization radial-visualization${compact ? " radar-compact" : ""}`}
      >
        {metrics.map((metric) => (
          <div className="radial-item" key={metric.area.id}>
            <svg viewBox="0 0 120 120" role="img">
              <title>{localizedAreaName(metric.area.name, locale)}</title>
              <circle className="radial-track" cx="60" cy="60" r="48" />
              {!compact && (
                <circle
                  className="radial-expected"
                  cx="60"
                  cy="60"
                  r="48"
                  pathLength="100"
                  strokeDasharray={`${metric.expected} ${100 - metric.expected}`}
                />
              )}
              <circle
                className="radial-actual"
                cx="60"
                cy="60"
                r="48"
                pathLength="100"
                strokeDasharray={`${metric.actual} ${100 - metric.actual}`}
              />
            </svg>
            {!compact && (
              <div className="radial-caption">
                <strong>{localizedAreaName(metric.area.name, locale)}</strong>
                <span>
                  {tx(locale, "actual")}: {percent(metric.actual, locale)}
                </span>
                <span>
                  {tx(locale, "expected")}: {percent(metric.expected, locale)}
                </span>
              </div>
            )}
          </div>
        ))}
      </div>
    );
  return <Radar metrics={metrics} locale={locale} compact={compact} />;
}

function Radar({
  metrics,
  locale,
  compact = false,
}: {
  metrics: { area: Area; actual: number }[];
  locale: Locale;
  compact?: boolean;
}) {
  const size = Math.max(340, metrics.length * 50),
    center = size / 2,
    radius = size * 0.32;
  const points = metrics.map((metric, index) => {
    const angle = -Math.PI / 2 + (index * Math.PI * 2) / metrics.length;
    return {
      ...metric,
      x: center + (Math.cos(angle) * radius * metric.actual) / 100,
      y: center + (Math.sin(angle) * radius * metric.actual) / 100,
      lx: center + Math.cos(angle) * radius * 1.22,
      ly: center + Math.sin(angle) * radius * 1.22,
    };
  });
  return (
    <div
      className={`life-visualization radar-scroll${compact ? " radar-compact" : ""}`}
    >
      <svg
        className="radar"
        viewBox={`0 0 ${size} ${size}`}
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label={tx(locale, "progressByArea")}
      >
        {[2, 4, 6, 8, 10].map((level) => (
          <circle
            key={level}
            cx={center}
            cy={center}
            r={(radius * level) / 10}
          />
        ))}
        {points.map((point) => (
          <line
            key={point.area.id}
            x1={center}
            y1={center}
            x2={point.lx}
            y2={point.ly}
          />
        ))}
        {points.length > 2 && (
          <polygon
            points={points.map((point) => `${point.x},${point.y}`).join(" ")}
          />
        )}
        {points.map((point) => (
          <text key={point.area.id} x={point.lx} y={point.ly}>
            {localizedAreaName(point.area.name, locale)}
          </text>
        ))}
      </svg>
    </div>
  );
}
function Empty({
  text,
  action,
  onAction,
}: {
  text: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <div className="empty-state">
      <p>{text}</p>
      {action && (
        <button className="text-button" onClick={onAction}>
          {action}
        </button>
      )}
    </div>
  );
}
function Modal({
  children,
  onClose,
}: {
  children: React.ReactNode;
  onClose: () => void;
}) {
  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <section className="modal" role="dialog" aria-modal="true">
        {children}
      </section>
    </div>
  );
}
function ThemeButton({
  locale,
  value,
  current,
  icon,
}: {
  locale: Locale;
  value: Theme;
  current: Theme;
  icon: React.ReactNode;
}) {
  return (
    <button
      aria-label={tx(locale, value)}
      className={value === current ? "active" : ""}
      onClick={() => void updateProfile({ theme: value })}
    >
      {icon}
    </button>
  );
}

function areaMetric(
  area: Area,
  projects: Project[],
  quarter: { startsAt: string; endsAt: string },
  cutoff: Date,
) {
  const goals = projects.filter(
    (project) => project.areaId === area.id && !project.archived,
  );
  const completed = goals.filter(
    (goal) => objectiveProgress(goal, [], cutoff) === 100,
  ).length;
  return {
    actual: goals.length ? (completed / goals.length) * 100 : 0,
    expected: expectedQuarterProgress(
      quarter.startsAt,
      quarter.endsAt,
      cutoff,
      goals.map((goal) => ({ ...goal, weight: 100 / goals.length })),
    ),
    completed,
    total: goals.length,
  };
}
function statusLabel(status: AreaStatus, locale: Locale) {
  return tx(
    locale,
    status === "on-track"
      ? "onTrack"
      : status === "at-risk"
        ? "atRisk"
        : status === "ahead"
          ? "ahead"
          : "statusCompleted",
  );
}
function syncLabel(state: SyncViewState, locale: Locale) {
  const labels = {
    es: {
      synced: "Sincronizado",
      syncing: "Sincronizando…",
      offline: "Sin conexión",
      pending: "Cambios pendientes",
      error: "Error · Reintentar",
    },
    en: {
      synced: "Synced",
      syncing: "Syncing…",
      offline: "Offline",
      pending: "Pending changes",
      error: "Error · Retry",
    },
  } as const;
  const label = labels[locale][state.status];
  return state.pending ? `${label} (${state.pending})` : label;
}
function formatDate(value: string, locale: Locale) {
  void locale;
  return formatDisplayDate(value);
}
function formatShortDate(value: string, locale: Locale) {
  void locale;
  return formatDisplayDate(value);
}
function formatLongDate(value: Date, locale: Locale) {
  void locale;
  return formatDisplayDate(value);
}
function DateInput({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const [visible, setVisible] = useState(() => formatDisplayDate(value));
  useEffect(() => setVisible(formatDisplayDate(value)), [value]);
  const normalized = parseDisplayDate(visible);
  return (
    <input
      inputMode="numeric"
      placeholder="DD/MM/AAAA"
      aria-label="DD/MM/AAAA"
      value={visible}
      aria-invalid={!normalized}
      onChange={(event) => {
        const next = event.target.value;
        setVisible(next);
        const parsed = parseDisplayDate(next);
        if (parsed) onChange(parsed);
      }}
    />
  );
}
function number(value: number, locale: Locale) {
  return new Intl.NumberFormat(locale === "es" ? "es-AR" : "en-US", {
    maximumFractionDigits: 2,
  }).format(value);
}
function percent(value: number, locale: Locale) {
  return `${number(value, locale)}%`;
}
function signedPercent(value: number, locale: Locale) {
  return `${value >= 0 ? "+" : ""}${percent(value, locale)}`;
}
function withTimeout<T>(operation: Promise<T>, milliseconds: number) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => reject(new Error("Onboarding storage timed out")),
      milliseconds,
    );
  });
  return Promise.race([operation, timeout]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}
function moneyFormatter(locale: Locale, currency: string) {
  return (minor: number) =>
    new Intl.NumberFormat(locale === "es" ? "es-AR" : "en-US", {
      style: "currency",
      currency,
    }).format(minor / 100);
}
function codedMoneyFormatter(locale: Locale, currency: string) {
  return (minor: number) =>
    new Intl.NumberFormat(locale === "es" ? "es-AR" : "en-US", {
      style: "currency",
      currency,
      currencyDisplay: "code",
    }).format(minor / 100);
}
function usdFormatter(locale: Locale) {
  return (minor: number) =>
    `USD ${new Intl.NumberFormat(locale === "es" ? "es-AR" : "en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(minor / 100)}`;
}
function monthName(month: number, locale: Locale) {
  const value = new Intl.DateTimeFormat(locale === "es" ? "es-AR" : "en-US", {
    month: "short",
  }).format(new Date(2026, month - 1, 1));
  return value.replace(".", "").replace(/^./, (letter) => letter.toUpperCase());
}
function classificationLabel(
  locale: Locale,
  classification?: FinancialClassification,
) {
  return tx(locale, classification ?? "variable");
}
function localizedAreaName(name: string, locale: Locale) {
  const normalized = name.trim().toLocaleLowerCase("es");
  const translations: Record<string, { es: string; en: string }> = {
    estudios: { es: "Estudios", en: "Studies" },
    studies: { es: "Estudios", en: "Studies" },
    trabajo: { es: "Trabajo", en: "Work" },
    work: { es: "Trabajo", en: "Work" },
    salud: { es: "Salud", en: "Health" },
    health: { es: "Salud", en: "Health" },
    personal: { es: "Personal", en: "Personal" },
  };
  return translations[normalized]?.[locale] ?? name;
}
function daysUntil(value: string) {
  return Math.max(
    0,
    Math.ceil(
      (new Date(`${value}T23:59:59`).getTime() - Date.now()) / 86400000,
    ),
  );
}
async function updateProfile(patch: Partial<Profile>) {
  await db.profiles.update(PROFILE_ID, patch);
}
async function rebalanceGoalWeights(areaId: string, quarterId?: string) {
  const goals = await db.projects
    .where("areaId")
    .equals(areaId)
    .filter(
      (goal) =>
        !goal.archived &&
        (!quarterId ||
          !goal.quarterIds?.length ||
          goal.quarterIds.includes(quarterId)),
    )
    .toArray();
  const weights = equalWeights(goals.length);
  await Promise.all(
    goals.map((goal, index) =>
      db.projects.update(goal.id, { weight: weights[index] }),
    ),
  );
}
async function exportData() {
  const [
    areas,
    goals,
    habits,
    logs,
    finances,
    usdHoldings,
    usdInvestments,
    snapshots,
  ] = await Promise.all([
      db.areas.toArray(),
      db.projects.toArray(),
      db.habits.toArray(),
      db.habitLogs.toArray(),
      db.financialTransactions.toArray(),
      db.usdHoldings.toArray(),
      db.usdInvestments.toArray(),
      db.areaProgressSnapshots.toArray(),
    ]);
  const blob = new Blob(
    [
      JSON.stringify(
        {
          areas,
          goals,
          habits,
          habitLogs: logs,
          finances,
          usdHoldings,
          usdInvestments,
          progressSnapshots: snapshots,
        },
        null,
        2,
      ),
    ],
    { type: "application/json" },
  );
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `productivity-${localDate(new Date())}.json`;
  link.click();
  URL.revokeObjectURL(link.href);
}
async function shareProductivity(locale: Locale) {
  const data = {
    title: "Productivity",
    text:
      locale === "es"
        ? "Organizá tus objetivos, hábitos y finanzas con Productivity."
        : "Organize your goals, habits and finances with Productivity.",
    url: location.origin,
  };
  if (navigator.share) await navigator.share(data);
  else await navigator.clipboard.writeText(location.origin);
}
