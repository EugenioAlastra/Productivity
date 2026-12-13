import { useEffect, useRef, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import {
  Archive,
  BarChart3,
  CalendarDays,
  Calculator,
  Check,
  ChevronLeft,
  ChevronRight,
  CirclePlus,
  Download,
  Flame,
  Languages,
  Moon,
  Palette,
  Settings,
  Share2,
  Sun,
  Target,
  Trash2,
  Trophy,
  Volume2,
  WalletCards,
  X,
} from "lucide-react";
import { createId, db } from "./db";
import type {
  Area,
  AreaStatus,
  FinancialClassification,
  FinancialTransaction,
  Habit,
  HabitLog,
  MoneyKind,
  Profile,
  Project,
  Theme,
  UsdHoldings,
  UsdInvestment,
} from "./domain";
import {
  activeHabitsForAreas,
  areaStatus,
  carriedAreaProgress,
  equalWeights,
  expectedQuarterProgress,
  financialSummary,
  FINANCE_OPENING_BALANCE_REVISION,
  goalCompletionSummary,
  goalsByDateForAreas,
  goalsDueWithin,
  isHabitScheduled,
  LEGACY_CASH_OPENING_BALANCE_MINOR,
  LEGACY_DIGITAL_OPENING_BALANCE_MINOR,
  localDate,
  newUserFinanceOpeningFields,
  objectiveProgress,
  quarterIdForDate,
  quarterFor,
  quartersForYear,
  shouldOfferLegacyFinanceReset,
} from "./domain";
import {
  applyUsdAdjustment,
  classificationDistribution,
  descriptionBreakdown,
  newestTransactionsFirst,
  usdHoldingsSummary,
  visibleUsdInvestments,
  type DistributionItem,
} from "./financeAnalytics";
import {
  habitBestStreak,
  habitCompletionHistory,
  habitStreak,
  type HabitHistoryPoint,
} from "./habitAnalytics";
import { formatDisplayDate, formatDisplayTime, parseDisplayDate } from "./dates";
import { deriveThemePalette, normalizeHexColor } from "./color";
import {
  sendDueGoalReminders,
} from "./goalNotifications";
import {
  disableGoalPushNotifications,
  enableGoalPushNotifications,
  sendTestGoalPush,
} from "./pushNotifications";
import { calculateExpression } from "./calculator";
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
const EMPTY_PROJECTS: Project[] = [];

function useCurrentLocalDate() {
  const [today, setToday] = useState(() => localDate(new Date()));

  useEffect(() => {
    let timeout = 0;
    const refresh = () => setToday(localDate(new Date()));
    const scheduleMidnight = () => {
      const now = new Date();
      const nextMidnight = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() + 1,
      );
      timeout = window.setTimeout(() => {
        refresh();
        scheduleMidnight();
      }, nextMidnight.getTime() - now.getTime() + 50);
    };
    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") refresh();
    };

    scheduleMidnight();
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refreshWhenVisible);
    return () => {
      window.clearTimeout(timeout);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, []);

  return today;
}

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
    completedSection: "Completados",
    monthlyFinance: "Resumen financiero mensual",
    income: "Ingresos",
    expenses: "Gastos",
    balance: "Balance",
    money: "Dinero",
    cash: "Efectivo",
    digitalMoney: "Dinero digital",
    addTransaction: "Registrar movimiento",
    editMovement: "Editar movimiento",
    viewFinance: "Ver finanzas",
    legacyFinanceTitle: "Saldos heredados detectados",
    legacyFinanceHelp:
      "Este perfil recibió los saldos de una configuración anterior. Confirmá si te pertenecen o si querés empezar en cero.",
    keepLegacyBalances: "Conservar estos saldos",
    startFinanceAtZero: "Empezar en cero",
    confirmFinanceReset:
      "Efectivo y Dinero digital pasarán a $0. Los movimientos existentes no se borrarán. ¿Continuar?",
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
    calendar: "Calendario",
    goalCalendar: "Calendario de objetivos",
    goalCalendarHelp:
      "Seleccioná un día marcado para ver los objetivos asignados.",
    assignedGoal: "objetivo asignado",
    assignedGoals: "objetivos asignados",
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
    direction: "Dirección",
    metricsLabel: "Métricas",
    habitHelp: "Marcá acciones concretas y observá tu consistencia.",
    addHabit: "Añadir hábito",
    allAreasFilter: "Todas las áreas",
    previousHabitCategories: "Categorías anteriores",
    nextHabitCategories: "Categorías siguientes",
    previousHabitHistory: "Desplazar historial hacia atrás",
    nextHabitHistory: "Desplazar historial hacia adelante",
    history: "Historial",
    habitCompliance: "Cumplimiento de hábitos",
    completedHabits: "Hábitos cumplidos",
    scheduledHabits: "Hábitos programados",
    streak: "Streak",
    bestStreak: "Mejor racha",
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
    breakdownByDescription: "Desglose por descripcion",
    noDescription: "Sin descripcion",
    closeBreakdown: "Cerrar desglose",
    usdHoldings: "Patrimonio en dólares",
    usdSavings: "Dólares ahorrados",
    cashUsdSavings: "Ahorros USD en efectivo",
    digitalUsdSavings: "Ahorros USD digitales",
    usdInvestments: "Dólares invertidos",
    investedCapital: "Capital invertido",
    currentValue: "Valor actual",
    gain: "Ganancia",
    loss: "Pérdida",
    totalHoldings: "Patrimonio total",
    lastUpdated: "Última actualización",
    addInvestment: "Añadir inversión",
    register: "Registrar",
    registeredInvestment: "Inversión registrada",
    editInvestment: "Editar inversión",
    noInvestments: "Sin inversiones registradas",
    investmentType: "Tipo o categoría",
    note: "Nota opcional",
    usdManualNotice:
      "Valores manuales. Usá un importe positivo para sumar o negativo para registrar un retiro.",
    duplicate: "Duplicar",
    movement: "Movimiento",
    actions: "Acciones",
    progressByArea: "Progreso por áreas",
    howCalculated: "¿Cómo se calcula?",
    calculationHelp:
      "Cada trimestre parte del resultado anterior. Cada objetivo vale 100 dividido por la cantidad de objetivos del período y sólo descuenta esa parte al vencer sin cumplirse. Completar objetivos atrasados permite recuperar el progreso.",
    statistics: "Estadísticas",
    preferences: "Preferencias",
    appearance: "Apariencia",
    language: "Idioma",
    accent: "Color principal",
    backgroundColor: "Color de fondo",
    hexColor: "Codigo HEX",
    invalidHexColor: "Usa seis digitos, por ejemplo #c7a75a.",
    notifications: "Notificaciones",
    notificationHelp: "Avisos de objetivos 7 días antes, 3 días antes y el día del vencimiento.",
    enableNotifications: "Activar notificaciones",
    notificationDenied: "El permiso está bloqueado. Habilitá las notificaciones para Productivity desde la configuración del celular o navegador.",
    notificationUnsupported: "Este navegador no admite notificaciones para la app.",
    notificationUnconfigured: "Iniciá sesión y volvé a activar las notificaciones para registrar este dispositivo.",
    testNotification: "Enviar notificación de prueba",
    testNotificationSent: "Notificación enviada. Cerrá la app y revisá la bandeja del celular.",
    testNotificationFailed: "No se pudo enviar la prueba. Volvé a registrar el dispositivo.",
    data: "Datos",
    export: "Exportar datos",
    share: "Compartir Productivity",
    newArea: "Nueva área",
    name: "Nombre",
    description: "Descripción opcional",
    desiredState: "Resultado final del trimestre",
    color: "Color",
    cancel: "Cancelar",
    close: "Cerrar",
    save: "Guardar",
    permanentDelete: "Eliminar o reasignar",
    newGoal: "Nuevo objetivo",
    editGoal: "Editar objetivo",
    deadline: "Fecha límite",
    details: "Más detalles",
    measurable: "Resultado medible",
    completionCriterion: "Criterio de cumplimiento",
    goalProgress: "Avance real",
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
    weeklyDays: "Días de la semana (opcional)",
    weeklyDaysHelp: "Elegí hasta la cantidad indicada en Veces por semana.",
    newMovement: "Nuevo movimiento",
    type: "Tipo",
    expense: "Gasto",
    incomeOne: "Ingreso",
    amount: "Importe",
    calculator: "Calculadora",
    openCalculator: "Abrir calculadora",
    useResult: "Usar resultado",
    invalidCalculation: "Revisá la cuenta antes de continuar.",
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
    viewArchivedGoals: "Ver objetivos archivados",
    noArchivedGoals: "No hay objetivos archivados.",
    nextMonth: "Próximo mes",
    nextWeek: "Próxima semana",
    upcomingGoals: "Próximos",
    noUpcomingGoals: "No hay objetivos para este período.",
    selectDateCalendar: "Abrir calendario",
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
    completedSection: "Completed",
    monthlyFinance: "Monthly financial summary",
    income: "Income",
    expenses: "Expenses",
    balance: "Balance",
    money: "Money",
    cash: "Cash",
    digitalMoney: "Digital money",
    addTransaction: "Add transaction",
    editMovement: "Edit transaction",
    viewFinance: "View finance",
    legacyFinanceTitle: "Inherited balances detected",
    legacyFinanceHelp:
      "This profile received balances from an earlier setup. Confirm whether they belong to you or whether you want to start at zero.",
    keepLegacyBalances: "Keep these balances",
    startFinanceAtZero: "Start at zero",
    confirmFinanceReset:
      "Cash and Digital money will be set to $0. Existing transactions will not be deleted. Continue?",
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
    calendar: "Calendar",
    goalCalendar: "Goal calendar",
    goalCalendarHelp: "Select a marked day to see its assigned goals.",
    assignedGoal: "assigned goal",
    assignedGoals: "assigned goals",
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
    direction: "Direction",
    metricsLabel: "Metrics",
    habitHelp: "Track concrete actions and see your consistency.",
    addHabit: "Add habit",
    allAreasFilter: "All areas",
    previousHabitCategories: "Previous categories",
    nextHabitCategories: "Next categories",
    previousHabitHistory: "Scroll history backward",
    nextHabitHistory: "Scroll history forward",
    history: "History",
    habitCompliance: "Habit completion",
    completedHabits: "Completed habits",
    scheduledHabits: "Scheduled habits",
    streak: "Streak",
    bestStreak: "Best streak",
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
    breakdownByDescription: "Breakdown by description",
    noDescription: "No description",
    closeBreakdown: "Close breakdown",
    usdHoldings: "USD holdings",
    usdSavings: "USD savings",
    cashUsdSavings: "Cash USD savings",
    digitalUsdSavings: "Digital USD savings",
    usdInvestments: "USD investments",
    investedCapital: "Invested capital",
    currentValue: "Current value",
    gain: "Gain",
    loss: "Loss",
    totalHoldings: "Total holdings",
    lastUpdated: "Last updated",
    addInvestment: "Add investment",
    register: "Register",
    registeredInvestment: "Registered investment",
    editInvestment: "Edit investment",
    noInvestments: "No investments recorded",
    investmentType: "Type or category",
    note: "Optional note",
    usdManualNotice:
      "Manual values. Use a positive amount to add funds or a negative amount to record a withdrawal.",
    duplicate: "Duplicate",
    movement: "Movement",
    actions: "Actions",
    progressByArea: "Progress by area",
    howCalculated: "How is it calculated?",
    calculationHelp:
      "Each quarter starts from the previous result. Each goal is worth 100 divided by the number of goals in that period and subtracts that share only if its deadline passes unmet. Completing overdue goals restores progress.",
    statistics: "Statistics",
    preferences: "Preferences",
    appearance: "Appearance",
    language: "Language",
    accent: "Accent color",
    backgroundColor: "Background color",
    hexColor: "HEX code",
    invalidHexColor: "Use six digits, for example #c7a75a.",
    notifications: "Notifications",
    notificationHelp: "Goal alerts 7 days before, 3 days before and on the due date.",
    enableNotifications: "Enable notifications",
    notificationDenied: "Permission is blocked. Enable notifications for Productivity in your phone or browser settings.",
    notificationUnsupported: "This browser does not support app notifications.",
    notificationUnconfigured: "Sign in and enable notifications again to register this device.",
    testNotification: "Send test notification",
    testNotificationSent: "Notification sent. Close the app and check your phone notifications.",
    testNotificationFailed: "The test could not be sent. Register this device again.",
    data: "Data",
    export: "Export data",
    share: "Share Productivity",
    newArea: "New area",
    name: "Name",
    description: "Optional description",
    desiredState: "Quarterly final outcome",
    color: "Color",
    cancel: "Cancel",
    close: "Close",
    save: "Save",
    permanentDelete: "Delete or reassign",
    newGoal: "New goal",
    editGoal: "Edit goal",
    deadline: "Deadline",
    details: "More details",
    measurable: "Measurable result",
    completionCriterion: "Completion criterion",
    goalProgress: "Actual progress",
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
    weeklyDays: "Days of the week (optional)",
    weeklyDaysHelp: "Choose up to the number set in Times per week.",
    newMovement: "New transaction",
    type: "Type",
    expense: "Expense",
    incomeOne: "Income",
    amount: "Amount",
    calculator: "Calculator",
    openCalculator: "Open calculator",
    useResult: "Use result",
    invalidCalculation: "Check the calculation before continuing.",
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
    viewArchivedGoals: "View archived goals",
    noArchivedGoals: "There are no archived goals.",
    nextMonth: "Next month",
    nextWeek: "Next week",
    upcomingGoals: "Upcoming",
    noUpcomingGoals: "There are no goals for this period.",
    selectDateCalendar: "Open calendar",
    restore: "Restore",
    light: "Light",
    dark: "Dark",
    system: "System",
  },
} as const;
type CopyKey = keyof typeof copy.es;
const tx = (locale: Locale, key: CopyKey) => copy[locale][key];

function createDefaultProfile(): Profile {
  return {
    id: PROFILE_ID,
    nickname: "",
    onboardingDone: false,
    setupVersion: 0,
    theme: "dark",
    accent: "#c7a75a",
    background: "#11120f",
    language: navigator.language.startsWith("en") ? "en" : "es",
    notificationsEnabled: true,
    ...newUserFinanceOpeningFields(new Date().toISOString()),
  };
}

const CASH_OPENING_BALANCE_MINOR = LEGACY_CASH_OPENING_BALANCE_MINOR;
const PREVIOUS_DIGITAL_OPENING_BALANCE_MINOR = 2_985_000;
const DIGITAL_OPENING_BALANCE_MINOR = LEGACY_DIGITAL_OPENING_BALANCE_MINOR;
const FINANCE_OPENING_BALANCE_AT = new Date().toISOString();

function financeOpeningState(profile: Profile) {
  const storedDigital = profile.digitalOpeningBalanceMinor;
  return {
    balances: {
      cash: profile.cashOpeningBalanceMinor ?? CASH_OPENING_BALANCE_MINOR,
      digital:
        storedDigital === undefined ||
        (profile.financeOpeningBalanceRevision !==
          FINANCE_OPENING_BALANCE_REVISION &&
          storedDigital === PREVIOUS_DIGITAL_OPENING_BALANCE_MINOR)
          ? DIGITAL_OPENING_BALANCE_MINOR
          : storedDigital,
    },
    startsAt: profile.financeOpeningBalanceAt ?? FINANCE_OPENING_BALANCE_AT,
  };
}

export function App() {
  const [syncState, setSyncState] = useState(currentSyncState);
  const profile = useLiveQuery(
    () => db.profiles.get(PROFILE_ID),
    [syncState.storageScope],
    null,
  );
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
    return <main className="loading">Sincronizando…</main>;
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

function PrivateLogin() {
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
          src="/assets/productivity-symbol-ui-v2.png"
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
    ) ?? EMPTY_PROJECTS;
  const storedHabits =
    useLiveQuery(
      () => db.habits.filter((habit) => !habit.archived).toArray(),
      [],
    ) ?? [];
  const habits = activeHabitsForAreas(storedHabits, areas);
  const logs = useLiveQuery(() => db.habitLogs.toArray(), []) ?? [];
  const calculatedHabitStreakRecord = habitBestStreak(
    habits,
    logs,
    localDate(new Date()),
  );
  const habitStreakRecord = Math.max(
    profile.habitStreakRecord ?? 0,
    calculatedHabitStreakRecord,
  );
  const finances =
    useLiveQuery(() => db.financialTransactions.toArray(), []) ?? [];
  const usdHoldings = useLiveQuery(() => db.usdHoldings.get("usd-holdings"), []);
  const usdInvestments = useLiveQuery(() => db.usdInvestments.toArray(), []) ?? [];
  const quarter = quarterFor();
  useEffect(() => {
    if (calculatedHabitStreakRecord <= (profile.habitStreakRecord ?? 0)) return;
    void updateProfile({ habitStreakRecord: calculatedHabitStreakRecord });
  }, [calculatedHabitStreakRecord, profile.habitStreakRecord]);
  useEffect(() => {
    if (
      profile.cashOpeningBalanceMinor !== undefined &&
      profile.digitalOpeningBalanceMinor !== undefined &&
      profile.financeOpeningBalanceAt &&
      profile.financeOpeningBalanceRevision === FINANCE_OPENING_BALANCE_REVISION
    )
      return;
    void updateProfile({
      cashOpeningBalanceMinor:
        profile.cashOpeningBalanceMinor ?? CASH_OPENING_BALANCE_MINOR,
      digitalOpeningBalanceMinor:
        profile.digitalOpeningBalanceMinor === undefined ||
        profile.digitalOpeningBalanceMinor ===
          PREVIOUS_DIGITAL_OPENING_BALANCE_MINOR
          ? DIGITAL_OPENING_BALANCE_MINOR
          : profile.digitalOpeningBalanceMinor,
      financeOpeningBalanceAt:
        profile.financeOpeningBalanceAt ?? FINANCE_OPENING_BALANCE_AT,
      financeOpeningBalanceRevision: FINANCE_OPENING_BALANCE_REVISION,
    });
  }, [
    profile.cashOpeningBalanceMinor,
    profile.digitalOpeningBalanceMinor,
    profile.financeOpeningBalanceAt,
    profile.financeOpeningBalanceRevision,
  ]);
  useEffect(() => {
    const theme =
      profile.theme === "system"
        ? matchMedia("(prefers-color-scheme: light)").matches
          ? "light"
          : "dark"
        : profile.theme;
    document.documentElement.dataset.theme = theme;
    const palette = deriveThemePalette(profile.background ?? (theme === "dark" ? "#11120f" : "#f4f1e9"), profile.accent);
    const rootStyle = document.documentElement.style;
    rootStyle.setProperty("--accent", profile.accent);
    rootStyle.setProperty("--accent-text", palette.accentText);
    rootStyle.setProperty("--bg", palette.bg);
    rootStyle.setProperty("--surface", palette.surface);
    rootStyle.setProperty("--surface-2", palette.surface2);
    rootStyle.setProperty("--text", palette.text);
    rootStyle.setProperty("--muted", palette.muted);
    rootStyle.setProperty("--border", palette.border);
    rootStyle.setProperty("--line", palette.line);
    rootStyle.setProperty("--shadow", palette.shadow);
    document.documentElement.lang = locale;
  }, [profile.theme, profile.accent, profile.background, locale]);
  useEffect(() => {
    if (!profile.notificationsEnabled) return;
    const checkReminders = () => {
      if (document.visibilityState === "visible")
        void sendDueGoalReminders(projects, locale).catch(() => undefined);
    };
    checkReminders();
    const interval = window.setInterval(checkReminders, 60_000);
    window.addEventListener("focus", checkReminders);
    document.addEventListener("visibilitychange", checkReminders);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", checkReminders);
      document.removeEventListener("visibilitychange", checkReminders);
    };
  }, [profile.notificationsEnabled, projects, locale]);
  const nav: { tab: Tab; icon: React.ReactNode; label: CopyKey }[] = [
    { tab: "today", icon: <BarChart3 />, label: "today" },
    { tab: "goals", icon: <Target />, label: "goals" },
    { tab: "habits", icon: <Flame />, label: "habits" },
    { tab: "finance", icon: <WalletCards />, label: "finance" },
    { tab: "progress", icon: <BarChart3 />, label: "progress" },
  ];
  const go = (next: Tab) => {
    setTab(next);
  };
  return (
    <div className="app-shell compact-ui">
      <aside className="sidebar">
        <div className="brand-row">
          <img
            className="brand-small"
            src="/assets/productivity-symbol-ui-v2.png"
            alt=""
          />
          <strong>Productivity</strong>
        </div>
        {supabaseConfigured && (
          <button
            className={`sync-indicator ${syncState.status}`}
            onClick={() => void synchronize()}
            title={syncState.message}
          >
            {syncLabel(syncState, locale)}
          </button>
        )}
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
      <button
        className={`mobile-settings-button${tab === "settings" ? " active" : ""}`}
        aria-label={tx(locale, "settings")}
        onClick={() => go("settings")}
      >
        <Settings />
      </button>
      <main className="workspace">
        {tab === "today" && (
          <Today
            profile={profile}
            accountCreatedAt={syncState.session?.user.created_at}
            areas={areas}
            projects={projects}
            habits={habits}
            logs={logs}
            bestStreak={habitStreakRecord}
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
            bestStreak={habitStreakRecord}
            quarter={quarter}
            onHabit={setHabitDialog}
          />
        )}
        {tab === "finance" && (
          <FinancePage
            locale={locale}
            profile={profile}
            accountCreatedAt={syncState.session?.user.created_at}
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
        {nav.map((item) => (
          <button
            key={item.tab}
            aria-label={tx(locale, item.label)}
            className={tab === item.tab ? "active" : ""}
            onClick={() => go(item.tab)}
          >
            {item.icon}
          </button>
        ))}
      </nav>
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
  accountCreatedAt,
  areas,
  projects,
  habits,
  logs,
  bestStreak,
  finances,
  quarter,
  onHabit,
  onManual,
  onNavigate,
}: {
  profile: Profile;
  accountCreatedAt?: string;
  areas: Area[];
  projects: Project[];
  habits: Habit[];
  logs: HabitLog[];
  bestStreak: number;
  finances: FinancialTransaction[];
  quarter: ReturnType<typeof quarterFor>;
  onHabit: () => void;
  onManual: () => void;
  onNavigate: (tab: Tab) => void;
}) {
  const locale = profile.language;
  const today = useCurrentLocalDate();
  const scheduled = habits.filter((habit) =>
    isHabitScheduled(habit, new Date()),
  );
  const isCompletedToday = (habit: Habit) =>
    logs.some(
      (log) =>
        log.habitId === habit.id && log.date === today && log.completed,
    );
  const pendingHabits = scheduled.filter((habit) => !isCompletedToday(habit));
  const completedHabits = scheduled.filter(isCompletedToday);
  const streak = habitStreak(habits, logs, today);
  const monthKey = today.slice(0, 7);
  const monthly = finances.filter((item) => item.date.startsWith(monthKey));
  const summary = financialSummary(monthly);
  const opening = financeOpeningState(profile);
  const accountSummary = financialSummary(
    finances.filter(
      (item) =>
        item.currency === (profile.currency ?? "ARS") &&
        item.createdAt >= opening.startsAt,
    ),
    opening.balances,
  );
  const offerLegacyFinanceReset = shouldOfferLegacyFinanceReset(
    profile,
    finances.length,
    accountCreatedAt,
  );
  const money = moneyFormatter(locale, profile.currency ?? "ARS");
  const activeAreaMetrics = areas
    .map((area) => ({
      area,
      ...areaMetric(area, projects, quarter, new Date()),
    }));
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
                  completedHabits.length
                }
                /{scheduled.length} {tx(locale, "completed")}
              </small>
            </div>
            <StreakCounters
              locale={locale}
              currentDays={streak}
              bestDays={bestStreak}
            />
          </div>
          <div className="today-habit-section">
          {areas.map((area) => {
            const areaHabits = pendingHabits.filter(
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
                    done={false}
                  />
                ))}
              </div>
            );
          })}
          </div>
          {completedHabits.length > 0 && (
            <div className="today-habit-section completed-habits-section">
              <div className="completed-habits-divider">
                <span>{tx(locale, "completedSection")}</span>
              </div>
              {areas.map((area) => {
                const areaHabits = completedHabits.filter(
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
                        done
                      />
                    ))}
                  </div>
                );
              })}
            </div>
          )}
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
          <div className="compact-metrics finance-balance-metrics">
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
              label={tx(locale, "cash")}
              value={money(accountSummary.cashBalance)}
              tone="balance"
            />
            <Metric
              label={tx(locale, "digitalMoney")}
              value={money(accountSummary.digitalBalance)}
              tone="balance"
            />
          </div>
          <LegacyFinanceOpeningNotice
            locale={locale}
            visible={offerLegacyFinanceReset}
          />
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
  const [selectedHorizon, setSelectedHorizon] = useState<7 | 30>();
  const [selectedCalendar, setSelectedCalendar] = useState(false);
  const [selectedGoal, setSelectedGoal] = useState<string>();
  const [showArchived, setShowArchived] = useState(false);
  const archivedProjects =
    useLiveQuery(() => db.projects.filter((project) => project.archived).toArray(), []) ??
    [];
  const selectedQuarter = quartersForYear(year)[q - 1];
  const today = useCurrentLocalDate();
  const visibleAreas = areas;
  const visibleProjects = projects.filter(
    (project) => quarterIdForDate(project.endDate) === selectedQuarter.id,
  );
  const area = visibleAreas.find((item) => item.id === selected);
  const openHorizon = (horizon: 7 | 30) => {
    window.history.pushState(
      { ...window.history.state, productivityGoalSubsection: { horizon } },
      "",
    );
    setSelected(undefined);
    setSelectedCalendar(false);
    setSelectedHorizon(horizon);
  };
  const openCalendar = () => {
    window.history.pushState(
      { ...window.history.state, productivityGoalSubsection: { calendar: true } },
      "",
    );
    setSelected(undefined);
    setSelectedHorizon(undefined);
    setSelectedCalendar(true);
  };
  const openArea = (areaId: string, goalId?: string) => {
    const goal = goalId ? projects.find((item) => item.id === goalId) : undefined;
    if (goal) {
      const goalQuarter = quarterIdForDate(goal.endDate);
      setYear(Number(goalQuarter.slice(0, 4)));
      setQ(Number(goalQuarter.slice(-1)));
    }
    window.history.pushState(
      {
        ...window.history.state,
        productivityGoalSubsection: {
          horizon: selectedHorizon,
          areaId,
          goalId,
        },
      },
      "",
    );
    setSelectedGoal(goalId);
    setSelectedCalendar(false);
    setSelected(areaId);
  };
  const backFromSubsection = () => {
    if (window.history.state?.productivityGoalSubsection) window.history.back();
    else {
      setSelected(undefined);
      setSelectedHorizon(undefined);
      setSelectedCalendar(false);
    }
  };
  useEffect(() => {
    const restoreSubsection = (event: PopStateEvent) => {
      const subsection = event.state?.productivityGoalSubsection as
        | {
            horizon?: 7 | 30;
            calendar?: boolean;
            areaId?: string;
            goalId?: string;
          }
        | undefined;
      setSelectedHorizon(subsection?.horizon);
      setSelectedCalendar(Boolean(subsection?.calendar));
      setSelectedGoal(subsection?.goalId);
      setSelected(subsection?.areaId);
    };
    window.addEventListener("popstate", restoreSubsection);
    return () => window.removeEventListener("popstate", restoreSubsection);
  }, []);
  if (area)
    return (
      <AreaRoadmap
        locale={locale}
        area={area}
        projects={visibleProjects.filter(
          (project) => project.areaId === area.id,
        )}
        focusGoalId={selectedGoal}
        quarter={selectedQuarter}
        onBack={backFromSubsection}
        onEditArea={() => onArea(area)}
        onGoal={(goal) => onGoal(area.id, goal, selectedQuarter)}
      />
    );
  if (selectedHorizon)
    return (
      <GoalHorizonDetail
        title={tx(locale, selectedHorizon === 7 ? "nextWeek" : "nextMonth")}
        days={selectedHorizon}
        locale={locale}
        today={today}
        areas={visibleAreas}
        projects={projects}
        onGoal={openArea}
        onBack={backFromSubsection}
      />
    );
  if (selectedCalendar)
    return (
      <GoalCalendarDetail
        locale={locale}
        areas={visibleAreas}
        projects={visibleProjects}
        quarter={selectedQuarter}
        onGoal={openArea}
        onBack={backFromSubsection}
      />
    );
  return (
    <>
      <header className="page-header compact-header">
        <div>
          <p className="eyebrow">{tx(locale, "direction")}</p>
          <h1>{tx(locale, "areasGoals")}</h1>
        </div>
        <div className="toolbar-actions">
          <button className="ghost" onClick={() => setShowArchived(true)}>
            <Archive />
            {tx(locale, "viewArchivedGoals")}
          </button>
          <button className="primary" onClick={() => onArea("new")}>
            <CirclePlus />
            {tx(locale, "addArea")}
          </button>
        </div>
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
          setSelectedCalendar(false);
        }}
      />
      <div className="goal-horizon-grid">
        <GoalHorizonEntry
          title={tx(locale, "nextMonth")}
          days={30}
          today={today}
          projects={projects}
          areaIds={visibleAreas.map((area) => area.id)}
          onOpen={() => openHorizon(30)}
        />
        <GoalHorizonEntry
          title={tx(locale, "nextWeek")}
          days={7}
          today={today}
          projects={projects}
          areaIds={visibleAreas.map((area) => area.id)}
          onOpen={() => openHorizon(7)}
        />
        <GoalCalendarEntry
          locale={locale}
          areas={visibleAreas}
          projects={visibleProjects}
          quarter={selectedQuarter}
          onOpen={openCalendar}
        />
      </div>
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
              onClick={() => openArea(item.id)}
            >
              <h2>{item.name}</h2>
              <p>{item.desiredState}</p>
              <ProgressBar value={metric.actual} color={item.color} />
              <strong>{percent(metric.actual, locale)}</strong>
              <small className={`area-status ${metric.status}`}>
                {statusLabel(
                  metric.status,
                  locale,
                )}
              </small>
            </button>
          );
        })}
      </div>
      {showArchived && (
        <Modal onClose={() => setShowArchived(false)}>
          <section className="archived-goals-dialog">
            <div className="panel-heading">
              <h2>{tx(locale, "archivedGoals")}</h2>
              <button
                className="ghost"
                onClick={() => setShowArchived(false)}
              >
                {tx(locale, "cancel")}
              </button>
            </div>
            {archivedProjects.length ? (
              <div className="archived-goal-list">
                {archivedProjects.map((goal) => (
                  <article className="managed-row" key={goal.id}>
                    <div>
                      <strong>{goal.name}</strong>
                      <small>{formatDate(goal.endDate, locale)}</small>
                    </div>
                    <button
                      className="primary"
                      onClick={() =>
                        void db.projects
                          .update(goal.id, { archived: false })
                          .then(() =>
                            rebalanceGoalWeights(
                              goal.areaId,
                              goal.quarterIds?.[0],
                            ),
                          )
                      }
                    >
                      {tx(locale, "restore")}
                    </button>
                  </article>
                ))}
              </div>
            ) : (
              <Empty text={tx(locale, "noArchivedGoals")} />
            )}
          </section>
        </Modal>
      )}
    </>
  );
}

function GoalHorizonEntry({
  title,
  days,
  today,
  projects,
  areaIds,
  onOpen,
}: {
  title: string;
  days: number;
  today: string;
  projects: Project[];
  areaIds: Iterable<string>;
  onOpen: () => void;
}) {
  const summary = goalsDueWithin(projects, today, days, areaIds);
  const count = summary.pending.length + summary.upcoming.length;

  return (
    <button
      className="panel goal-horizon-entry"
      type="button"
      aria-label={`${title}: ${count}`}
      onClick={onOpen}
    >
      <span>
        <strong>{title}</strong>
        <small>{count}</small>
      </span>
      <ChevronRight />
    </button>
  );
}

function GoalCalendarEntry({
  locale,
  areas,
  projects,
  quarter,
  onOpen,
}: {
  locale: Locale;
  areas: Area[];
  projects: Project[];
  quarter: ReturnType<typeof quarterFor>;
  onOpen: () => void;
}) {
  const grouped = goalsByDateForAreas(
    projects,
    areas.map((area) => area.id),
    quarter.startsAt,
    quarter.endsAt,
  );
  const count = [...grouped.values()].reduce(
    (total, goals) => total + goals.length,
    0,
  );

  return (
    <button
      className="panel goal-horizon-entry global-goal-calendar-entry"
      type="button"
      aria-label={`${tx(locale, "calendar")}: ${count}`}
      onClick={onOpen}
    >
      <span>
        <strong>{tx(locale, "calendar")}</strong>
        <small>{count}</small>
      </span>
      <CalendarDays />
    </button>
  );
}

function GoalCalendarDetail({
  locale,
  areas,
  projects,
  quarter,
  onGoal,
  onBack,
}: {
  locale: Locale;
  areas: Area[];
  projects: Project[];
  quarter: ReturnType<typeof quarterFor>;
  onGoal: (areaId: string, goalId: string) => void;
  onBack: () => void;
}) {
  return (
    <>
      <div className="toolbar-actions">
        <button className="ghost" onClick={onBack}>
          <ChevronLeft />
          {tx(locale, "areasGoals")}
        </button>
      </div>
      <QuarterGoalCalendar
        locale={locale}
        areas={areas}
        projects={projects}
        quarter={quarter}
        calendarId={`goal-calendar-all-${quarter.id}`}
        eyebrow={tx(locale, "allAreas")}
        groupByArea
        globalView
        onGoal={onGoal}
      />
    </>
  );
}

function GoalHorizonDetail({
  title,
  days,
  locale,
  today,
  areas,
  projects,
  onGoal,
  onBack,
}: {
  title: string;
  days: number;
  locale: Locale;
  today: string;
  areas: Area[];
  projects: Project[];
  onGoal: (areaId: string, goalId: string) => void;
  onBack: () => void;
}) {
  const summary = goalsDueWithin(
    projects,
    today,
    days,
    areas.map((area) => area.id),
  );
  const groups = (goals: Project[]) =>
    areas
      .map((area) => ({
        area,
        goals: goals.filter((goal) => goal.areaId === area.id),
      }))
      .filter((group) => group.goals.length);
  const pendingGroups = groups(summary.pending);
  const upcomingGroups = groups(summary.upcoming);

  return (
    <>
      <div className="toolbar-actions">
        <button className="ghost" onClick={onBack}>
          <ChevronLeft />
          {tx(locale, "areasGoals")}
        </button>
      </div>
      <header className="page-header compact-header goal-horizon-header">
        <div>
          <p className="eyebrow">{tx(locale, "direction")}</p>
          <h1>{title}</h1>
        </div>
      </header>
      <section className="panel goal-horizon goal-horizon-detail" aria-label={title}>
      {!pendingGroups.length && !upcomingGroups.length ? (
        <small className="goal-horizon-empty">{tx(locale, "noUpcomingGoals")}</small>
      ) : (
        <>
          {pendingGroups.length > 0 && (
            <GoalHorizonGroups
              label={tx(locale, "pending")}
              tone="pending"
              groups={pendingGroups}
              locale={locale}
              onGoal={onGoal}
            />
          )}
          {upcomingGroups.length > 0 && (
            <GoalHorizonGroups
              label={tx(locale, "upcomingGoals")}
              groups={upcomingGroups}
              locale={locale}
              onGoal={onGoal}
            />
          )}
        </>
      )}
      </section>
    </>
  );
}

function GoalHorizonGroups({
  label,
  tone,
  groups,
  locale,
  onGoal,
}: {
  label: string;
  tone?: "pending";
  groups: { area: Area; goals: Project[] }[];
  locale: Locale;
  onGoal: (areaId: string, goalId: string) => void;
}) {
  return (
    <div className={`goal-horizon-section${tone ? ` ${tone}` : ""}`}>
      <strong className="goal-horizon-label">{label}</strong>
      {groups.map(({ area, goals }) => (
        <div className="goal-horizon-area" key={area.id}>
          <div className="goal-horizon-area-name">
            <span style={{ background: area.color }} />
            {area.name}
          </div>
          <ul>
            {goals.map((goal) => (
              <li key={goal.id}>
                <button type="button" onClick={() => onGoal(area.id, goal.id)}>
                  <span>{goal.name}</span>
                  <time dateTime={goal.endDate}>{formatDate(goal.endDate, locale)}</time>
                  <ChevronRight />
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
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
  const selectedRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (matchMedia("(max-width: 900px)").matches)
      selectedRef.current?.scrollIntoView({
        behavior: "auto",
        block: "nearest",
        inline: "center",
      });
  }, [year, quarter]);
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
            ref={quarter === index + 1 ? selectedRef : undefined}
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
  focusGoalId,
  quarter,
  onBack,
  onEditArea,
  onGoal,
}: {
  locale: Locale;
  area: Area;
  projects: Project[];
  focusGoalId?: string;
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
  const status = metric.status;
  const [showGoalCalendar, setShowGoalCalendar] = useState(false);
  const [calendarFocusGoalId, setCalendarFocusGoalId] = useState<string>();
  const targetGoalId = calendarFocusGoalId ?? focusGoalId;
  useEffect(() => {
    if (!targetGoalId || showGoalCalendar) return;
    const frame = requestAnimationFrame(() => {
      const target = document.getElementById(`goal-${targetGoalId}`);
      target?.scrollIntoView({ behavior: "smooth", block: "center" });
      target?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [targetGoalId, projects, showGoalCalendar]);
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
      progressOverride: !goal.completed
        ? 100
        : (goal.progressBeforeCompletion ?? 0),
      progressBeforeCompletion: !goal.completed
        ? objectiveProgress(goal)
        : undefined,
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
      <header className="area-hero compact-hero area-hero-layout">
        <div className="area-hero-summary">
          <p className="eyebrow area-detail-name">
            {area.name} · {quarter.id}
          </p>
          <h1 className="area-detail-criterion">{area.desiredState}</h1>
          <span>
            {daysUntil(quarter.endsAt)} {tx(locale, "daysLeft")}
          </span>
          <div className="progress-comparison">
            <strong>
              {tx(locale, "actual")} {percent(metric.actual, locale)}
            </strong>
            <b className={`area-status ${status}`}>
              {statusLabel(status, locale)}
            </b>
          </div>
        </div>
        <div className="area-hero-companions">
          <button
            className="ghost goal-calendar-toggle"
            aria-controls={`goal-calendar-${area.id}`}
            aria-expanded={showGoalCalendar}
            onClick={() => {
              setCalendarFocusGoalId(undefined);
              setShowGoalCalendar((visible) => !visible);
            }}
          >
            <CalendarDays />
            {tx(locale, "calendar")}
          </button>
          <aside className="area-hero-habits">
            <strong>{tx(locale, "habitsLinked")}</strong>
            {habits.length ? (
              <ul>
                {habits.map((habit) => (
                  <li key={habit.id}>{habit.name}</li>
                ))}
              </ul>
            ) : (
              <small>{tx(locale, "noHabits")}</small>
            )}
          </aside>
        </div>
      </header>
      {showGoalCalendar && (
        <QuarterGoalCalendar
          locale={locale}
          areas={[area]}
          projects={projects}
          quarter={quarter}
          calendarId={`goal-calendar-${area.id}`}
          eyebrow={area.name}
          onGoal={(_areaId, goalId) => {
            setShowGoalCalendar(false);
            setCalendarFocusGoalId(goalId);
          }}
        />
      )}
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
                id={`goal-${goal.id}`}
                tabIndex={-1}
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
                  </div>
                  <label className="roadmap-progress">
                    <span>{tx(locale, "goalProgress")}</span>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      step="1"
                      value={objectiveProgress(goal)}
                      disabled={goal.completed}
                      aria-label={`${tx(locale, "goalProgress")}: ${goal.name}`}
                      onChange={(event) =>
                        void db.projects.update(goal.id, {
                          progressOverride: Number(event.target.value),
                        })
                      }
                    />
                    <div className="progress-number-control">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="1"
                        value={objectiveProgress(goal)}
                        disabled={goal.completed}
                        aria-label={`${tx(locale, "goalProgress")} (%): ${goal.name}`}
                        onChange={(event) => {
                          const value = event.target.valueAsNumber;
                          if (Number.isFinite(value))
                            void db.projects.update(goal.id, {
                              progressOverride: Math.min(100, Math.max(0, value)),
                            });
                        }}
                      />
                      <span>%</span>
                    </div>
                  </label>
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

function QuarterGoalCalendar({
  locale,
  areas,
  projects,
  quarter,
  calendarId,
  eyebrow,
  groupByArea = false,
  globalView = false,
  onGoal,
}: {
  locale: Locale;
  areas: Area[];
  projects: Project[];
  quarter: ReturnType<typeof quarterFor>;
  calendarId: string;
  eyebrow: string;
  groupByArea?: boolean;
  globalView?: boolean;
  onGoal: (areaId: string, goalId: string) => void;
}) {
  const [selectedDate, setSelectedDate] = useState<string>();
  const today = useCurrentLocalDate();
  const goalsByDate = goalsByDateForAreas(
    projects,
    areas.map((area) => area.id),
    quarter.startsAt,
    quarter.endsAt,
  );
  const months = quarterCalendarMonths(quarter.startsAt);
  const weekdays = calendarWeekdays(locale);
  const selectedGoals = selectedDate
    ? (goalsByDate.get(selectedDate) ?? [])
    : [];
  const selectedGroups = areas
    .map((area) => ({
      area,
      goals: selectedGoals.filter((goal) => goal.areaId === area.id),
    }))
    .filter((group) => group.goals.length > 0);

  return (
    <section
      className={`panel quarter-goal-calendar${globalView ? " global-goal-calendar" : ""}`}
      id={calendarId}
      aria-labelledby={`${calendarId}-title`}
    >
      <header className="goal-calendar-header">
        <div>
          <p className="eyebrow">{eyebrow}</p>
          <h2 id={`${calendarId}-title`}>
            {tx(locale, "goalCalendar")}
          </h2>
          <small>{tx(locale, "goalCalendarHelp")}</small>
        </div>
        <span className="goal-calendar-quarter">{quarter.id}</span>
      </header>
      <div className="goal-calendar-months">
        {months.map((month) => (
          <section className="goal-calendar-month" key={month.id}>
            <h3>{formatCalendarMonth(month.date, locale)}</h3>
            <div className="goal-calendar-weekdays" aria-hidden="true">
              {weekdays.map((weekday) => (
                <span key={weekday}>{weekday}</span>
              ))}
            </div>
            <div className="goal-calendar-days">
              {Array.from({ length: month.leadingDays }, (_, index) => (
                <span
                  className="goal-calendar-blank"
                  aria-hidden="true"
                  key={`blank-${index}`}
                />
              ))}
              {Array.from({ length: month.days }, (_, index) => {
                const day = index + 1;
                const date = localDate(
                  new Date(month.year, month.monthIndex, day, 12),
                );
                const goals = goalsByDate.get(date) ?? [];
                const completion = goalCompletionSummary(goals);
                const isToday = date === today;
                const dateLabel = formatCalendarDate(date, locale);
                const countLabel = `${goals.length} ${tx(
                  locale,
                  goals.length === 1 ? "assignedGoal" : "assignedGoals",
                )}`;
                const todayLabel = isToday
                  ? ` · ${tx(locale, "currentDay")}`
                  : "";
                return (
                  <button
                    type="button"
                    className={`goal-calendar-day${goals.length ? " has-goals" : ""}`}
                    data-date={date}
                    aria-current={isToday ? "date" : undefined}
                    aria-label={
                      goals.length
                        ? `${dateLabel}: ${countLabel}, ${completion.completed}/${completion.total} ${tx(locale, "completed")}${todayLabel}`
                        : `${dateLabel}${todayLabel}`
                    }
                    disabled={!goals.length}
                    key={date}
                    onClick={() => setSelectedDate(date)}
                  >
                    {isToday && (
                      <span
                        className="goal-calendar-today-marker"
                        aria-hidden="true"
                      />
                    )}
                    <time dateTime={date}>{day}</time>
                    {goals.length > 0 && (
                      <span className="goal-calendar-marker" aria-hidden="true">
                        <Target />
                        <b>
                          {completion.completed}/{completion.total}
                        </b>
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </div>
      {selectedDate && selectedGoals.length > 0 && (
        <Modal onClose={() => setSelectedDate(undefined)}>
          <div className="goal-date-dialog">
            <header className="goal-date-dialog-header">
              <div>
                <p className="eyebrow">
                  {groupByArea ? tx(locale, "allAreas") : eyebrow}
                </p>
                <h2>{formatCalendarDate(selectedDate, locale)}</h2>
                <small>
                  {selectedGoals.length}{" "}
                  {tx(
                    locale,
                    selectedGoals.length === 1
                      ? "assignedGoal"
                      : "assignedGoals",
                  )}
                </small>
              </div>
              <button
                type="button"
                className="icon-button"
                aria-label={tx(locale, "close")}
                onClick={() => setSelectedDate(undefined)}
              >
                <X />
              </button>
            </header>
            {groupByArea ? (
              <div className="goal-date-area-groups">
                {selectedGroups.map(({ area, goals }) => (
                  <section className="goal-date-area-group" key={area.id}>
                    <div className="goal-date-area-name">
                      <span style={{ background: area.color }} />
                      <strong>{area.name}</strong>
                    </div>
                    <GoalDateList
                      goals={goals}
                      locale={locale}
                      today={today}
                      onGoal={(areaId, goalId) => {
                        setSelectedDate(undefined);
                        onGoal(areaId, goalId);
                      }}
                    />
                  </section>
                ))}
              </div>
            ) : (
              <GoalDateList
                goals={selectedGoals}
                locale={locale}
                today={today}
                onGoal={(areaId, goalId) => {
                  setSelectedDate(undefined);
                  onGoal(areaId, goalId);
                }}
              />
            )}
          </div>
        </Modal>
      )}
    </section>
  );
}

function GoalDateList({
  goals,
  locale,
  today,
  onGoal,
}: {
  goals: Project[];
  locale: Locale;
  today: string;
  onGoal: (areaId: string, goalId: string) => void;
}) {
  return (
    <ul className="goal-date-list">
      {goals.map((goal) => {
        const state = goal.completed
          ? tx(locale, "done")
          : goal.endDate < today
            ? tx(locale, "overdue")
            : tx(locale, "pending");
        return (
          <li className={goal.completed ? "done" : ""} key={goal.id}>
            <button
              type="button"
              className="goal-date-link"
              onClick={() => onGoal(goal.areaId, goal.id)}
            >
              <span className="goal-date-icon" aria-hidden="true">
                <Target />
              </span>
              <span className="goal-date-copy">
                <strong>{goal.name}</strong>
                <small>{state}</small>
              </span>
              <ChevronRight />
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function quarterCalendarMonths(startsAt: string) {
  const [year, month] = startsAt.split("-").map(Number);
  return Array.from({ length: 3 }, (_, offset) => {
    const date = new Date(year, month - 1 + offset, 1, 12);
    const monthYear = date.getFullYear();
    const monthIndex = date.getMonth();
    return {
      id: `${monthYear}-${String(monthIndex + 1).padStart(2, "0")}`,
      date,
      year: monthYear,
      monthIndex,
      days: new Date(monthYear, monthIndex + 1, 0, 12).getDate(),
      leadingDays: (date.getDay() + 6) % 7,
    };
  });
}

function calendarWeekdays(locale: Locale) {
  const formatter = new Intl.DateTimeFormat(
    locale === "es" ? "es-AR" : "en-US",
    { weekday: "short" },
  );
  return Array.from({ length: 7 }, (_, index) =>
    formatter.format(new Date(2024, 0, index + 1, 12)).replace(".", ""),
  );
}

function formatCalendarMonth(value: Date, locale: Locale) {
  return new Intl.DateTimeFormat(locale === "es" ? "es-AR" : "en-US", {
    month: "long",
    year: "numeric",
  }).format(value);
}

function formatCalendarDate(value: string, locale: Locale) {
  return new Intl.DateTimeFormat(locale === "es" ? "es-AR" : "en-US", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(`${value}T12:00:00`));
}

function HabitsPage({
  locale,
  areas,
  projects,
  habits,
  logs,
  bestStreak,
  quarter,
  onHabit,
}: {
  locale: Locale;
  areas: Area[];
  projects: Project[];
  habits: Habit[];
  logs: HabitLog[];
  bestStreak: number;
  quarter: ReturnType<typeof quarterFor>;
  onHabit: (habit: Habit | "new") => void;
}) {
  const [filter, setFilter] = useState("all");
  const habitFilterRef = useRef<HTMLDivElement>(null);
  const today = useCurrentLocalDate();
  const [date, setDate] = useState(today);
  const selectedDate = new Date(`${date}T12:00:00`);
  const changeDay = (days: number) => {
    const next = new Date(selectedDate);
    next.setDate(next.getDate() + days);
    setDate(localDate(next));
  };
  const history = habitCompletionHistory(
    habits,
    logs,
    quarter.startsAt,
    quarter.endsAt,
    today,
  );
  const streak = habitStreak(habits, logs, today);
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
      <section className="habit-date-toolbar">
        <div className="habit-date-selector" aria-label={tx(locale, "date")}>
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
        </div>
        <StreakCounters
          locale={locale}
          currentDays={streak}
          bestDays={bestStreak}
        />
      </section>
      <div className="habit-filter-carousel">
        <button
          className="filter-scroll-button"
          aria-label={tx(locale, "previousHabitCategories")}
          onClick={() =>
            habitFilterRef.current?.scrollBy({ left: -320, behavior: "smooth" })
          }
        >
          <ChevronLeft />
        </button>
        <div className="filter-row habit-filters" ref={habitFilterRef}>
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
        <button
          className="filter-scroll-button"
          aria-label={tx(locale, "nextHabitCategories")}
          onClick={() =>
            habitFilterRef.current?.scrollBy({ left: 320, behavior: "smooth" })
          }
        >
          <ChevronRight />
        </button>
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

function StreakCounters({
  locale,
  currentDays,
  bestDays,
}: {
  locale: Locale;
  currentDays: number;
  bestDays: number;
}) {
  return (
    <div className="streak-counters">
      <StreakCounter
        locale={locale}
        days={currentDays}
        label="streak"
        className="current-streak-counter"
        icon={<Flame aria-hidden="true" />}
      />
      <StreakCounter
        locale={locale}
        days={bestDays}
        label="bestStreak"
        className="best-streak-counter"
        icon={<Trophy aria-hidden="true" />}
      />
    </div>
  );
}

function StreakCounter({
  locale,
  days,
  label,
  className,
  icon,
}: {
  locale: Locale;
  days: number;
  label: "streak" | "bestStreak";
  className: string;
  icon: React.ReactNode;
}) {
  return (
    <div
      className={`streak-counter ${className}`}
      aria-label={`${tx(locale, label)}: ${days}`}
    >
      {icon}
      <span>{tx(locale, label)}</span>
      <strong>{days}</strong>
    </div>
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
  const scrollRef = useRef<HTMLDivElement>(null);
  const width = Math.max(680, points.length * 38 + 64);
  const x = (index: number) => 48 + index * 38;
  const y = (percentage: number) => 24 + (100 - percentage) * 1.35;
  const firstFutureIndex = points.findIndex((point) => point.future);
  const todayIndex =
    firstFutureIndex > 0 ? firstFutureIndex - 1 : Math.max(0, points.length - 1);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      if (!scrollRef.current) return;
      scrollRef.current.scrollLeft = Math.max(
        0,
        x(todayIndex) - scrollRef.current.clientWidth / 2,
      );
    });
    return () => cancelAnimationFrame(frame);
  }, [todayIndex, points.length]);
  const polyline = points
    .filter((point) => !point.future)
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
      <div className="habit-history-viewport">
        <button
          className="history-scroll-button"
          aria-label={tx(locale, "previousHabitHistory")}
          onClick={() =>
            scrollRef.current?.scrollBy({ left: -480, behavior: "smooth" })
          }
        >
          <ChevronLeft />
        </button>
        <div className="habit-history-scroll" ref={scrollRef}>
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
          <line
            className="habit-history-today"
            x1={x(todayIndex)}
            y1="18"
            x2={x(todayIndex)}
            y2="174"
          />
          {points.map((point, index) => {
            if (point.future)
              return (
                <text
                  className="habit-history-date future"
                  key={point.date}
                  x={x(index)}
                  y="184"
                  transform={`rotate(-55 ${x(index)} 184)`}
                >
                  {formatDate(point.date, locale)}
                </text>
              );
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
        <button
          className="history-scroll-button"
          aria-label={tx(locale, "nextHabitHistory")}
          onClick={() =>
            scrollRef.current?.scrollBy({ left: 480, behavior: "smooth" })
          }
        >
          <ChevronRight />
        </button>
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

function LegacyFinanceOpeningNotice({
  locale,
  visible,
}: {
  locale: Locale;
  visible: boolean;
}) {
  if (!visible) return null;

  return (
    <aside className="legacy-finance-notice" aria-live="polite">
      <div>
        <strong>{tx(locale, "legacyFinanceTitle")}</strong>
        <p>{tx(locale, "legacyFinanceHelp")}</p>
      </div>
      <div className="toolbar-actions">
        <button
          type="button"
          className="ghost"
          onClick={() =>
            void updateProfile({
              financeOpeningBalanceOrigin: "legacy-preserved",
            })
          }
        >
          {tx(locale, "keepLegacyBalances")}
        </button>
        <button
          type="button"
          className="primary"
          onClick={() => {
            if (!window.confirm(tx(locale, "confirmFinanceReset"))) return;
            void updateProfile({
              ...newUserFinanceOpeningFields(new Date().toISOString()),
              financeOpeningBalanceOrigin: "user-reset",
            });
          }}
        >
          {tx(locale, "startFinanceAtZero")}
        </button>
      </div>
    </aside>
  );
}

function FinancePage({
  locale,
  profile,
  accountCreatedAt,
  items,
  holdings,
  investments,
  onManual,
  onEdit,
  onInvestment,
}: {
  locale: Locale;
  profile: Profile;
  accountCreatedAt?: string;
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
  const opening = financeOpeningState(profile);
  const accountSummary = financialSummary(
    items.filter(
      (item) => item.currency === currency && item.createdAt >= opening.startsAt,
    ),
    opening.balances,
  );
  const offerLegacyFinanceReset = shouldOfferLegacyFinanceReset(
    profile,
    items.length,
    accountCreatedAt,
  );
  const incomeDistribution = classificationDistribution(periodItems, "income");
  const expenseDistribution = classificationDistribution(periodItems, "expense");
  return (
    <>
      <div className="finance-first-screen">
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
      <div className="metric-grid compact-metrics finance-balance-metrics">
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
          label={tx(locale, "cash")}
          value={money(accountSummary.cashBalance)}
          tone="balance"
        />
        <Metric
          label={tx(locale, "digitalMoney")}
          value={money(accountSummary.digitalBalance)}
          tone="balance"
        />
      </div>
      <LegacyFinanceOpeningNotice
        locale={locale}
        visible={offerLegacyFinanceReset}
      />
      <div className="finance-chart-grid">
        <DistributionPie
          locale={locale}
          title={tx(locale, "incomeDistribution")}
          empty={tx(locale, "noIncomeRecorded")}
          items={incomeDistribution}
          money={money}
          transactions={periodItems}
          type="income"
        />
        <DistributionPie
          locale={locale}
          title={tx(locale, "expenseDistribution")}
          empty={tx(locale, "noExpensesRecorded")}
          items={expenseDistribution}
          money={money}
          transactions={periodItems}
          type="expense"
        />
      </div>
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
              <strong role="columnheader">{tx(locale, "money")}</strong>
              <strong role="columnheader">{tx(locale, "actions")}</strong>
            </div>
            {newestTransactionsFirst(periodItems)
              .map((item) => (
                <div className="transaction-row" role="row" key={item.id}>
                  <span className="transaction-date" data-label={tx(locale, "date")} role="cell">
                    <span>{formatDate(item.date, locale)}</span>
                    <small>{formatDisplayTime(item.createdAt)}</small>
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
                  <span data-label={tx(locale, "money")} role="cell">
                    {tx(
                      locale,
                      (item.moneyKind ?? "digital") === "cash"
                        ? "cash"
                        : "digitalMoney",
                    )}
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
  "#b07a58",
  "#6c7fa3",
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
  transactions,
  type,
}: {
  locale: Locale;
  title: string;
  empty: string;
  items: DistributionItem[];
  money: (value: number) => string;
  transactions: FinancialTransaction[];
  type: FinancialTransaction["type"];
}) {
  const [selectedCategory, setSelectedCategory] = useState<string>();
  const selected = items.find((item) => item.category === selectedCategory);
  const selectedColor = selected
    ? pieColors[items.indexOf(selected) % pieColors.length]
    : pieColors[0];
  const breakdown = selected
    ? descriptionBreakdown(
        transactions,
        type,
        selected.category as FinancialClassification,
        tx(locale, "noDescription"),
      )
    : [];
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
                  onClick={() => setSelectedCategory(item.category)}
                  onFocus={() => setSelectedCategory(item.category)}
                  aria-label={detail}
                >
                  <title>{detail}</title>
                </circle>
              );
            })}
            <text x="100" y="104" className="donut-caption">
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
                onClick={() => setSelectedCategory(item.category)}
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
            <div
              className="pie-detail"
              role="region"
              aria-label={tx(locale, "breakdownByDescription")}
            >
              <strong>
                {classificationLabel(
                  locale,
                  selected.category as FinancialClassification,
                )}
              </strong>{" "}
              · {money(selected.amountMinor)}{" "}
              · {number(selected.percentage, locale)}%
              <DescriptionBarChart
                title={`${tx(locale, "breakdownByDescription")}: ${classificationLabel(locale, selected.category as FinancialClassification)}`}
                items={breakdown}
                color={selectedColor}
                money={money}
                closeLabel={tx(locale, "closeBreakdown")}
                onClose={() => setSelectedCategory(undefined)}
              />
            </div>
          )}
        </div>
      )}
    </section>
  );
}

function DescriptionBarChart({
  title,
  items,
  color,
  money,
  closeLabel,
  onClose,
}: {
  title: string;
  items: { description: string; amountMinor: number }[];
  color: string;
  money: (value: number) => string;
  closeLabel: string;
  onClose: () => void;
}) {
  const max = Math.max(...items.map((item) => item.amountMinor), 1);
  return (
    <div className="description-chart" aria-label={title}>
      <div className="description-chart-header">
        <h3>{title}</h3>
        <button
          type="button"
          className="description-chart-close"
          onClick={onClose}
          aria-label={closeLabel}
          title={closeLabel}
        >
          <X aria-hidden="true" />
        </button>
      </div>
      <div className="bar-chart-scroll">
        <div
          className="bar-chart-canvas"
          style={{ minWidth: `${Math.max(520, items.length * 126 + 100)}px` }}
        >
          <div className="bar-chart-y-axis" aria-hidden="true">
            <span>{money(max)}</span>
            <span>{money(Math.round(max / 2))}</span>
            <span>{money(0)}</span>
          </div>
          <div className="bar-chart-plot">
            {items.map((item) => (
              <div className="description-bar-column" key={item.description}>
                <div className="description-bar-value">{money(item.amountMinor)}</div>
                <div className="description-bar-space">
                  <div
                    className="description-bar"
                    style={{ height: `${(item.amountMinor / max) * 100}%`, backgroundColor: color }}
                    role="img"
                    aria-label={`${item.description}: ${money(item.amountMinor)}`}
                  />
                </div>
                <span className="description-bar-label" title={item.description}>
                  {item.description}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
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
  const [cashSavings, setCashSavings] = useState("");
  const [digitalSavings, setDigitalSavings] = useState("");
  const [investment, setInvestment] = useState("");
  const summary = usdHoldingsSummary(holdings, investments);
  const listedInvestments = visibleUsdInvestments(investments);
  const usd = usdFormatter(locale);
  return (
    <section className="panel usd-holdings">
      <div className="panel-heading">
        <div>
          <h2>{tx(locale, "usdHoldings")}</h2>
          <p>{tx(locale, "usdManualNotice")}</p>
        </div>
      </div>
      <div className="usd-quick-editors">
        <div className="usd-savings-editor">
          <strong>{tx(locale, "usdSavings")}</strong>
          <div className="usd-savings-editor-grid">
            {([
              ["cashUsdSavings", cashSavings, setCashSavings, "cash"],
              [
                "digitalUsdSavings",
                digitalSavings,
                setDigitalSavings,
                "digital",
              ],
            ] as const).map(([label, value, setValue, kind]) => (
              <label key={kind}>
                {tx(locale, label)}
                <span className="usd-register-row">
                  <input
                    type="number"
                    inputMode="decimal"
                    step=".01"
                    value={value}
                    onChange={(event) => setValue(event.target.value)}
                  />
                  <button
                    type="button"
                    className="primary"
                    onClick={() => {
                      const adjustment = Number(value);
                      if (!Number.isFinite(adjustment) || adjustment === 0)
                        return;
                      const current = usdHoldingsSummary(holdings, investments);
                      const nextCash =
                        kind === "cash"
                          ? applyUsdAdjustment(current.cashSavings, adjustment)
                          : current.cashSavings;
                      const nextDigital =
                        kind === "digital"
                          ? applyUsdAdjustment(current.digitalSavings, adjustment)
                          : current.digitalSavings;
                      void db.usdHoldings
                        .put({
                          id: "usd-holdings",
                          savingsMinor: nextCash + nextDigital,
                          cashSavingsMinor: nextCash,
                          digitalSavingsMinor: nextDigital,
                          updatedAt: new Date().toISOString(),
                        })
                        .then(() => setValue(""));
                    }}
                  >
                    {tx(locale, "register")}
                  </button>
                </span>
              </label>
            ))}
          </div>
        </div>
        <label className="usd-investment-editor">
          {tx(locale, "usdInvestments")}
          <span className="usd-register-row">
            <input
              type="number"
              inputMode="decimal"
              step=".01"
              value={investment}
              onChange={(event) => setInvestment(event.target.value)}
            />
            <button
              type="button"
              className="primary"
              onClick={() => {
                const adjustment = Number(investment);
                if (!Number.isFinite(adjustment) || adjustment === 0) return;
                const now = new Date();
                void db.usdInvestments
                  .put({
                    id: createId(),
                    name: tx(locale, "registeredInvestment"),
                    balanceAdjustment: true,
                    investedMinor: Math.round(adjustment * 100),
                    currentMinor: Math.round(adjustment * 100),
                    updatedDate: localDate(now),
                    createdAt: now.toISOString(),
                  })
                  .then(() => setInvestment(""));
              }}
            >
              {tx(locale, "register")}
            </button>
          </span>
        </label>
      </div>
      <div className="holdings-metrics">
        <div className="metric usd-savings-metric">
          <span>{tx(locale, "usdSavings")}</span>
          <strong>{usd(summary.savings)}</strong>
          <div className="usd-savings-breakdown">
            <small>
              {tx(locale, "cashUsdSavings")}
              <b>{usd(summary.cashSavings)}</b>
            </small>
            <small>
              {tx(locale, "digitalUsdSavings")}
              <b>{usd(summary.digitalSavings)}</b>
            </small>
          </div>
        </div>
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
        {listedInvestments.length ? listedInvestments.map((investment) => (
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
    }));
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
      status: metric.status,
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
            <p className="eyebrow">{tx(locale, "metricsLabel")}</p>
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
              const status = metric.status;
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
                  <b className={`progress-status ${status}`}>
                    {statusLabel(status, locale)}
                  </b>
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
  const selectedRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (matchMedia("(max-width: 900px)").matches)
      selectedRef.current?.scrollIntoView({
        behavior: "auto",
        block: "nearest",
        inline: "center",
      });
  }, [year, month]);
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
              ref={month === value ? selectedRef : undefined}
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
  const [notificationStatus, setNotificationStatus] = useState<
    NotificationPermission | "unsupported" | "unconfigured"
  >(() =>
    typeof Notification === "undefined"
      ? "unsupported"
      : Notification.permission,
  );
  const [pushTestStatus, setPushTestStatus] = useState<"idle" | "sending" | "sent" | "failed">("idle");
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
          <AppearanceColorControls profile={profile} />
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
              checked={
                profile.notificationsEnabled && notificationStatus === "granted"
              }
              onChange={(event) => {
                if (!event.target.checked) {
                  void disableGoalPushNotifications().catch(() => undefined);
                  void updateProfile({ notificationsEnabled: false });
                  return;
                }
                void enableGoalPushNotifications(locale)
                  .then((permission) => {
                    setNotificationStatus(permission);
                    void updateProfile({ notificationsEnabled: permission === "granted" });
                  })
                  .catch(() => {
                    setNotificationStatus("unconfigured");
                    void updateProfile({ notificationsEnabled: false });
                  });
              }}
            />
            {tx(locale, "enableNotifications")}
          </label>
          {notificationStatus === "denied" && (
            <small role="status">{tx(locale, "notificationDenied")}</small>
          )}
          {notificationStatus === "unsupported" && (
            <small role="status">{tx(locale, "notificationUnsupported")}</small>
          )}
          {notificationStatus === "unconfigured" && (
            <small role="status">{tx(locale, "notificationUnconfigured")}</small>
          )}
          {profile.notificationsEnabled && notificationStatus === "granted" && (
            <button
              type="button"
              className="ghost fit"
              disabled={pushTestStatus === "sending"}
              onClick={() => {
                setPushTestStatus("sending");
                void sendTestGoalPush()
                  .then(() => setPushTestStatus("sent"))
                  .catch(() => setPushTestStatus("failed"));
              }}
            >
              {tx(locale, "testNotification")}
            </button>
          )}
          {pushTestStatus === "sent" && (
            <small role="status">{tx(locale, "testNotificationSent")}</small>
          )}
          {pushTestStatus === "failed" && (
            <small role="alert">{tx(locale, "testNotificationFailed")}</small>
          )}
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

function AppearanceColorControls({ profile }: { profile: Profile }) {
  const locale = profile.language;
  const background = profile.background ??
    (profile.theme === "light" ? "#f4f1e9" : "#11120f");

  return (
    <div className="appearance-color-controls">
      <HexColorControl
        id="accent"
        label={tx(locale, "accent")}
        hexLabel={tx(locale, "hexColor")}
        invalidMessage={tx(locale, "invalidHexColor")}
        value={profile.accent}
        placeholder="#c7a75a"
        onCommit={(accent) => void updateProfile({ accent })}
      />
      <HexColorControl
        id="background"
        label={tx(locale, "backgroundColor")}
        hexLabel={tx(locale, "hexColor")}
        invalidMessage={tx(locale, "invalidHexColor")}
        value={background}
        placeholder="#11120f"
        onCommit={(nextBackground) =>
          void updateProfile({ background: nextBackground })
        }
      />
    </div>
  );
}

function HexColorControl({
  id,
  label,
  hexLabel,
  invalidMessage,
  value,
  placeholder,
  onCommit,
}: {
  id: string;
  label: string;
  hexLabel: string;
  invalidMessage: string;
  value: string;
  placeholder: string;
  onCommit: (value: string) => void;
}) {
  const [hexValue, setHexValue] = useState(value);
  const [invalid, setInvalid] = useState(false);

  useEffect(() => {
    setHexValue(value);
    setInvalid(false);
  }, [value]);

  const commitHexColor = () => {
    const normalized = normalizeHexColor(hexValue);
    if (!normalized) {
      setInvalid(true);
      return;
    }
    setHexValue(normalized);
    setInvalid(false);
    if (normalized !== value) onCommit(normalized);
  };

  return (
    <div className="hex-color-control">
      <label htmlFor={`${id}-color-picker`}>
        {label}
        <input
          id={`${id}-color-picker`}
          type="color"
          value={value}
          onChange={(event) => onCommit(event.target.value)}
        />
      </label>
      <label htmlFor={`${id}-hex-input`}>
        {hexLabel}
        <input
          id={`${id}-hex-input`}
          type="text"
          value={hexValue}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          maxLength={7}
          placeholder={placeholder}
          aria-invalid={invalid}
          aria-describedby={invalid ? `${id}-hex-error` : undefined}
          onChange={(event) => {
            setHexValue(event.target.value);
            setInvalid(false);
          }}
          onBlur={commitHexColor}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.currentTarget.blur();
          }}
        />
      </label>
      {invalid && (
        <small id={`${id}-hex-error`} className="field-error" role="alert">
          {invalidMessage}
        </small>
      )}
    </div>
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
  const [endDate, setEndDate] = useState(
    existing?.endDate ?? localDate(new Date()),
  );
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
            progressOverride: existing?.completed
              ? 100
              : (existing?.progressOverride ?? 0),
            progressBeforeCompletion: existing?.progressBeforeCompletion,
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
  const [weeklyTarget, setWeeklyTarget] = useState(
    existing?.weeklyTarget?.toString() ?? "",
  );
  const weeklyTargetNumber = Number(weeklyTarget);
  const [daysOfWeek, setDaysOfWeek] = useState<number[]>(
    existing?.frequency === "weekly-count" ? (existing.daysOfWeek ?? []) : [],
  );
  const weekDays = Array.from({ length: 7 }, (_, index) => {
    const day = index + 1;
    const date = new Date(2026, 7, 3 + index);
    return {
      day: day === 7 ? 0 : day,
      label: new Intl.DateTimeFormat(locale, { weekday: "long" }).format(date),
    };
  });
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
              frequency === "weekly-count" ? weeklyTargetNumber : undefined,
            daysOfWeek:
              frequency === "weekdays"
                ? [1, 2, 3, 4, 5]
                : frequency === "weekly-count" && daysOfWeek.length
                  ? daysOfWeek
                  : undefined,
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
              required
              value={weeklyTarget}
              onChange={(event) => {
                const nextValue = event.target.value;
                const nextTarget = Number(nextValue);
                setWeeklyTarget(nextValue);
                if (nextValue && nextTarget >= 1 && nextTarget <= 7) {
                  setDaysOfWeek((current) => current.slice(0, nextTarget));
                }
              }}
            />
          </label>
        )}
        {frequency === "weekly-count" && (
          <fieldset className="weekly-days-field">
            <legend>{tx(locale, "weeklyDays")}</legend>
            <small>{tx(locale, "weeklyDaysHelp")}</small>
            <div className="weekly-days-buttons">
              {weekDays.map(({ day, label }) => {
                const selected = daysOfWeek.includes(day);
                const limitReached =
                  !selected &&
                  (!weeklyTarget ||
                    weeklyTargetNumber < 1 ||
                    weeklyTargetNumber > 7 ||
                    daysOfWeek.length >= weeklyTargetNumber);
                return (
                  <button
                    key={day}
                    type="button"
                    className={selected ? "active" : ""}
                    aria-pressed={selected}
                    disabled={limitReached}
                    onClick={() =>
                      setDaysOfWeek((current) =>
                        selected
                          ? current.filter((value) => value !== day)
                          : [...current, day],
                      )
                    }
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </fieldset>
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
                    await db.habits.update(existing.id, { archived: true });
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
  const [type, setType] = useState<"income" | "expense" | undefined>(
    existing?.type,
  );
  const [moneyKind, setMoneyKind] = useState<MoneyKind | undefined>(
    existing ? (existing.moneyKind ?? "digital") : undefined,
  );
  const [date, setDate] = useState(
    () => existing?.date ?? localDate(new Date()),
  );
  const [classification, setClassification] =
    useState<FinancialClassification | undefined>(existing?.classification);
  const [amount, setAmount] = useState(
    existing ? String(existing.amountMinor / 100) : "",
  );
  const [calculatorOpen, setCalculatorOpen] = useState(false);
  const descriptions =
    useLiveQuery(() => db.financialTransactions.toArray(), []) ?? [];
  const descriptionOptions = [
    ...new Set(
      descriptions
        .map((item) => item.description?.trim())
        .filter((value): value is string => Boolean(value)),
    ),
  ];
  const classifications: FinancialClassification[] =
    type === "income"
      ? ["fixed", "variable", "occasional"]
      : ["fixed", "variable", "smallExpense"];
  useEffect(() => {
    if (!type) return;
    const allowed: FinancialClassification[] =
      type === "income"
        ? ["fixed", "variable", "occasional"]
        : ["fixed", "variable", "smallExpense"];
    if (classification && !allowed.includes(classification))
      setClassification(undefined);
  }, [type, classification]);
  return (
    <Modal onClose={onClose}>
      <form
        onSubmit={async (event) => {
          event.preventDefault();
          if (!type || !moneyKind) return;
          const data = new FormData(event.currentTarget);
          await db.financialTransactions.put({
            id: existing?.id ?? createId(),
            type,
            moneyKind,
            amountMinor: Math.round(Number(data.get("amount")) * 100),
            currency,
            date,
            categoryName: existing?.categoryName,
            classification,
            description: String(data.get("description") || "") || undefined,
            paymentMethod: existing?.paymentMethod,
            createdAt: existing?.createdAt ?? new Date().toISOString(),
          });
          onClose();
        }}
      >
        <h2>{existing ? tx(locale, "editMovement") : tx(locale, "newMovement")}</h2>
        <fieldset className="segmented-field">
          <legend>{tx(locale, "type")}</legend>
          <div className="segmented-buttons">
            {(["income", "expense"] as const).map((value) => (
              <button
                key={value}
                type="button"
                className={type === value ? "active" : ""}
                aria-pressed={type === value}
                onClick={() => setType(value)}
              >
                {tx(locale, value === "income" ? "incomeOne" : "expense")}
              </button>
            ))}
          </div>
        </fieldset>
        {type && (
          <fieldset className="segmented-field">
            <legend>{tx(locale, "money")}</legend>
            <div className="segmented-buttons">
              {(["cash", "digital"] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  className={moneyKind === value ? "active" : ""}
                  aria-pressed={moneyKind === value}
                  onClick={() => setMoneyKind(value)}
                >
                  {tx(locale, value === "cash" ? "cash" : "digitalMoney")}
                </button>
              ))}
            </div>
          </fieldset>
        )}
        {type && moneyKind && (
          <>
            <label>
              {tx(locale, "date")}
              <DateInput value={date} onChange={setDate} />
            </label>
            <fieldset className="segmented-field">
              <legend>{tx(locale, "classification")}</legend>
              <div className="segmented-buttons classification-buttons">
                {classifications.map((value) => (
                  <button
                    key={value}
                    type="button"
                    className={classification === value ? "active" : ""}
                    aria-pressed={classification === value}
                    onClick={() => setClassification(value)}
                  >
                    {classificationLabel(locale, value)}
                  </button>
                ))}
              </div>
            </fieldset>
            <label>
              {tx(locale, "amount")}
              <div className="amount-calculator-control">
                <input
                  required
                  name="amount"
                  type="number"
                  inputMode="decimal"
                  min=".01"
                  step=".01"
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                />
                <button
                  type="button"
                  className="calculator-trigger"
                  aria-label={tx(locale, "openCalculator")}
                  title={tx(locale, "openCalculator")}
                  onClick={() => setCalculatorOpen(true)}
                >
                  <Calculator />
                </button>
              </div>
            </label>
            <label>
              {tx(locale, "descriptionField")}
              <input
                name="description"
                list="transaction-description-history"
                autoComplete="off"
                defaultValue={existing?.description}
              />
              <datalist id="transaction-description-history">
                {descriptionOptions.map((description) => (
                  <option value={description} key={description} />
                ))}
              </datalist>
            </label>
          </>
        )}
        <footer>
          <button type="button" className="ghost" onClick={onClose}>
            {tx(locale, "cancel")}
          </button>
          <button className="primary" disabled={!type || !moneyKind}>
            {tx(locale, "confirmMovement")}
          </button>
        </footer>
      </form>
      {calculatorOpen && (
        <CalculatorDialog
          locale={locale}
          initialValue={amount}
          onApply={(value) => {
            setAmount(value);
            setCalculatorOpen(false);
          }}
          onClose={() => setCalculatorOpen(false)}
        />
      )}
    </Modal>
  );
}

function CalculatorDialog({
  locale,
  initialValue,
  onApply,
  onClose,
}: {
  locale: Locale;
  initialValue: string;
  onApply: (value: string) => void;
  onClose: () => void;
}) {
  const [expression, setExpression] = useState(initialValue);
  const [error, setError] = useState(false);
  const useTouchCalculator = useTouchCalculatorInput();
  const calculate = () => {
    try {
      const result = calculateExpression(expression);
      if (result <= 0) throw new Error("non-positive");
      const value = String(Number(result.toFixed(10)));
      setExpression(value);
      setError(false);
      return value;
    } catch {
      setError(true);
      return undefined;
    }
  };
  const appendKey = (key: string) => {
    setError(false);
    if (key === "C") return setExpression("");
    if (key === "⌫") return setExpression((value) => value.slice(0, -1));
    if (key === "()") {
      return setExpression((value) => {
        const opens = [...value].filter((character) => character === "(").length;
        const closes = [...value].filter((character) => character === ")").length;
        const previous = value.trimEnd().at(-1);
        const shouldOpen = opens === closes || previous === "(" || /[+−×÷]/.test(previous ?? "");
        return `${value}${shouldOpen ? "(" : ")"}`;
      });
    }
    setExpression((value) => `${value}${key}`);
  };
  const keys = [
    "C", "()", "%", "÷",
    "7", "8", "9", "×",
    "4", "5", "6", "−",
    "1", "2", "3", "+",
    "0", ".", "⌫",
  ];

  return (
    <Modal onClose={onClose}>
      <section className="calculator-dialog">
        <div className="panel-heading">
          <h2>{tx(locale, "calculator")}</h2>
          <button type="button" className="ghost" onClick={onClose}>
            {tx(locale, "cancel")}
          </button>
        </div>
        <input
          autoFocus
          className="calculator-display"
          value={expression}
          aria-label={tx(locale, "calculator")}
          inputMode={useTouchCalculator ? "none" : "decimal"}
          readOnly={useTouchCalculator}
          onChange={(event) => {
            setExpression(event.target.value);
            setError(false);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              calculate();
            }
          }}
        />
        {error && <small className="field-error">{tx(locale, "invalidCalculation")}</small>}
        <div className="calculator-keys">
          {keys.map((key) => (
            <button
              type="button"
              key={key}
              onClick={() => appendKey(key)}
            >
              {key}
            </button>
          ))}
          <button
            type="button"
            className="primary calculator-apply"
            aria-label={tx(locale, "useResult")}
            title={tx(locale, "useResult")}
            onClick={() => {
              const value = calculate();
              if (value) onApply(value);
            }}
          >
            =
          </button>
        </div>
      </section>
    </Modal>
  );
}

function useTouchCalculatorInput() {
  const query = "(max-width: 900px) and (pointer: coarse)";
  const [matches, setMatches] = useState(() =>
    typeof window === "undefined" ? false : window.matchMedia(query).matches,
  );

  useEffect(() => {
    const media = window.matchMedia(query);
    const update = () => setMatches(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  return matches;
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
  metrics: {
    area: Area;
    actual: number;
    expected: number;
    status: AreaStatus;
    savedStatus?: AreaStatus;
  }[];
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
                <strong
                  className={`wheel-area-name ${
                    metric.status
                  }`}
                >
                  {localizedAreaName(metric.area.name, locale)}
                </strong>
                <span>
                  {tx(locale, "actual")}: {percent(metric.actual, locale)}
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
  metrics: {
    area: Area;
    actual: number;
    expected: number;
    status: AreaStatus;
    savedStatus?: AreaStatus;
  }[];
  locale: Locale;
  compact?: boolean;
}) {
  const size = Math.max(340, metrics.length * 50),
    center = size / 2,
    radius = size * 0.25,
    labelRadius = size * 0.4;
  const horizontalPadding = compact ? size * 0.08 : size * 0.2;
  const points = metrics.map((metric, index) => {
    const angle = -Math.PI / 2 + (index * Math.PI * 2) / metrics.length;
    return {
      ...metric,
      x: center + (Math.cos(angle) * radius * metric.actual) / 100,
      y: center + (Math.sin(angle) * radius * metric.actual) / 100,
      lx: center + Math.cos(angle) * labelRadius,
      ly: center + Math.sin(angle) * labelRadius,
    };
  });
  return (
    <div
      className={`life-visualization radar-scroll${compact ? " radar-compact" : ""}`}
    >
      <svg
        className="radar"
        viewBox={`${-horizontalPadding} 0 ${size + horizontalPadding * 2} ${size}`}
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
        {points.map((point) => {
          const label = localizedAreaName(point.area.name, locale);
          const lines = areaNameLines(label);
          return (
            <text
              className={`wheel-area-name ${point.status}`}
              key={point.area.id}
              x={point.lx}
              y={point.ly}
              aria-label={label}
            >
              {lines.map((line, index) => (
                <tspan
                  key={line}
                  x={point.lx}
                  dy={index === 0 ? (lines.length > 1 ? "-.55em" : 0) : "1.15em"}
                >
                  {line}
                </tspan>
              ))}
            </text>
          );
        })}
      </svg>
    </div>
  );
}
function areaNameLines(value: string) {
  const name = value.trim();
  if (name.length <= 16) return [name];
  const words = name.split(/\s+/);
  if (words.length === 1) {
    const middle = Math.ceil(name.length / 2);
    return [name.slice(0, middle), name.slice(middle)];
  }
  let best = 1;
  let smallestDifference = Number.POSITIVE_INFINITY;
  for (let index = 1; index < words.length; index += 1) {
    const first = words.slice(0, index).join(" ");
    const second = words.slice(index).join(" ");
    const difference = Math.abs(first.length - second.length);
    if (difference < smallestDifference) {
      best = index;
      smallestDifference = difference;
    }
  }
  return [words.slice(0, best).join(" "), words.slice(best).join(" ")];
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
  quarter: { id: string; startsAt: string; endsAt: string },
  cutoff: Date,
) {
  const goals = projects.filter(
    (project) =>
      project.areaId === area.id &&
      !project.archived &&
      quarterIdForDate(project.endDate) === quarter.id,
  );
  const completed = goals.filter(
    (goal) => goal.completed && objectiveProgress(goal, [], cutoff) === 100,
  ).length;
  const actual = carriedAreaProgress(area.id, projects, quarter, cutoff);
  const expected = expectedQuarterProgress(
    quarter.startsAt,
    quarter.endsAt,
    cutoff,
    goals.map((goal) => ({ ...goal, weight: 100 / goals.length })),
  );
  return {
    actual,
    expected,
    status: areaStatus(
      area.id,
      projects.filter(
        (project) =>
          !project.archived &&
          project.areaId === area.id &&
          project.endDate <= quarter.endsAt,
      ),
      [],
      expected,
      cutoff,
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
  const calendarRef = useRef<HTMLInputElement>(null);
  const [visible, setVisible] = useState(() => formatDisplayDate(value));
  useEffect(() => setVisible(formatDisplayDate(value)), [value]);
  const normalized = parseDisplayDate(visible);
  return (
    <span className="date-input-combo">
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
      <button
        type="button"
        className="icon-button calendar-button"
        aria-label={tx(document.documentElement.lang === "es" ? "es" : "en", "selectDateCalendar")}
        onClick={() => calendarRef.current?.showPicker()}
      >
        <CalendarDays />
      </button>
      <input
        ref={calendarRef}
        className="native-date-picker"
        type="date"
        tabIndex={-1}
        value={value}
        aria-hidden="true"
        onChange={(event) => onChange(event.target.value)}
      />
    </span>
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
        (!quarterId || quarterIdForDate(goal.endDate) === quarterId),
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
