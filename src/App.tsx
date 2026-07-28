import { useEffect, useMemo, useRef, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import {
  Archive,
  BarChart3,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  CirclePlus,
  Download,
  FileText,
  Flame,
  Inbox,
  Languages,
  Link2,
  ListTodo,
  Menu,
  Moon,
  Palette,
  RefreshCw,
  Settings,
  Share2,
  Sun,
  Target,
  Trash2,
  Unplug,
  Upload,
  Volume2,
  WalletCards,
} from "lucide-react";
import { createId, db } from "./db";
import type {
  Area,
  Budget,
  CalendarEvent,
  CalendarViewMode,
  FinancialClassification,
  FinancialTransaction,
  Habit,
  Profile,
  Project,
  Task,
  Theme,
} from "./domain";
import {
  areaProgress,
  areaStatus,
  budgetUsage,
  classifyPendingTasks,
  equalWeights,
  expectedQuarterProgress,
  financialSummary,
  isHabitScheduled,
  localDate,
  isValidFinancialClassification,
  objectiveProgress,
  progressStatus,
  quarterFor,
  quartersForYear,
  taskCompletionRate,
  validWeights,
} from "./domain";
import {
  connectGoogle,
  disconnectGoogle,
  googleConnected,
  syncGoogle,
} from "./googleCalendar";
import { t } from "./i18n";
import {
  eventsFromSpeech,
  extractFileText,
  parseScheduleText,
  type EventDraft,
} from "./localImport";
import { parseFinancialSpeech, type FinancialVoiceDraft } from "./financeVoice";

type Tab =
  | "today"
  | "tasks"
  | "calendar"
  | "goals"
  | "habits"
  | "finance"
  | "progress"
  | "settings";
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
  useEffect(() => {
    if (profile === undefined) void db.profiles.put(defaultProfile);
  }, [profile]);
  if (!profile)
    return <main className="loading">Preparando Productivity…</main>;
  if (!profile.onboardingDone || profile.setupVersion < SETUP_VERSION)
    return <QuarterSetup profile={profile} />;
  return <Workspace profile={profile} />;
}

interface DraftArea {
  id: string;
  name: string;
  desiredState: string;
  objectives: {
    id: string;
    name: string;
    endDate: string;
    measurableResult: string;
    criteria: string;
    reason: string;
  }[];
  habits: {
    id: string;
    name: string;
    objectiveId: string;
    frequency: Habit["frequency"];
    weekdays: number[];
    weeklyTarget: number;
  }[];
}

function blankArea(): DraftArea {
  return {
    id: createId(),
    name: "",
    desiredState: "",
    objectives: [
      {
        id: createId(),
        name: "",
        endDate: "",
        measurableResult: "",
        criteria: "",
        reason: "",
      },
    ],
    habits: [],
  };
}

function QuarterSetup({ profile }: { profile: Profile }) {
  const quarter = quarterFor();
  const [step, setStep] = useState(0);
  const [nickname, setNickname] = useState(profile.nickname);
  const [areas, setAreas] = useState<DraftArea[]>([blankArea()]);
  const [events, setEvents] = useState<
    Omit<CalendarEvent, "id" | "createdAt" | "updatedAt">[]
  >([]);
  const [tasks, setTasks] = useState<
    { title: string; areaId: string; projectId: string; dueDate: string }[]
  >([]);
  const [activeArea, setActiveArea] = useState(0);
  const area = areas[activeArea];
  const daysLeft = Math.max(
    0,
    Math.ceil(
      (new Date(`${quarter.endsAt}T23:59:59`).getTime() - Date.now()) /
        86400000,
    ),
  );

  const updateArea = (patch: Partial<DraftArea>) =>
    setAreas((current) =>
      current.map((item, index) =>
        index === activeArea ? { ...item, ...patch } : item,
      ),
    );
  const valid =
    step === 0
      ? Boolean(nickname.trim())
      : step === 1
        ? areas.every((item) => item.name.trim())
        : step === 2
          ? areas.every(
              (item) =>
                item.desiredState.trim() &&
                item.objectives.length &&
                item.objectives.every(
                  (goal) =>
                    goal.name.trim() &&
                    goal.endDate &&
                    goal.measurableResult.trim() &&
                    goal.criteria.trim(),
                ),
            )
          : true;

  const finish = async () => {
    const now = new Date().toISOString();
    await db.transaction(
      "rw",
      [
        db.profiles,
        db.quarters,
        db.areas,
        db.projects,
        db.habits,
        db.tasks,
        db.calendarEvents,
        db.habitLogs,
      ],
      async () => {
        await Promise.all([
          db.areas.clear(),
          db.projects.clear(),
          db.habits.clear(),
          db.tasks.clear(),
          db.calendarEvents.clear(),
          db.habitLogs.clear(),
        ]);
        await db.quarters.put({
          ...quarter,
          reviewCompleted: false,
          createdAt: now,
        });
        await db.areas.bulkPut(
          areas.map((item, index) => ({
            id: item.id,
            quarterId: quarter.id,
            name: item.name.trim(),
            desiredState: item.desiredState.trim(),
            color: colors[index % colors.length],
            archived: false,
            createdAt: now,
          })),
        );
        await db.projects.bulkPut(
          areas.flatMap((item) => {
            const weights = equalWeights(item.objectives.length);
            return item.objectives.map((goal, index) => ({
              id: goal.id,
              areaId: item.id,
              name: goal.name.trim(),
              reason: goal.reason.trim() || undefined,
              measurableResult: goal.measurableResult.trim(),
              completionCriteria: goal.criteria.trim(),
              endDate: goal.endDate,
              originalEndDate: goal.endDate,
              weight: weights[index],
              completed: false,
              archived: false,
              createdAt: now,
            }));
          }),
        );
        await db.habits.bulkPut(
          areas.flatMap((item) =>
            item.habits
              .filter((habit) => habit.name.trim())
              .map((habit) => ({
                id: habit.id,
                name: habit.name.trim(),
                areaId: item.id,
                projectId: habit.objectiveId || undefined,
                frequency: habit.frequency,
                daysOfWeek: habit.weekdays,
                weeklyTarget: habit.weeklyTarget,
                archived: false,
                createdAt: now,
              })),
          ),
        );
        await db.tasks.bulkPut(
          tasks
            .filter((task) => task.title.trim())
            .map((task) => ({
              id: createId(),
              ...task,
              projectId: task.projectId || undefined,
              areaId: task.areaId || undefined,
              dueDate: task.dueDate || undefined,
              completed: false,
              createdAt: now,
            })),
        );
        await db.calendarEvents.bulkPut(
          events.map((event) => ({
            ...event,
            id: createId(),
            createdAt: now,
            updatedAt: now,
          })),
        );
        await db.profiles.put({
          ...profile,
          nickname: nickname.trim(),
          onboardingDone: true,
          setupVersion: SETUP_VERSION,
        });
      },
    );
  };

  return (
    <main className="setup-shell">
      <header>
        <div className="brand-small">P</div>
        <div>
          <span className="card-kicker">CONFIGURACIÓN TRIMESTRAL</span>
          <strong>{step + 1} de 6</strong>
        </div>
      </header>
      <div className="progress-track">
        <span style={{ width: `${((step + 1) / 6) * 100}%` }} />
      </div>
      {step === 0 && (
        <SetupSection
          eyebrow="BIENVENIDO"
          title="¿Cómo querés que te llamemos?"
          copy={`Este plan irá hasta el ${formatDate(quarter.endsAt)}. Quedan ${daysLeft} días.`}
        >
          <label>
            Nombre o apodo
            <input
              autoFocus
              value={nickname}
              onChange={(event) => setNickname(event.target.value)}
              placeholder="Tu nombre"
            />
          </label>
        </SetupSection>
      )}
      {step === 1 && (
        <SetupSection
          eyebrow="ÁREAS DE TU VIDA"
          title="¿En qué áreas querés avanzar?"
          copy="Escribilas con tus propias palabras. Podrás añadir, editar o archivar áreas después."
        >
          <div className="setup-list">
            {areas.map((item, index) => (
              <div className="inline-field" key={item.id}>
                <input
                  value={item.name}
                  onChange={(event) =>
                    setAreas((current) =>
                      current.map((candidate, candidateIndex) =>
                        candidateIndex === index
                          ? { ...candidate, name: event.target.value }
                          : candidate,
                      ),
                    )
                  }
                  placeholder="Ej.: Salud, Finanzas, Relaciones…"
                />
                {areas.length > 1 && (
                  <button
                    className="ghost"
                    onClick={() =>
                      setAreas((current) =>
                        current.filter(
                          (_, candidateIndex) => candidateIndex !== index,
                        ),
                      )
                    }
                  >
                    Quitar
                  </button>
                )}
              </div>
            ))}
          </div>
          <button
            className="ghost fit"
            onClick={() => setAreas((current) => [...current, blankArea()])}
          >
            <CirclePlus /> Añadir área
          </button>
        </SetupSection>
      )}
      {step === 2 && (
        <SetupSection
          eyebrow="DIRECCIÓN"
          title={`Definí ${area.name || "esta área"}`}
          copy="Describí cómo querés estar al finalizar el trimestre y convertí esa dirección en objetivos medibles."
        >
          <AreaTabs
            areas={areas}
            active={activeArea}
            onChange={setActiveArea}
          />
          <label>
            ¿Cómo querés estar al finalizar el trimestre?
            <textarea
              value={area.desiredState}
              onChange={(event) =>
                updateArea({ desiredState: event.target.value })
              }
              placeholder="Una descripción concreta del estado que querés alcanzar"
            />
          </label>
          {area.objectives.map((goal, index) => (
            <article className="setup-card" key={goal.id}>
              <div className="panel-heading">
                <strong>Objetivo {index + 1}</strong>
                {area.objectives.length > 1 && (
                  <button
                    className="text-button"
                    onClick={() =>
                      updateArea({
                        objectives: area.objectives.filter(
                          (item) => item.id !== goal.id,
                        ),
                      })
                    }
                  >
                    Eliminar
                  </button>
                )}
              </div>
              <div className="form-grid">
                <label>
                  Nombre
                  <input
                    value={goal.name}
                    onChange={(event) =>
                      updateArea({
                        objectives: area.objectives.map((item) =>
                          item.id === goal.id
                            ? { ...item, name: event.target.value }
                            : item,
                        ),
                      })
                    }
                  />
                </label>
                <label>
                  Fecha límite
                  <input
                    type="date"
                    min={localDate(new Date())}
                    max={quarter.endsAt}
                    value={goal.endDate}
                    onChange={(event) =>
                      updateArea({
                        objectives: area.objectives.map((item) =>
                          item.id === goal.id
                            ? { ...item, endDate: event.target.value }
                            : item,
                        ),
                      })
                    }
                  />
                </label>
                <label>
                  Resultado medible
                  <input
                    value={goal.measurableResult}
                    onChange={(event) =>
                      updateArea({
                        objectives: area.objectives.map((item) =>
                          item.id === goal.id
                            ? { ...item, measurableResult: event.target.value }
                            : item,
                        ),
                      })
                    }
                    placeholder="Ej.: aprobar 3 exámenes"
                  />
                </label>
                <label>
                  Criterio de cumplimiento
                  <input
                    value={goal.criteria}
                    onChange={(event) =>
                      updateArea({
                        objectives: area.objectives.map((item) =>
                          item.id === goal.id
                            ? { ...item, criteria: event.target.value }
                            : item,
                        ),
                      })
                    }
                    placeholder="¿Cuándo se considera cumplido?"
                  />
                </label>
                <label className="full">
                  Motivo opcional
                  <input
                    value={goal.reason}
                    onChange={(event) =>
                      updateArea({
                        objectives: area.objectives.map((item) =>
                          item.id === goal.id
                            ? { ...item, reason: event.target.value }
                            : item,
                        ),
                      })
                    }
                  />
                </label>
              </div>
            </article>
          ))}
          <button
            className="ghost fit"
            onClick={() =>
              updateArea({
                objectives: [
                  ...area.objectives,
                  {
                    id: createId(),
                    name: "",
                    endDate: "",
                    measurableResult: "",
                    criteria: "",
                    reason: "",
                  },
                ],
              })
            }
          >
            <CirclePlus /> Añadir objetivo
          </button>
        </SetupSection>
      )}
      {step === 3 && (
        <SetupSection
          eyebrow="CONSTANCIA"
          title="¿Qué acciones vas a sostener?"
          copy="Productivity te enseña la estructura; vos elegís los hábitos. Podés dejar cualquier área sin hábitos."
        >
          <AreaTabs
            areas={areas}
            active={activeArea}
            onChange={setActiveArea}
          />
          {area.habits.map((habit) => (
            <article className="setup-card" key={habit.id}>
              <div className="form-grid">
                <label>
                  Hábito
                  <input
                    value={habit.name}
                    onChange={(event) =>
                      updateArea({
                        habits: area.habits.map((item) =>
                          item.id === habit.id
                            ? { ...item, name: event.target.value }
                            : item,
                        ),
                      })
                    }
                    placeholder="Acción observable y repetible"
                  />
                </label>
                <label>
                  Objetivo relacionado
                  <select
                    value={habit.objectiveId}
                    onChange={(event) =>
                      updateArea({
                        habits: area.habits.map((item) =>
                          item.id === habit.id
                            ? { ...item, objectiveId: event.target.value }
                            : item,
                        ),
                      })
                    }
                  >
                    <option value="">Ninguno</option>
                    {area.objectives.map((goal) => (
                      <option key={goal.id} value={goal.id}>
                        {goal.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Frecuencia
                  <select
                    value={habit.frequency}
                    onChange={(event) =>
                      updateArea({
                        habits: area.habits.map((item) =>
                          item.id === habit.id
                            ? {
                                ...item,
                                frequency: event.target
                                  .value as Habit["frequency"],
                              }
                            : item,
                        ),
                      })
                    }
                  >
                    <option value="daily">Todos los días</option>
                    <option value="weekdays">Días determinados</option>
                    <option value="weekly-count">Cantidad semanal</option>
                  </select>
                </label>
                {habit.frequency === "weekly-count" && (
                  <label>
                    Veces por semana
                    <input
                      type="number"
                      min="1"
                      max="7"
                      value={habit.weeklyTarget}
                      onChange={(event) =>
                        updateArea({
                          habits: area.habits.map((item) =>
                            item.id === habit.id
                              ? {
                                  ...item,
                                  weeklyTarget: Number(event.target.value),
                                }
                              : item,
                          ),
                        })
                      }
                    />
                  </label>
                )}
              </div>
              <button
                className="text-button"
                onClick={() =>
                  updateArea({
                    habits: area.habits.filter((item) => item.id !== habit.id),
                  })
                }
              >
                Eliminar hábito
              </button>
            </article>
          ))}
          <div className="setup-summary">
            <strong>Un buen hábito es concreto</strong>
            <span>
              “Estudiar 30 minutos” funciona mejor que “ser más disciplinado”.
            </span>
          </div>
          <button
            className="ghost fit"
            onClick={() =>
              updateArea({
                habits: [
                  ...area.habits,
                  {
                    id: createId(),
                    name: "",
                    objectiveId: "",
                    frequency: "daily",
                    weekdays: [1, 2, 3, 4, 5],
                    weeklyTarget: 3,
                  },
                ],
              })
            }
          >
            <CirclePlus /> Añadir hábito
          </button>
        </SetupSection>
      )}
      {step === 4 && (
        <SetupSection
          eyebrow="TU SEMANA"
          title="Ingresá tu organización semanal"
          copy="Creá eventos manualmente, importá un documento o dictá un evento. Siempre podrás revisar todo antes de guardar."
        >
          <SetupImportControls
            quarter={quarter}
            onEvents={(newEvents) =>
              setEvents((current) => [...current, ...newEvents])
            }
            onBlank={() =>
              setEvents((current) => [...current, newDraftEvent()])
            }
          />
          {events.map((event, index) => (
            <EventFields
              key={index}
              event={event}
              onChange={(patch) =>
                setEvents((current) =>
                  current.map((item, itemIndex) =>
                    itemIndex === index ? { ...item, ...patch } : item,
                  ),
                )
              }
              onRemove={() =>
                setEvents((current) =>
                  current.filter((_, itemIndex) => itemIndex !== index),
                )
              }
            />
          ))}
          {!events.length && (
            <Empty title="Podés continuar y organizar tu semana más adelante." />
          )}
        </SetupSection>
      )}
      {step === 5 && (
        <SetupSection
          eyebrow="PRÓXIMAS ACCIONES"
          title="¿Qué tareas tenés por delante?"
          copy="Este paso es opcional. Las tareas no aparecerán ni se enviarán al calendario."
        >
          {tasks.map((task, index) => (
            <article className="setup-card" key={index}>
              <div className="form-grid">
                <label>
                  Título
                  <input
                    value={task.title}
                    onChange={(event) =>
                      setTasks((current) =>
                        current.map((item, itemIndex) =>
                          itemIndex === index
                            ? { ...item, title: event.target.value }
                            : item,
                        ),
                      )
                    }
                  />
                </label>
                <label>
                  Área
                  <select
                    value={task.areaId}
                    onChange={(event) =>
                      setTasks((current) =>
                        current.map((item, itemIndex) =>
                          itemIndex === index
                            ? {
                                ...item,
                                areaId: event.target.value,
                                projectId: "",
                              }
                            : item,
                        ),
                      )
                    }
                  >
                    <option value="">Sin área</option>
                    {areas.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Fecha límite opcional
                  <input
                    type="date"
                    value={task.dueDate}
                    onChange={(event) =>
                      setTasks((current) =>
                        current.map((item, itemIndex) =>
                          itemIndex === index
                            ? { ...item, dueDate: event.target.value }
                            : item,
                        ),
                      )
                    }
                  />
                </label>
              </div>
              <button
                className="text-button"
                onClick={() =>
                  setTasks((current) =>
                    current.filter((_, itemIndex) => itemIndex !== index),
                  )
                }
              >
                Eliminar
              </button>
            </article>
          ))}
          <button
            className="ghost fit"
            onClick={() =>
              setTasks((current) => [
                ...current,
                { title: "", areaId: "", projectId: "", dueDate: "" },
              ])
            }
          >
            <CirclePlus /> Añadir tarea
          </button>
        </SetupSection>
      )}
      <footer>
        <button
          className="ghost"
          disabled={step === 0}
          onClick={() => setStep((current) => current - 1)}
        >
          Atrás
        </button>
        <button
          className="primary"
          disabled={!valid}
          onClick={() =>
            step < 5 ? setStep((current) => current + 1) : void finish()
          }
        >
          {step < 5 ? (
            <>
              Continuar <ChevronRight />
            </>
          ) : (
            "Entrar a Productivity"
          )}
        </button>
      </footer>
    </main>
  );
}

function SetupImportControls({
  quarter,
  onEvents,
  onBlank,
}: {
  quarter: { endsAt: string };
  onEvents: (events: EventDraft[]) => void;
  onBlank: () => void;
}) {
  const [message, setMessage] = useState("");
  const importFile = async (file?: File) => {
    if (!file) return;
    setMessage("Interpretando archivo…");
    try {
      const text = await extractFileText(file);
      const events = parseScheduleText(text, {
        startsOn: localDate(new Date()),
        endsOn: quarter.endsAt,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      });
      if (events.length) {
        onEvents(events);
        setMessage(`${events.length} eventos detectados. Revisalos abajo.`);
      } else
        setMessage(
          "No encontramos horarios completos. Creá un evento y completá los campos faltantes.",
        );
    } catch (reason) {
      setMessage(
        reason instanceof Error
          ? reason.message
          : "No pudimos interpretar el archivo.",
      );
    }
  };
  const dictate = () => {
    const SpeechRecognition =
      (window as SpeechWindow).SpeechRecognition ??
      (window as SpeechWindow).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setMessage(
        "El navegador no ofrece reconocimiento de voz. Probá Chrome o Edge.",
      );
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = "es-AR";
    recognition.interimResults = false;
    recognition.continuous = false;
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      const drafts = eventsFromSpeech(transcript);
      if (drafts.length) {
        onEvents(drafts);
        setMessage(
          `Interpretamos ${drafts.length} evento(s): “${transcript}”. Revisalos abajo.`,
        );
      } else
        setMessage(
          `Escuchamos “${transcript}”, pero falta una hora reconocible.`,
        );
    };
    recognition.onerror = () => setMessage("No pudimos reconocer el audio.");
    recognition.start();
    setMessage("Escuchando…");
  };
  return (
    <>
      <div className="setup-actions">
        <button className="primary" onClick={onBlank}>
          <CalendarDays /> Crear evento
        </button>
        <label className="ghost file-button">
          <Upload /> Importar documento
          <input
            type="file"
            accept=".pdf,image/*,.txt,.csv"
            onChange={(event) => void importFile(event.target.files?.[0])}
          />
        </label>
        <button className="ghost" onClick={dictate}>
          <Volume2 /> Dictar evento
        </button>
      </div>
      {message && <p role="status">{message}</p>}
    </>
  );
}

function Workspace({ profile }: { profile: Profile }) {
  const [tab, setTab] = useState<Tab>("today");
  const [taskDialog, setTaskDialog] = useState(false);
  const [editingTask, setEditingTask] = useState<Task>();
  const [moreOpen, setMoreOpen] = useState(false);
  const [financeVoice, setFinanceVoice] = useState(false);
  const [eventDialog, setEventDialog] = useState<CalendarEvent | "new">();
  const [importDialog, setImportDialog] = useState(false);
  const [voiceDialog, setVoiceDialog] = useState(false);
  const [areaDialog, setAreaDialog] = useState<Area | "new">();
  const [projectDialog, setProjectDialog] = useState<{
    areaId: string;
    project?: Project;
  }>();
  const [habitDialog, setHabitDialog] = useState<Habit | "new">();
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
  const tasks = useLiveQuery(() => db.tasks.toArray(), []) ?? [];
  const habits =
    useLiveQuery(
      () => db.habits.filter((habit) => !habit.archived).toArray(),
      [],
    ) ?? [];
  const archivedAreas =
    useLiveQuery(
      () => db.areas.filter((area) => area.archived).toArray(),
      [],
    ) ?? [];
  const archivedProjects =
    useLiveQuery(
      () => db.projects.filter((project) => project.archived).toArray(),
      [],
    ) ?? [];
  const archivedHabits =
    useLiveQuery(
      () => db.habits.filter((habit) => habit.archived).toArray(),
      [],
    ) ?? [];
  const logs = useLiveQuery(() => db.habitLogs.toArray(), []) ?? [];
  const events = useLiveQuery(() => db.calendarEvents.toArray(), []) ?? [];
  const financialTransactions =
    useLiveQuery(() => db.financialTransactions.toArray(), []) ?? [];
  const budgets = useLiveQuery(() => db.budgets.toArray(), []) ?? [];
  const quarter =
    useLiveQuery(() => db.quarters.toCollection().first(), []) ?? quarterFor();
  const [syncMessage, setSyncMessage] = useState("");

  useEffect(() => {
    const resolved =
      profile.theme === "system"
        ? matchMedia("(prefers-color-scheme: light)").matches
          ? "light"
          : "dark"
        : profile.theme;
    document.documentElement.dataset.theme = resolved;
    document.documentElement.style.setProperty("--accent", profile.accent);
  }, [profile.theme, profile.accent]);
  useEffect(() => {
    if (!profile.googleEmail || !googleConnected()) return;
    const sync = () =>
      void syncGoogle()
        .then((result) =>
          setSyncMessage(
            profile.language === "es"
              ? `Actualizado: ${result.total} cambios.`
              : `Up to date: ${result.total} changes.`,
          ),
        )
        .catch(() => undefined);
    sync();
    const interval = window.setInterval(sync, 5 * 60 * 1000);
    const onVisible = () => {
      if (document.visibilityState === "visible") sync();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", sync);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", sync);
    };
  }, [profile.googleEmail, profile.language]);
  useEffect(() => {
    if (tab !== "calendar" || !profile.googleEmail || !googleConnected())
      return;
    void syncGoogle()
      .then((result) =>
        setSyncMessage(
          profile.language === "es"
            ? `Actualizado: ${result.total} cambios.`
            : `Up to date: ${result.total} changes.`,
        ),
      )
      .catch(() => undefined);
  }, [tab, profile.googleEmail, profile.language]);

  const common = { areas, projects, tasks, habits, logs, quarter };
  const label = (item: Tab) =>
    t(profile.language, item === "tasks" ? "taskList" : item);
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand-row">
          <div className="brand-small">P</div>
          <strong>Productivity</strong>
        </div>
        <nav>
          <Nav
            tab="today"
            current={tab}
            set={setTab}
            icon={<ListTodo />}
            label={label("today")}
          />
          <Nav
            tab="tasks"
            current={tab}
            set={setTab}
            icon={<Check />}
            label={label("tasks")}
          />
          <Nav
            tab="calendar"
            current={tab}
            set={setTab}
            icon={<CalendarDays />}
            label={label("calendar")}
          />
          <Nav
            tab="goals"
            current={tab}
            set={setTab}
            icon={<Target />}
            label={label("goals")}
          />
          <Nav
            tab="habits"
            current={tab}
            set={setTab}
            icon={<Flame />}
            label={label("habits")}
          />
          <Nav
            tab="finance"
            current={tab}
            set={setTab}
            icon={<WalletCards />}
            label={label("finance")}
          />
          <Nav
            tab="progress"
            current={tab}
            set={setTab}
            icon={<BarChart3 />}
            label={label("progress")}
          />
        </nav>
        <Nav
          tab="settings"
          current={tab}
          set={setTab}
          icon={<Settings />}
          label={label("settings")}
        />
      </aside>
      <main className="workspace">
        {tab === "today" && (
          <Today
            profile={profile}
            {...common}
            events={events}
            onTask={() => setTaskDialog(true)}
            onEvent={() => setEventDialog("new")}
            onImport={() => setImportDialog(true)}
            onVoice={() => setVoiceDialog(true)}
          />
        )}
        {tab === "tasks" && (
          <TasksPage
            language={profile.language}
            tasks={tasks}
            areas={areas}
            projects={projects}
            onNew={() => setTaskDialog(true)}
            onEdit={setEditingTask}
          />
        )}
        {tab === "calendar" && (
          <CalendarPage
            events={events}
            onEvent={() => setEventDialog("new")}
            onEdit={setEventDialog}
            onSync={async () => {
              try {
                const result = await syncGoogle();
                setSyncMessage(
                  profile.language === "es"
                    ? `Actualizado: ${result.total} cambios.`
                    : `Up to date: ${result.total} changes.`,
                );
              } catch (reason) {
                setSyncMessage(
                  reason instanceof Error ? reason.message : "Sync failed.",
                );
              }
            }}
            syncMessage={syncMessage}
          />
        )}
        {tab === "goals" && (
          <GoalsPage
            language={profile.language}
            {...common}
            onArea={setAreaDialog}
            onProject={(areaId, project) =>
              setProjectDialog({ areaId, project })
            }
          />
        )}
        {tab === "habits" && (
          <HabitsPage {...common} onHabit={setHabitDialog} />
        )}
        {tab === "finance" && (
          <FinancePage
            items={financialTransactions}
            budgets={budgets}
            currency={profile.currency ?? "ARS"}
            onVoice={() => setFinanceVoice(true)}
          />
        )}
        {tab === "progress" && <ProgressHub profile={profile} {...common} />}
        {tab === "settings" && (
          <>
            <SettingsPage
              profile={profile}
              currentTab={tab}
              onGoogleMessage={setSyncMessage}
            />
            <ArchivedPanel
              areas={archivedAreas}
              projects={archivedProjects}
              habits={archivedHabits}
            />
          </>
        )}
      </main>
      <nav className="bottom-nav">
        {(["today", "tasks", "calendar", "goals"] as Tab[]).map((item) => (
          <button
            key={item}
            aria-label={label(item)}
            className={tab === item ? "active" : ""}
            onClick={() => {
              setTab(item);
              setMoreOpen(false);
            }}
          >
            {item === "today" ? (
              <ListTodo />
            ) : item === "tasks" ? (
              <Check />
            ) : item === "calendar" ? (
              <CalendarDays />
            ) : (
              <Target />
            )}
          </button>
        ))}
        <button
          aria-label={t(profile.language, "more")}
          onClick={() => setMoreOpen((current) => !current)}
        >
          <Menu />
        </button>
      </nav>
      {moreOpen && (
        <nav className="more-menu">
          {(["habits", "finance", "progress", "settings"] as Tab[]).map(
            (item) => (
              <button
                key={item}
                onClick={() => {
                  setTab(item);
                  setMoreOpen(false);
                }}
              >
                {label(item)}
              </button>
            ),
          )}
        </nav>
      )}
      {(taskDialog || editingTask) && (
        <TaskDialog
          areas={areas}
          projects={projects}
          existing={editingTask}
          onClose={() => {
            setTaskDialog(false);
            setEditingTask(undefined);
          }}
        />
      )}
      {eventDialog && (
        <EventDialog
          existing={eventDialog === "new" ? undefined : eventDialog}
          onClose={() => setEventDialog(undefined)}
        />
      )}
      {importDialog && (
        <ImportDialog
          quarter={quarter}
          onClose={() => setImportDialog(false)}
        />
      )}
      {voiceDialog && <VoiceDialog onClose={() => setVoiceDialog(false)} />}
      {areaDialog && (
        <AreaDialog
          existing={areaDialog === "new" ? undefined : areaDialog}
          quarterId={quarter.id}
          areas={areas}
          onClose={() => setAreaDialog(undefined)}
        />
      )}
      {projectDialog && (
        <ProjectDialog
          areaId={projectDialog.areaId}
          existing={projectDialog.project}
          quarterEnd={quarter.endsAt}
          onClose={() => setProjectDialog(undefined)}
        />
      )}
      {habitDialog && (
        <HabitDialog
          areas={areas}
          projects={projects}
          existing={habitDialog === "new" ? undefined : habitDialog}
          onClose={() => setHabitDialog(undefined)}
        />
      )}
      {financeVoice && (
        <FinanceVoiceDialog
          currency={profile.currency ?? "ARS"}
          onClose={() => setFinanceVoice(false)}
        />
      )}
    </div>
  );
}

function Today({
  profile,
  tasks,
  habits,
  logs,
  events,
  areas,
  projects,
  onTask,
  onEvent,
  onImport,
  onVoice,
}: {
  profile: Profile;
  tasks: Task[];
  habits: Habit[];
  logs: { habitId: string; date: string; completed: boolean }[];
  events: CalendarEvent[];
  areas: Area[];
  projects: Project[];
  quarter: { startsAt: string; endsAt: string };
  onTask: () => void;
  onEvent: () => void;
  onImport: () => void;
  onVoice: () => void;
}) {
  const today = localDate(new Date());
  const todayTasks = tasks
    .filter((task) => !task.completed && task.scheduledDate === today)
    .sort(dateSort);
  const todayEvents = events
    .filter((event) => event.startsAt.slice(0, 10) === today)
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const scheduled = habits.filter((habit) =>
    isHabitScheduled(habit, new Date()),
  );
  return (
    <>
      <header className="page-header">
        <div>
          <p className="eyebrow">
            {new Intl.DateTimeFormat("es", {
              weekday: "long",
              day: "numeric",
              month: "long",
            }).format(new Date())}
          </p>
          <h1>Buen día, {profile.nickname}.</h1>
        </div>
        <button className="icon-button" onClick={onTask}>
          <CirclePlus />
        </button>
      </header>
      <section className="next-card today-window-card">
        <span className="card-kicker">PRÓXIMAS 3 HORAS</span>
        <TodayCalendarWindow events={todayEvents} />
      </section>
      <div className="quick-actions">
        <button onClick={onTask}>
          <CirclePlus />
          Tarea
        </button>
        <button onClick={onEvent}>
          <CalendarDays />
          Evento
        </button>
        <button onClick={onImport}>
          <Upload />
          Importar
        </button>
        <button onClick={onVoice}>
          <Volume2 />
          Dictar
        </button>
        <button>
          <Flame />
          Concentración
        </button>
      </div>
      <div className="dashboard-grid">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <span className="card-kicker">EJECUCIÓN</span>
              <h3>Tareas del día</h3>
            </div>
            <button className="text-button" onClick={onTask}>
              Agregar
            </button>
          </div>
          {todayTasks.length ? (
            todayTasks.map((task) => <TaskRow key={task.id} task={task} />)
          ) : (
            <Empty title="No hay tareas pendientes para hoy." />
          )}
        </section>
        <section className="panel">
          <div className="panel-heading">
            <div>
              <span className="card-kicker">CONSTANCIA</span>
              <h3>Hábitos</h3>
            </div>
            <span>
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
              /{scheduled.length}
            </span>
          </div>
          {scheduled.map((habit) => (
            <HabitButton
              key={habit.id}
              habit={habit}
              area={areas.find((area) => area.id === habit.areaId)}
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
        </section>
      </div>
    </>
  );
}

function TasksPage({
  language,
  tasks,
  areas,
  projects,
  onNew,
  onEdit,
}: {
  language: Profile["language"];
  tasks: Task[];
  areas: Area[];
  projects: Project[];
  onNew: () => void;
  onEdit: (task: Task) => void;
}) {
  const groups = classifyPendingTasks(tasks, localDate(new Date()));
  const render = (items: Task[]) =>
    items.length ? (
      items.map((task) => (
        <div className="task-manage-row" key={task.id}>
          <TaskRow task={task} />
          <div>
            <small>
              {task.source === "google"
                ? `Google · ${task.remoteListName ?? "Tasks"}`
                : areas.find((area) => area.id === task.areaId)?.name}
              {task.projectId
                ? ` · ${projects.find((project) => project.id === task.projectId)?.name ?? ""}`
                : ""}
            </small>
            {task.source === "google" ? (
              <a
                className="text-button"
                href={task.remoteUrl ?? "https://tasks.google.com/"}
                target="_blank"
                rel="noreferrer"
              >
                {language === "es"
                  ? "Abrir en Google Tasks"
                  : "Open in Google Tasks"}
              </a>
            ) : (
              <button className="text-button" onClick={() => onEdit(task)}>
                {language === "es" ? "Editar" : "Edit"}
              </button>
            )}
          </div>
        </div>
      ))
    ) : (
      <Empty
        title={
          language === "es"
            ? "No hay tareas en esta sección."
            : "There are no tasks in this section."
        }
      />
    );
  const future = [
    ...new Set(groups.upcoming.map((task) => task.scheduledDate!)),
  ];
  return (
    <>
      <header className="page-header">
        <div>
          <p className="eyebrow">
            {language === "es" ? "EJECUCIÓN" : "EXECUTION"}
          </p>
          <h1>{t(language, "taskList")}</h1>
          <p>
            {language === "es"
              ? "Tareas locales editables y tareas de Google de solo lectura."
              : "Editable local tasks and read-only Google tasks."}
          </p>
        </div>
        <button className="primary" onClick={onNew}>
          <CirclePlus /> {language === "es" ? "Nueva tarea" : "New task"}
        </button>
      </header>
      <section className="task-section overdue-section">
        <h2>{language === "es" ? "Atrasadas" : "Overdue"}</h2>
        {render(groups.overdue)}
      </section>
      <section className="task-section">
        <h2>{t(language, "today")}</h2>
        {render(groups.today)}
      </section>
      <section className="task-section">
        <h2>{language === "es" ? "Próximas" : "Upcoming"}</h2>
        {future.length ? (
          future.map((date) => (
            <div key={date}>
              <h3>{formatDateLocale(date, language)}</h3>
              {render(
                groups.upcoming.filter((task) => task.scheduledDate === date),
              )}
            </div>
          ))
        ) : (
          <Empty
            title={
              language === "es"
                ? "No hay tareas próximas."
                : "There are no upcoming tasks."
            }
          />
        )}
      </section>
      <section className="task-section">
        <h2>{language === "es" ? "Sin fecha de ejecución" : "Unscheduled"}</h2>
        {render(groups.unscheduled)}
      </section>
    </>
  );
}

function TodayCalendarWindow({ events }: { events: CalendarEvent[] }) {
  const start = new Date();
  const end = new Date(start.getTime() + 3 * 3600000);
  const visible = events.filter(
    (event) =>
      new Date(event.endsAt) > start &&
      new Date(event.startsAt) < end &&
      !event.allDay,
  );
  return (
    <div className="today-time-window">
      <div className="today-time-axis">
        {Array.from({ length: 4 }, (_, index) => {
          const date = new Date(start.getTime() + index * 3600000);
          return (
            <span key={index} style={{ top: `${(index / 3) * 100}%` }}>
              {time(date.toISOString())}
            </span>
          );
        })}
      </div>
      <div className="today-time-track">
        {Array.from({ length: 4 }, (_, index) => (
          <i key={index} style={{ top: `${(index / 3) * 100}%` }} />
        ))}
        {visible.map((event) => {
          const eventStart = Math.max(
            start.getTime(),
            new Date(event.startsAt).getTime(),
          );
          const eventEnd = Math.min(
            end.getTime(),
            new Date(event.endsAt).getTime(),
          );
          const top =
            ((eventStart - start.getTime()) /
              (end.getTime() - start.getTime())) *
            100;
          const height = Math.max(
            18,
            ((eventEnd - eventStart) / (end.getTime() - start.getTime())) * 100,
          );
          return (
            <article
              key={event.id}
              style={{
                top: `${top}%`,
                height: `${height}%`,
                borderColor: event.color,
              }}
            >
              <strong>{event.title}</strong>
              <small>
                {time(event.startsAt)}–{time(event.endsAt)}
              </small>
            </article>
          );
        })}
        {!visible.length && (
          <p>No hay eventos durante las próximas tres horas.</p>
        )}
      </div>
    </div>
  );
}

function CalendarPage({
  events,
  onEvent,
  onEdit,
  onSync,
  syncMessage,
}: {
  events: CalendarEvent[];
  onEvent: () => void;
  onEdit: (event: CalendarEvent) => void;
  onSync: () => Promise<void>;
  syncMessage: string;
}) {
  const [mode, setMode] = useState<CalendarViewMode>("week");
  const [anchor, setAnchor] = useState(new Date());
  const move = (direction: number) =>
    setAnchor((current) => {
      const date = new Date(current);
      if (mode === "year") date.setFullYear(date.getFullYear() + direction);
      else if (mode === "month") date.setMonth(date.getMonth() + direction);
      else
        date.setDate(
          date.getDate() +
            direction *
              (mode === "day"
                ? 1
                : mode === "four-days"
                  ? 4
                  : mode === "week"
                    ? 7
                    : 30),
        );
      return date;
    });
  return (
    <>
      <header className="calendar-toolbar">
        <div>
          <p className="eyebrow">TIEMPO</p>
          <h1>Calendario</h1>
          {syncMessage && <small>{syncMessage}</small>}
        </div>
        <div className="toolbar-actions">
          <button className="ghost" onClick={() => setAnchor(new Date())}>
            Hoy
          </button>
          <button className="icon-button" onClick={() => move(-1)}>
            <ChevronLeft />
          </button>
          <button className="icon-button" onClick={() => move(1)}>
            <ChevronRight />
          </button>
          <strong>{calendarTitle(anchor, mode)}</strong>
          <select
            value={mode}
            onChange={(event) =>
              setMode(event.target.value as CalendarViewMode)
            }
          >
            <option value="day">Día</option>
            <option value="four-days">4 días</option>
            <option value="week">Semana</option>
            <option value="month">Mes</option>
            <option value="year">Año</option>
            <option value="agenda">Agenda</option>
          </select>
          <button className="ghost" onClick={() => void onSync()}>
            <RefreshCw /> Sincronizar
          </button>
          <button className="primary" onClick={onEvent}>
            <CirclePlus /> Nuevo evento
          </button>
        </div>
      </header>
      <CalendarBody
        mode={mode}
        anchor={anchor}
        events={events}
        onEdit={onEdit}
      />
    </>
  );
}

function CalendarBody({
  mode,
  anchor,
  events,
  onEdit,
}: {
  mode: CalendarViewMode;
  anchor: Date;
  events: CalendarEvent[];
  onEdit: (event: CalendarEvent) => void;
}) {
  if (mode === "agenda")
    return (
      <div className="agenda-list">
        {events
          .filter((event) => new Date(event.endsAt) >= new Date())
          .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
          .map((event) => (
            <article key={event.id} onClick={() => onEdit(event)}>
              <time>{formatDateTime(event.startsAt)}</time>
              <i style={{ background: event.color }} />
              <div>
                <strong>{event.title}</strong>
                <small>{event.location}</small>
              </div>
            </article>
          ))}
      </div>
    );
  if (mode === "year")
    return (
      <div className="year-grid">
        {Array.from({ length: 12 }, (_, month) => (
          <MiniMonth
            key={month}
            year={anchor.getFullYear()}
            month={month}
            events={events}
          />
        ))}
      </div>
    );
  if (mode === "month")
    return <MonthGrid anchor={anchor} events={events} onEdit={onEdit} />;
  const count = mode === "day" ? 1 : mode === "four-days" ? 4 : 7;
  const start = new Date(anchor);
  if (mode === "week")
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  const days = Array.from({ length: count }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    return date;
  });
  return (
    <div className="time-calendar">
      <div className="time-head">
        <span />
        <div
          className="time-days"
          style={{ gridTemplateColumns: `repeat(${count},1fr)` }}
        >
          {days.map((day) => (
            <strong key={day.toISOString()}>
              {new Intl.DateTimeFormat("es", {
                weekday: "short",
                day: "numeric",
              }).format(day)}
            </strong>
          ))}
        </div>
      </div>
      <div className="time-scroll">
        <div className="hour-axis">
          {Array.from({ length: 24 }, (_, hour) => (
            <span key={hour}>{String(hour).padStart(2, "0")}:00</span>
          ))}
        </div>
        <div
          className="time-grid"
          style={{ gridTemplateColumns: `repeat(${count},1fr)` }}
        >
          {days.map((day) => (
            <div className="time-day" key={day.toISOString()}>
              {Array.from({ length: 24 }, (_, hour) => (
                <i key={hour} />
              ))}
              {events
                .filter(
                  (event) =>
                    event.startsAt.slice(0, 10) === localDate(day) &&
                    !event.allDay,
                )
                .map((event) => {
                  const startDate = new Date(event.startsAt);
                  const endDate = new Date(event.endsAt);
                  const top =
                    ((startDate.getHours() * 60 + startDate.getMinutes()) /
                      1440) *
                    1440;
                  const height = Math.max(
                    28,
                    (endDate.getTime() - startDate.getTime()) / 60000,
                  );
                  return (
                    <article
                      className="timed-event"
                      key={event.id}
                      onClick={() => onEdit(event)}
                      style={{ top, height, background: event.color }}
                    >
                      <strong>{event.title}</strong>
                      <small>
                        {time(event.startsAt)}–{time(event.endsAt)}
                      </small>
                    </article>
                  );
                })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function GoalsPage({
  language,
  areas,
  projects,
  tasks,
  onArea,
  onProject,
}: {
  language: Profile["language"];
  areas: Area[];
  projects: Project[];
  tasks: Task[];
  quarter: { startsAt: string; endsAt: string };
  onArea: (area: Area | "new") => void;
  onProject: (areaId: string, project?: Project) => void;
}) {
  const [selected, setSelected] = useState<string>();
  const current = quarterFor();
  const [year, setYear] = useState(Number(current.id.slice(0, 4)));
  const [quarterNumber, setQuarterNumber] = useState(
    Number(current.id.slice(-1)),
  );
  const selectedQuarter = quartersForYear(year)[quarterNumber - 1];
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
        language={language}
        area={area}
        projects={visibleProjects.filter(
          (project) => project.areaId === area.id,
        )}
        tasks={tasks.filter(
          (task) => !task.quarterId || task.quarterId === selectedQuarter.id,
        )}
        quarter={selectedQuarter}
        onBack={() => setSelected(undefined)}
        onEditArea={() => onArea(area)}
        onProject={(project) => onProject(area.id, project)}
      />
    );
  return (
    <>
      <header className="page-header">
        <div>
          <p className="eyebrow">
            {language === "es" ? "PLANIFICACIÓN ANUAL" : "ANNUAL PLANNING"}
          </p>
          <h1>{language === "es" ? "Áreas y objetivos" : "Areas and goals"}</h1>
          <p>
            {selectedQuarter.id} ·{" "}
            {formatDateLocale(selectedQuarter.startsAt, language)}–
            {formatDateLocale(selectedQuarter.endsAt, language)}
          </p>
        </div>
        <div className="toolbar-actions">
          <input
            aria-label={language === "es" ? "Año" : "Year"}
            type="number"
            value={year}
            onChange={(event) => {
              setYear(Number(event.target.value));
              setSelected(undefined);
            }}
          />
          <select
            aria-label={language === "es" ? "Trimestre" : "Quarter"}
            value={quarterNumber}
            onChange={(event) => {
              setQuarterNumber(Number(event.target.value));
              setSelected(undefined);
            }}
          >
            {quartersForYear(year).map((item, index) => (
              <option value={index + 1} key={item.id}>
                {language === "es" ? "Trimestre" : "Quarter"} {index + 1}
              </option>
            ))}
          </select>
          <button className="primary" onClick={() => onArea("new")}>
            <CirclePlus /> {language === "es" ? "Añadir área" : "Add area"}
          </button>
        </div>
      </header>
      <div className="cards-grid">
        {visibleAreas.map((item) => {
          const related = visibleProjects.filter(
            (project) => project.areaId === item.id,
          );
          const expected = expectedQuarterProgress(
            selectedQuarter.startsAt,
            selectedQuarter.endsAt,
            new Date(),
            related,
          );
          const progress = areaProgress(item.id, visibleProjects, tasks);
          const status = areaStatus(item.id, visibleProjects, tasks, expected);
          return (
            <button
              className="area-card"
              key={item.id}
              onClick={() => setSelected(item.id)}
            >
              <h2>{item.name}</h2>
              <p>{item.desiredState}</p>
              <div className="metric-line">
                <span>{formatPercent(progress, language)}</span>
                <div>
                  <i
                    style={{ width: `${progress}%`, background: item.color }}
                  />
                </div>
              </div>
              <strong className={status}>
                {statusLabel(status, language)}
              </strong>
              <small>
                {language === "es" ? "Esperado" : "Expected"}:{" "}
                {formatPercent(expected, language)}
              </small>
            </button>
          );
        })}
      </div>
    </>
  );
}

function AreaRoadmap({
  language,
  area,
  projects,
  tasks,
  quarter,
  onBack,
  onEditArea,
  onProject,
}: {
  language: Profile["language"];
  area: Area;
  projects: Project[];
  tasks: Task[];
  quarter: { id: string; startsAt: string; endsAt: string };
  onBack: () => void;
  onEditArea: () => void;
  onProject: (project?: Project) => void;
}) {
  const sorted = [...projects].sort((a, b) =>
    a.endDate.localeCompare(b.endDate),
  );
  const planId = `${area.id}-${quarter.id}`;
  const plan = useLiveQuery(() => db.areaQuarterPlans.get(planId), [planId]);
  const roadmapHabits =
    useLiveQuery(
      () => db.habits.where("areaId").equals(area.id).toArray(),
      [area.id],
    ) ?? [];
  const editPlan = async () => {
    const desiredState = window.prompt(
      "¿Cómo querés estar al finalizar este trimestre?",
      plan?.desiredState ?? area.desiredState,
    );
    if (desiredState === null || !desiredState.trim()) return;
    const now = new Date().toISOString();
    await db.areaQuarterPlans.put({
      id: planId,
      areaId: area.id,
      quarterId: quarter.id,
      desiredState: desiredState.trim(),
      createdAt: plan?.createdAt ?? now,
      updatedAt: now,
    });
  };
  const expected = expectedQuarterProgress(
    quarter.startsAt,
    quarter.endsAt,
    new Date(),
    projects,
  );
  const actual = areaProgress(area.id, projects, tasks);
  const status = areaStatus(area.id, projects, tasks, expected);
  const toggle = async (project: Project) => {
    if (
      project.completed &&
      !window.confirm(
        language === "es" ? "¿Reabrir este objetivo?" : "Reopen this goal?",
      )
    )
      return;
    await db.projects.update(project.id, {
      completed: !project.completed,
      completedAt: !project.completed ? new Date().toISOString() : undefined,
    });
  };
  return (
    <>
      <div className="toolbar-actions">
        <button className="ghost fit" onClick={onBack}>
          <ChevronLeft /> {language === "es" ? "Todas las áreas" : "All areas"}
        </button>
        <button className="ghost" onClick={onEditArea}>
          {language === "es" ? "Editar área" : "Edit area"}
        </button>
        <button className="ghost" onClick={() => void editPlan()}>
          {language === "es"
            ? "Editar resultado trimestral"
            : "Edit quarterly outcome"}
        </button>
        <button className="primary" onClick={() => onProject()}>
          <CirclePlus /> {language === "es" ? "Añadir objetivo" : "Add goal"}
        </button>
      </div>
      <header className="area-hero">
        <p className="eyebrow">
          {area.name} · {quarter.id}
        </p>
        <h1>{plan?.desiredState ?? area.desiredState}</h1>
        <span>
          {daysUntil(quarter.endsAt)}{" "}
          {language === "es" ? "días restantes" : "days left"}
        </span>
        <div className="progress-comparison">
          <strong>
            {language === "es" ? "Real" : "Actual"}{" "}
            {formatPercent(actual, language)}
          </strong>
          <span>
            {language === "es" ? "Esperado" : "Expected"}{" "}
            {formatPercent(expected, language)}
          </span>
          <b className={status}>{statusLabel(status, language)}</b>
        </div>
      </header>
      <section className="roadmap">
        <div className="timeline-boundary">
          {formatDateLocale(quarter.startsAt, language)} ·{" "}
          {language === "es" ? "INICIO" : "START"}
        </div>
        <div className="today-marker">
          {language === "es" ? "HOY" : "TODAY"}
        </div>
        {sorted.map((project) => {
          const related = tasks
            .filter((task) => task.projectId === project.id)
            .sort(dateSort);
          const relatedHabits = roadmapHabits.filter(
            (habit) => habit.projectId === project.id,
          );
          const overdue =
            !project.completed && project.endDate < localDate(new Date());
          return (
            <article
              className={
                project.completed
                  ? "roadmap-item done"
                  : `roadmap-item${overdue ? " overdue" : ""}`
              }
              key={project.id}
            >
              <div className="roadmap-dot" />
              <div className="roadmap-card">
                <span className="card-kicker">
                  {language === "es" ? "OBJETIVO" : "GOAL"} ·{" "}
                  {formatDateLocale(project.endDate, language)} ·{" "}
                  {project.weight ?? 0}%
                </span>
                <div className="panel-heading">
                  <div>
                    <h2>{project.name}</h2>
                    <small>
                      {project.completed
                        ? statusLabel("completed", language)
                        : overdue
                          ? language === "es"
                            ? "Vencido"
                            : "Overdue"
                          : language === "es"
                            ? "Pendiente"
                            : "Pending"}
                    </small>
                  </div>
                  <strong>{objectiveProgress(project)}%</strong>
                </div>
                <p>{project.measurableResult}</p>
                <div className="criterion">
                  <strong>
                    {language === "es"
                      ? "Se considera cumplido cuando:"
                      : "Completion criterion:"}
                  </strong>{" "}
                  {project.completionCriteria}
                </div>
                {project.completedAt && (
                  <small>
                    {language === "es" ? "Cumplido el" : "Completed on"}{" "}
                    {formatDateLocale(project.completedAt, language)}
                  </small>
                )}
                <div className="goal-actions">
                  <button
                    className="text-button"
                    onClick={() => void toggle(project)}
                  >
                    {project.completed
                      ? language === "es"
                        ? "Reabrir"
                        : "Reopen"
                      : language === "es"
                        ? "Completar"
                        : "Complete"}
                  </button>
                  <button
                    className="text-button"
                    onClick={() => onProject(project)}
                  >
                    {language === "es"
                      ? "Editar o reprogramar"
                      : "Edit or reschedule"}
                  </button>
                </div>
                <details>
                  <summary>
                    {language === "es"
                      ? "Tareas relacionadas"
                      : "Related tasks"}{" "}
                    ({related.length})
                  </summary>
                  {related.map((task) => (
                    <TaskRow key={task.id} task={task} />
                  ))}
                  {!related.length && (
                    <small>
                      {language === "es"
                        ? "Sin tareas vinculadas."
                        : "No linked tasks."}
                    </small>
                  )}
                </details>
                {relatedHabits.length > 0 && (
                  <details>
                    <summary>
                      {language === "es"
                        ? "Hábitos relacionados"
                        : "Related habits"}{" "}
                      ({relatedHabits.length})
                    </summary>
                    {relatedHabits.map((habit) => (
                      <p key={habit.id}>{habit.name}</p>
                    ))}
                  </details>
                )}
              </div>
            </article>
          );
        })}
        <div className="timeline-boundary">
          {formatDateLocale(quarter.endsAt, language)} ·{" "}
          {language === "es" ? "FINAL" : "END"}
        </div>
      </section>
    </>
  );
}

function HabitsPage({
  areas,
  projects,
  habits,
  logs,
  quarter,
  onHabit,
}: {
  areas: Area[];
  projects: Project[];
  habits: Habit[];
  logs: { habitId: string; date: string; completed: boolean }[];
  quarter: { startsAt: string; endsAt: string };
  onHabit: (habit: Habit | "new") => void;
}) {
  const [filter, setFilter] = useState("all");
  const [date, setDate] = useState(localDate(new Date()));
  const visible = habits.filter(
    (habit) => filter === "all" || habit.areaId === filter,
  );
  const start =
    filter === "all"
      ? quarter.startsAt
      : (areas.find((area) => area.id === filter)?.createdAt.slice(0, 10) ??
        quarter.startsAt);
  return (
    <>
      <header className="page-header">
        <div>
          <p className="eyebrow">CONSTANCIA</p>
          <h1>Hábitos</h1>
          <p>Marcá acciones concretas y observá tu consistencia.</p>
        </div>
        <div className="toolbar-actions">
          <input
            type="date"
            max={localDate(new Date())}
            min={start}
            value={date}
            onChange={(event) => setDate(event.target.value)}
          />
          <button className="primary" onClick={() => onHabit("new")}>
            <CirclePlus /> Añadir hábito
          </button>
        </div>
      </header>
      <div className="filter-row">
        <button
          className={filter === "all" ? "active" : ""}
          onClick={() => setFilter("all")}
        >
          Todas las áreas
        </button>
        {areas.map((area) => (
          <button
            className={filter === area.id ? "active" : ""}
            key={area.id}
            onClick={() => setFilter(area.id)}
          >
            {area.name}
          </button>
        ))}
      </div>
      {areas
        .filter((area) => filter === "all" || filter === area.id)
        .map((area) => (
          <section className="habit-area" key={area.id}>
            <h2>{area.name}</h2>
            <div className="habit-buttons">
              {visible
                .filter(
                  (habit) =>
                    habit.areaId === area.id &&
                    isHabitScheduled(habit, new Date(`${date}T12:00:00`)),
                )
                .map((habit) => (
                  <div className="managed-row" key={habit.id}>
                    <HabitButton
                      habit={habit}
                      area={area}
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
                      Editar
                    </button>
                  </div>
                ))}
            </div>
          </section>
        ))}
      <HabitChart habits={visible} logs={logs} startsAt={start} />
    </>
  );
}

function HabitChart({
  habits,
  logs,
  startsAt,
}: {
  habits: Habit[];
  logs: { habitId: string; date: string; completed: boolean }[];
  startsAt: string;
}) {
  const points: { date: string; value: number }[] = [];
  const cursor = new Date(`${startsAt}T12:00:00`);
  const today = new Date();
  while (cursor <= today) {
    const key = localDate(cursor);
    const scheduled = habits.filter((habit) => isHabitScheduled(habit, cursor));
    const done = scheduled.filter((habit) =>
      logs.some(
        (log) => log.habitId === habit.id && log.date === key && log.completed,
      ),
    ).length;
    points.push({
      date: key,
      value: scheduled.length ? Math.round((done / scheduled.length) * 100) : 0,
    });
    cursor.setDate(cursor.getDate() + 1);
  }
  const width = Math.max(700, points.length * 22);
  const height = 310;
  const plotBottom = height - 62;
  const x = (index: number) =>
    (index / Math.max(1, points.length - 1)) * (width - 70) + 45;
  const y = (value: number) => plotBottom - (value / 100) * (height - 100);
  const line = points
    .map((point, index) => `${x(index)},${y(point.value)}`)
    .join(" ");
  const labelEvery = Math.max(1, Math.ceil(points.length / 14));
  return (
    <section className="chart-panel">
      <div className="panel-heading">
        <div>
          <span className="card-kicker">HISTORIAL</span>
          <h2>Cumplimiento de hábitos</h2>
        </div>
      </div>
      <div className="chart-scroll">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          style={{ minWidth: width }}
          role="img"
          aria-label="Porcentaje diario de hábitos completados"
        >
          {[0, 25, 50, 75, 100].map((value) => (
            <g key={value}>
              <line
                x1="45"
                x2={width - 20}
                y1={y(value)}
                y2={y(value)}
                className="chart-grid"
              />
              <text x="4" y={y(value) + 4}>
                {value}%
              </text>
            </g>
          ))}
          <polyline points={line} className="chart-line" />
          {points.map((point, index) => (
            <g key={point.date}>
              <circle cx={x(index)} cy={y(point.value)} r="4">
                <title>
                  {formatDate(point.date)}: {point.value}%
                </title>
              </circle>
              {(index % labelEvery === 0 || index === points.length - 1) && (
                <text
                  className="chart-date"
                  x={x(index)}
                  y={height - 38}
                  transform={`rotate(-38 ${x(index)} ${height - 38})`}
                >
                  {new Intl.DateTimeFormat("es", {
                    day: "2-digit",
                    month: "2-digit",
                  }).format(new Date(`${point.date}T12:00:00`))}
                </text>
              )}
            </g>
          ))}
        </svg>
      </div>
    </section>
  );
}

function ProgressHub(props: {
  profile: Profile;
  areas: Area[];
  projects: Project[];
  tasks: Task[];
  habits: Habit[];
  logs: { habitId: string; date: string; completed: boolean }[];
  quarter: { startsAt: string; endsAt: string };
}) {
  const [mode, setMode] = useState<"wheel" | "stats">("wheel");
  const es = props.profile.language === "es";
  return (
    <>
      <div className="filter-row">
        <button
          className={mode === "wheel" ? "active" : ""}
          onClick={() => setMode("wheel")}
        >
          {es ? "Progreso por áreas" : "Progress by area"}
        </button>
        <button
          className={mode === "stats" ? "active" : ""}
          onClick={() => setMode("stats")}
        >
          {es ? "Estadísticas" : "Statistics"}
        </button>
      </div>
      {mode === "wheel" ? (
        <LifeWheel
          profile={props.profile}
          areas={props.areas}
          projects={props.projects}
          quarter={props.quarter}
        />
      ) : (
        <ProgressPage {...props} />
      )}
    </>
  );
}

function LifeWheel({
  profile,
  areas,
  projects,
  quarter,
}: {
  profile: Profile;
  areas: Area[];
  projects: Project[];
  quarter: { startsAt: string; endsAt: string };
}) {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const snapshotQuery = useLiveQuery(
    () =>
      db.areaProgressSnapshots
        .where("[year+month]")
        .equals([year, month])
        .toArray(),
    [year, month],
  );
  const snapshots = useMemo(() => snapshotQuery ?? [], [snapshotQuery]);
  const isCurrent = year === now.getFullYear() && month === now.getMonth() + 1;
  const available = areas.filter(
    (area) =>
      (area.year ?? new Date(area.createdAt).getFullYear()) < year ||
      ((area.year ?? new Date(area.createdAt).getFullYear()) === year &&
        new Date(area.createdAt).getMonth() + 1 <= month),
  );
  const cutoff =
    year === now.getFullYear() && month === now.getMonth() + 1
      ? now
      : new Date(year, month, 0, 23, 59, 59);
  const es = profile.language === "es";
  const calculated = available.map((area) => {
    const goals = projects.filter((project) => project.areaId === area.id);
    const actual = areaProgress(area.id, goals, [], cutoff);
    const expected = expectedQuarterProgress(
      quarter.startsAt,
      quarter.endsAt,
      cutoff,
      goals,
    );
    return {
      area,
      goals,
      actual,
      expected,
      completedGoals: goals.filter(
        (goal) => objectiveProgress(goal, [], cutoff) === 100,
      ).length,
      status: progressStatus(actual, expected),
    };
  });
  const metrics = calculated.map((metric) => {
    const snapshot = !isCurrent
      ? snapshots.find((item) => item.areaId === metric.area.id)
      : undefined;
    return snapshot
      ? {
          ...metric,
          actual: snapshot.actual,
          expected: snapshot.expected,
          status: snapshot.status,
          completedGoals: snapshot.completedGoals,
          totalGoals: snapshot.totalGoals,
        }
      : { ...metric, totalGoals: metric.goals.length };
  });
  useEffect(() => {
    if (!isCurrent || !calculated.length) return;
    if (
      snapshots.length === calculated.length &&
      calculated.every((metric) => {
        const saved = snapshots.find(
          (snapshot) => snapshot.areaId === metric.area.id,
        );
        return (
          saved?.actual === metric.actual &&
          saved.expected === metric.expected &&
          saved.completedGoals === metric.completedGoals &&
          saved.totalGoals === metric.goals.length
        );
      })
    )
      return;
    const createdAt = new Date().toISOString();
    void db.areaProgressSnapshots.bulkPut(
      calculated.map((metric) => ({
        id: `${metric.area.id}-${year}-${month}`,
        areaId: metric.area.id,
        year,
        month,
        areaName: metric.area.name,
        desiredState: metric.area.desiredState,
        actual: metric.actual,
        expected: metric.expected,
        completedGoals: metric.completedGoals,
        totalGoals: metric.goals.length,
        status: metric.status,
        cutoff: localDate(new Date()),
        createdAt,
      })),
    );
  }, [isCurrent, month, year, calculated, snapshots]);
  return (
    <>
      <header className="life-header">
        <p className="eyebrow">
          {es ? "PROGRESO OBJETIVO" : "OBJECTIVE PROGRESS"}
        </p>
        <h1>{es ? "Progreso por áreas" : "Progress by area"}</h1>
        <details>
          <summary>
            {es ? "¿Cómo se calcula?" : "How is it calculated?"}
          </summary>
          <p>
            {es
              ? "Este nivel se calcula a partir del peso de tus objetivos completados y se compara con el progreso esperado para la fecha."
              : "This level is calculated from the weight of your completed goals and compared with expected progress by this date."}
          </p>
        </details>
      </header>
      <MonthSelector
        language={profile.language}
        year={year}
        month={month}
        now={now}
        onChange={(nextYear, nextMonth) => {
          setYear(nextYear);
          setMonth(nextMonth);
        }}
      />
      <RadarChart language={profile.language} metrics={metrics} />
      <div className="rating-grid">
        {metrics.map(
          ({ area, actual, expected, status, completedGoals, totalGoals }) => (
            <article className="panel progress-area-card" key={area.id}>
              <h2>{area.name}</h2>
              <p>{area.desiredState}</p>
              <strong>
                {formatNumber(actual / 10, profile.language)}/10 ·{" "}
                {formatPercent(actual, profile.language)}
              </strong>
              <small>
                {es ? "Esperado" : "Expected"}:{" "}
                {formatPercent(expected, profile.language)} ·{" "}
                {es ? "Diferencia" : "Difference"}:{" "}
                {formatSigned(actual - expected, profile.language)}
              </small>
              <b className={status}>{statusLabel(status, profile.language)}</b>
              <span>
                {completedGoals}/{totalGoals}{" "}
                {es ? "objetivos completados" : "goals completed"}
              </span>
            </article>
          ),
        )}
      </div>
    </>
  );
}

function MonthSelector({
  language,
  year,
  month,
  now,
  onChange,
}: {
  language: Profile["language"];
  year: number;
  month: number;
  now: Date;
  onChange: (year: number, month: number) => void;
}) {
  const strip = useRef<HTMLDivElement>(null);
  useEffect(() => {
    strip.current
      ?.querySelector<HTMLElement>('[aria-current="date"]')
      ?.scrollIntoView({
        behavior: "smooth",
        inline: "center",
        block: "nearest",
      });
  }, [year, month]);
  const currentYear = now.getFullYear(),
    currentMonth = now.getMonth() + 1;
  const canNextYear = year < currentYear;
  const selectMonth = (value: number) => {
    if (year > currentYear || (year === currentYear && value > currentMonth))
      return;
    onChange(year, value);
  };
  const keyboard = (event: React.KeyboardEvent) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      if (month === 1) onChange(year - 1, 12);
      else onChange(year, month - 1);
    }
    if (
      event.key === "ArrowRight" &&
      (year < currentYear || month < currentMonth)
    ) {
      event.preventDefault();
      if (month === 12) onChange(year + 1, 1);
      else onChange(year, month + 1);
    }
  };
  return (
    <section className="month-selector" onKeyDown={keyboard}>
      <div className="year-nav">
        <button
          className="icon-button"
          aria-label={language === "es" ? "Año anterior" : "Previous year"}
          onClick={() => onChange(year - 1, month)}
        >
          <ChevronLeft />
        </button>
        <strong>{year}</strong>
        <button
          className="icon-button"
          aria-label={language === "es" ? "Año siguiente" : "Next year"}
          disabled={!canNextYear}
          onClick={() => onChange(year + 1, Math.min(month, currentMonth))}
        >
          <ChevronRight />
        </button>
        <button
          className="ghost"
          onClick={() => onChange(currentYear, currentMonth)}
        >
          {language === "es" ? "Mes actual" : "Current month"}
        </button>
      </div>
      <div className="month-strip" ref={strip}>
        {Array.from({ length: 12 }, (_, index) => {
          const value = index + 1;
          const disabled =
            year > currentYear ||
            (year === currentYear && value > currentMonth);
          return (
            <button
              key={value}
              disabled={disabled}
              aria-current={month === value ? "date" : undefined}
              onClick={() => selectMonth(value)}
            >
              {new Intl.DateTimeFormat(language, { month: "short" }).format(
                new Date(2026, index, 1),
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}

function RadarChart({
  language,
  metrics,
}: {
  language: Profile["language"];
  metrics: { area: Area; actual: number }[];
}) {
  const size = Math.max(360, metrics.length * 52),
    center = size / 2,
    radius = size * 0.32;
  const points = metrics.map((metric, index) => {
    const angle =
      -Math.PI / 2 + (index * Math.PI * 2) / Math.max(1, metrics.length);
    const value = metric.actual / 100;
    return {
      area: metric.area,
      x: center + Math.cos(angle) * radius * value,
      y: center + Math.sin(angle) * radius * value,
      lx: center + Math.cos(angle) * radius * 1.22,
      ly: center + Math.sin(angle) * radius * 1.22,
    };
  });
  return (
    <div className="radar-scroll">
      <svg
        className="radar"
        viewBox={`0 0 ${size} ${size}`}
        role="img"
        aria-label={
          language === "es" ? "Progreso por áreas" : "Progress by area"
        }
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
          <g key={point.area.id}>
            <circle className="radar-point" cx={point.x} cy={point.y} r="5" />
            <text x={point.lx} y={point.ly}>
              {point.area.name}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

function ProgressPage({
  areas,
  projects,
  tasks,
  habits,
  logs,
  quarter,
}: {
  areas: Area[];
  projects: Project[];
  tasks: Task[];
  habits: Habit[];
  logs: { habitId: string; date: string; completed: boolean }[];
  quarter: { startsAt: string; endsAt: string };
}) {
  const [selected, setSelected] = useState<string>();
  const expected = expectedQuarterProgress(quarter.startsAt, quarter.endsAt);
  const area = areas.find((item) => item.id === selected);
  if (area) {
    const areaProjects = projects.filter(
      (project) => project.areaId === area.id,
    );
    const areaTasks = tasks.filter((task) => task.areaId === area.id);
    const areaHabits = habits.filter((habit) => habit.areaId === area.id);
    const progress = areaProgress(area.id, projects, tasks);
    return (
      <>
        <button className="ghost fit" onClick={() => setSelected(undefined)}>
          <ChevronLeft /> Resumen
        </button>
        <PageTitle
          eyebrow={area.name.toUpperCase()}
          title="Estadísticas del área"
          subtitle="Evidencia registrada durante el trimestre."
        />
        <div className="metric-grid">
          <Metric value={`${progress}%`} label="Progreso actual" />
          <Metric value={`${expected}%`} label="Progreso esperado" />
          <Metric
            value={String(daysUntil(quarter.endsAt))}
            label="Días restantes"
          />
          <Metric
            value={`${areaProjects.filter((item) => item.completed).length}/${areaProjects.length}`}
            label="Objetivos cumplidos"
          />
          <Metric
            value={`${taskCompletionRate(areaTasks)}%`}
            label="Tareas completadas"
          />
          <Metric
            value={`${habitRate(areaHabits, logs)}%`}
            label="Hábitos cumplidos"
          />
        </div>
        <section className="stats-grid">
          <StatsCard
            title="Objetivos"
            rows={[
              ["Totales", areaProjects.length],
              [
                "Completados",
                areaProjects.filter((item) => item.completed).length,
              ],
              [
                "Vencidos",
                areaProjects.filter(
                  (item) =>
                    !item.completed && item.endDate < localDate(new Date()),
                ).length,
              ],
              [
                "En curso",
                areaProjects.filter(
                  (item) =>
                    !item.completed && item.endDate >= localDate(new Date()),
                ).length,
              ],
            ]}
          />
          <StatsCard
            title="Tareas"
            rows={[
              ["Totales", areaTasks.length],
              [
                "Completadas",
                areaTasks.filter((item) => item.completed).length,
              ],
              [
                "Pendientes",
                areaTasks.filter((item) => !item.completed).length,
              ],
              [
                "Vencidas",
                areaTasks.filter(
                  (item) =>
                    !item.completed &&
                    Boolean(
                      item.dueDate && item.dueDate < localDate(new Date()),
                    ),
                ).length,
              ],
            ]}
          />
          <StatsCard
            title="Hábitos"
            rows={[
              ["Activos", areaHabits.length],
              [
                "Registros",
                logs.filter(
                  (log) =>
                    areaHabits.some((habit) => habit.id === log.habitId) &&
                    log.completed,
                ).length,
              ],
              ["Cumplimiento", `${habitRate(areaHabits, logs)}%`],
              ["Mejor racha", `${bestHabitStreak(areaHabits, logs)} días`],
            ]}
          />
        </section>
        <HabitChart
          habits={areaHabits}
          logs={logs}
          startsAt={area.createdAt.slice(0, 10)}
        />
      </>
    );
  }
  return (
    <>
      <PageTitle
        eyebrow="EVIDENCIA"
        title="Progreso"
        subtitle="Un resumen por cada área de tu vida."
      />
      <div className="cards-grid">
        {areas.map((item) => {
          const progress = areaProgress(item.id, projects, tasks);
          const status = areaStatus(item.id, projects, tasks, expected);
          const areaTasks = tasks.filter((task) => task.areaId === item.id);
          const areaHabits = habits.filter((habit) => habit.areaId === item.id);
          return (
            <button
              className="area-card"
              key={item.id}
              onClick={() => setSelected(item.id)}
            >
              <h2>{item.name}</h2>
              <div className="metric-line">
                <span>{progress}%</span>
                <div>
                  <i
                    style={{ width: `${progress}%`, background: item.color }}
                  />
                </div>
              </div>
              <strong className={status}>
                Estado: {status === "on-track" ? "En orden" : "En riesgo"}
              </strong>
              <small>
                {
                  projects.filter(
                    (project) =>
                      project.areaId === item.id && project.completed,
                  ).length
                }
                /
                {
                  projects.filter((project) => project.areaId === item.id)
                    .length
                }{" "}
                objetivos · {taskCompletionRate(areaTasks)}% tareas ·{" "}
                {habitRate(areaHabits, logs)}% hábitos
              </small>
            </button>
          );
        })}
      </div>
    </>
  );
}

function FinancePage({
  items,
  budgets,
  currency,
  onVoice,
}: {
  items: FinancialTransaction[];
  budgets: Budget[];
  currency: string;
  onVoice: () => void;
}) {
  const summary = financialSummary(items);
  const money = (minor: number) =>
    new Intl.NumberFormat("es-AR", { style: "currency", currency }).format(
      minor / 100,
    );
  const add = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    await db.financialTransactions.add({
      id: createId(),
      type: data.get("type") as "income" | "expense",
      amountMinor: Math.round(Number(data.get("amount")) * 100),
      currency,
      date: String(data.get("date")),
      description: String(data.get("description") || ""),
      createdAt: new Date().toISOString(),
    });
    event.currentTarget.reset();
  };
  return (
    <>
      <header className="page-header">
        <div>
          <p className="eyebrow">FINANZAS PERSONALES LOCALES</p>
          <h1>Finanzas</h1>
          <p>
            Registro descriptivo sin conexión bancaria ni asesoramiento
            financiero.
          </p>
        </div>
        <button className="primary" onClick={onVoice}>
          <Volume2 /> Registrar por voz
        </button>
      </header>
      <div className="metric-grid">
        <Metric value={money(summary.income)} label="Ingresos" />
        <Metric value={money(summary.expense)} label="Gastos" />
        <Metric value={money(summary.balance)} label="Balance" />
      </div>
      <form
        className="panel finance-form"
        onSubmit={(event) => void add(event)}
      >
        <h2>Nuevo movimiento</h2>
        <select name="type">
          <option value="expense">Gasto</option>
          <option value="income">Ingreso</option>
        </select>
        <input
          required
          name="amount"
          type="number"
          min=".01"
          step=".01"
          placeholder={`Importe en ${currency}`}
        />
        <input
          required
          name="date"
          type="date"
          defaultValue={localDate(new Date())}
        />
        <input name="description" placeholder="Descripción opcional" />
        <button className="primary">Confirmar movimiento</button>
      </form>
      <section className="panel">
        <h2>Movimientos</h2>
        {items
          .sort((a, b) => b.date.localeCompare(a.date))
          .map((item) => (
            <div className="stat-row" key={item.id}>
              <span>
                {formatDate(item.date)} ·{" "}
                {item.description ||
                  (item.type === "income" ? "Ingreso" : "Gasto")}
              </span>
              <strong>
                {item.type === "expense" ? "-" : "+"}
                {money(item.amountMinor)}
              </strong>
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
                Duplicar
              </button>
              <button
                className="danger-button"
                onClick={() =>
                  window.confirm("¿Eliminar este movimiento?") &&
                  void db.financialTransactions.delete(item.id)
                }
              >
                Eliminar
              </button>
            </div>
          ))}
      </section>
      {budgets.map((budget) => {
        const usage = budgetUsage(budget, items);
        return (
          <article className="panel" key={budget.id}>
            <h2>{budget.name}</h2>
            <p>
              {money(usage.used)} utilizado · {money(usage.remaining)} restante
              · {usage.percent}%
            </p>
          </article>
        );
      })}
    </>
  );
}

function FinanceVoiceDialog({
  currency,
  onClose,
}: {
  currency: string;
  onClose: () => void;
}) {
  const [transcript, setTranscript] = useState("");
  const [draft, setDraft] = useState<FinancialVoiceDraft>(() =>
    parseFinancialSpeech("", currency),
  );
  const [message, setMessage] = useState(
    "El movimiento se guardará solamente después de tu confirmación.",
  );
  const updateTranscript = (value: string) => {
    setTranscript(value);
    setDraft(parseFinancialSpeech(value, currency));
  };
  const listen = () => {
    const SpeechRecognition =
      (window as SpeechWindow).SpeechRecognition ??
      (window as SpeechWindow).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setMessage(
        "Este navegador no permite usar el micrófono. Podés editar la transcripción o usar el registro manual.",
      );
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = "es-AR";
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.onresult = (event) =>
      updateTranscript(
        Array.from(
          { length: event.results.length },
          (_, index) => event.results[index][0].transcript,
        ).join(" "),
      );
    recognition.onerror = () =>
      setMessage(
        "No pudimos acceder al micrófono. El registro manual sigue disponible.",
      );
    recognition.start();
    setMessage("Escuchando… revisá la vista previa antes de confirmar.");
  };
  const classificationOptions =
    draft.type === "expense"
      ? [
          ["", "Revisar"],
          ["fixed", "Fijo"],
          ["variable", "Variable"],
          ["smallExpense", "Hormiga"],
        ]
      : [
          ["", "Revisar"],
          ["fixed", "Fijo"],
          ["variable", "Variable"],
          ["occasional", "Eventual"],
        ];
  const save = async () => {
    if (
      !draft.amountMinor ||
      !isValidFinancialClassification(draft.type, draft.classification)
    )
      return;
    await db.financialTransactions.add({
      id: createId(),
      type: draft.type,
      classification: draft.classification,
      amountMinor: draft.amountMinor,
      currency: draft.currency,
      date: draft.date,
      categoryName: draft.categoryName,
      description: draft.description,
      paymentMethod: draft.paymentMethod,
      recurring: draft.recurring,
      createdAt: new Date().toISOString(),
    });
    onClose();
  };
  return (
    <Modal onClose={onClose}>
      <div className="import-dialog finance-voice">
        <span className="card-kicker">VISTA PREVIA · FINANZAS</span>
        <h2>Registrar por voz</h2>
        <button className="primary fit" onClick={listen}>
          <Volume2 /> Empezar a escuchar
        </button>
        <label>
          Transcripción
          <textarea
            value={transcript}
            onChange={(event) => updateTranscript(event.target.value)}
            placeholder="Ej.: Gasté 2.000 pesos en un café"
          />
        </label>
        <p role="status">{message}</p>
        <div className="form-grid">
          <label>
            Tipo
            <select
              value={draft.type}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  type: event.target.value as FinancialTransaction["type"],
                  classification: undefined,
                }))
              }
            >
              <option value="expense">Gasto</option>
              <option value="income">Ingreso</option>
            </select>
          </label>
          <label>
            Clasificación
            <select
              value={draft.classification ?? ""}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  classification:
                    (event.target.value as FinancialClassification) ||
                    undefined,
                }))
              }
            >
              {classificationOptions.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label>
            Importe
            <input
              required
              type="number"
              min=".01"
              step=".01"
              value={draft.amountMinor ? draft.amountMinor / 100 : ""}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  amountMinor: event.target.value
                    ? Math.round(Number(event.target.value) * 100)
                    : undefined,
                }))
              }
            />
          </label>
          <label>
            Moneda
            <input
              value={draft.currency}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  currency: event.target.value.toUpperCase(),
                }))
              }
            />
          </label>
          <label>
            Fecha
            <input
              type="date"
              value={draft.date}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  date: event.target.value,
                  dateWasDefaulted: false,
                }))
              }
            />
            {draft.dateWasDefaulted && (
              <small>Se usó hoy porque no se mencionó una fecha.</small>
            )}
          </label>
          <label>
            Categoría
            <input
              value={draft.categoryName}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  categoryName: event.target.value,
                }))
              }
            />
          </label>
          <label className="full">
            Descripción
            <input
              value={draft.description}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  description: event.target.value,
                }))
              }
            />
          </label>
          <label>
            Medio de pago
            <input
              value={draft.paymentMethod ?? ""}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  paymentMethod: event.target.value || undefined,
                }))
              }
            />
          </label>
          <label className="toggle-line">
            <input
              type="checkbox"
              checked={draft.recurring}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  recurring: event.target.checked,
                }))
              }
            />{" "}
            Recurrente
          </label>
        </div>
        <footer>
          <button className="ghost" onClick={onClose}>
            Cancelar
          </button>
          <button
            className="primary"
            disabled={
              !draft.amountMinor ||
              !isValidFinancialClassification(draft.type, draft.classification)
            }
            onClick={() => void save()}
          >
            Confirmar movimiento
          </button>
        </footer>
      </div>
    </Modal>
  );
}

function SettingsPage({
  profile,
  onGoogleMessage,
}: {
  profile: Profile;
  currentTab: Tab;
  onGoogleMessage: (message: string) => void;
}) {
  const es = profile.language === "es";
  const [googleMessage, setGoogleMessage] = useState(
    profile.googleEmail
      ? `${es ? "Cuenta vinculada" : "Linked account"}: ${profile.googleEmail}`
      : es
        ? "Google no está conectado."
        : "Google is not connected.",
  );
  const share = async () => {
    const data = {
      title: "Productivity",
      text: "Organizá tus objetivos, hábitos y calendario con Productivity.",
      url: location.origin,
    };
    if (navigator.share) await navigator.share(data);
    else await navigator.clipboard.writeText(location.origin);
  };
  return (
    <>
      <PageTitle
        eyebrow={es ? "PREFERENCIAS" : "PREFERENCES"}
        title={t(profile.language, "settings")}
        subtitle={
          es
            ? "Personalizá tu experiencia y controlá tus datos."
            : "Customize your experience and control your data."
        }
      />
      <div className="settings-grid">
        <section className="panel">
          <Palette />
          <h2>{es ? "Apariencia" : "Appearance"}</h2>
          <div className="theme-controls">
            <ThemeButton value="light" current={profile.theme} icon={<Sun />} />
            <ThemeButton value="dark" current={profile.theme} icon={<Moon />} />
            <ThemeButton
              value="system"
              current={profile.theme}
              icon={<Settings />}
            />
          </div>
          <label>
            Color principal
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
          <h2>{es ? "Idioma" : "Language"}</h2>
          <select
            aria-label={es ? "Idioma" : "Language"}
            value={profile.language}
            onChange={(event) =>
              void updateProfile({
                language: event.target.value as "es" | "en",
              })
            }
          >
            <option value="es">Español</option>
            <option value="en">English</option>
          </select>
          <small>
            {es
              ? "El cambio se aplica y se conserva inmediatamente."
              : "The change is applied and saved immediately."}
          </small>
        </section>
        <section className="panel">
          <CalendarDays />
          <h2>Google Calendar + Tasks</h2>
          <p>
            {es
              ? "Importación automática de solo lectura. Productivity nunca escribe en Google."
              : "Automatic read-only import. Productivity never writes to Google."}
          </p>
          <p>{googleMessage}</p>
          <div className="setup-actions">
            <button
              className="primary"
              onClick={async () => {
                try {
                  const email = await connectGoogle();
                  await updateProfile({ googleEmail: email });
                  const result = await syncGoogle();
                  const message = `Conectado como ${email}. ${result.total} cambios importados.`;
                  setGoogleMessage(message);
                  onGoogleMessage(message);
                } catch (reason) {
                  setGoogleMessage(
                    reason instanceof Error
                      ? reason.message
                      : "No pudimos conectar Google.",
                  );
                }
              }}
            >
              <CalendarDays />{" "}
              {googleConnected() ? "Sincronizar nuevamente" : "Conectar Google"}
            </button>
            {profile.googleEmail && (
              <button
                className="ghost"
                onClick={async () => {
                  await disconnectGoogle();
                  await updateProfile({ googleEmail: undefined });
                  setGoogleMessage("Google Calendar no está conectado.");
                }}
              >
                <Unplug /> Desconectar
              </button>
            )}
          </div>
        </section>
        <section className="panel">
          <Volume2 />
          <h2>Notificaciones</h2>
          <label className="toggle-line">
            <input
              type="checkbox"
              checked={profile.notificationsEnabled}
              onChange={(event) =>
                void updateProfile({
                  notificationsEnabled: event.target.checked,
                })
              }
            />{" "}
            Activar notificaciones
          </label>
          <label>
            Inicio del silencio
            <input
              type="time"
              value={profile.quietHoursStart ?? ""}
              onChange={(event) =>
                void updateProfile({ quietHoursStart: event.target.value })
              }
            />
          </label>
          <label>
            Fin del silencio
            <input
              type="time"
              value={profile.quietHoursEnd ?? ""}
              onChange={(event) =>
                void updateProfile({ quietHoursEnd: event.target.value })
              }
            />
          </label>
        </section>
        <section className="panel">
          <Download />
          <h2>Exportar</h2>
          <p>Generá un reporte visual o una planilla compatible con Excel.</p>
          <div className="setup-actions">
            <button className="ghost" onClick={() => window.print()}>
              <FileText /> Exportar PDF
            </button>
            <button className="ghost" onClick={() => void exportWorkbook()}>
              <Download /> Exportar Excel
            </button>
          </div>
        </section>
        <section className="panel">
          <Share2 />
          <h2>Compartir Productivity</h2>
          <p>
            Compartí solamente el enlace de la aplicación. Tus datos nunca se
            incluyen.
          </p>
          <button className="primary fit" onClick={() => void share()}>
            <Link2 /> Compartir enlace
          </button>
        </section>
      </div>
    </>
  );
}

function ArchivedPanel({
  areas,
  projects,
  habits,
}: {
  areas: Area[];
  projects: Project[];
  habits: Habit[];
}) {
  return (
    <section className="panel archived-panel">
      <Archive />
      <h2>Archivados</h2>
      <p>Restaurá elementos que ocultaste sin perder sus datos.</p>
      {!areas.length && !projects.length && !habits.length ? (
        <small>No hay elementos archivados.</small>
      ) : (
        <div className="archive-list">
          {areas.map((area) => (
            <button
              className="ghost"
              key={area.id}
              onClick={() =>
                void db.areas.update(area.id, {
                  archived: false,
                  archivedAt: undefined,
                })
              }
            >
              Área · {area.name}
            </button>
          ))}
          {projects.map((project) => (
            <button
              className="ghost"
              key={project.id}
              onClick={() =>
                void db.projects.update(project.id, { archived: false })
              }
            >
              Objetivo · {project.name}
            </button>
          ))}
          {habits.map((habit) => (
            <button
              className="ghost"
              key={habit.id}
              onClick={() =>
                void db.habits.update(habit.id, { archived: false })
              }
            >
              Hábito · {habit.name}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

function ImportDialog({
  quarter,
  onClose,
}: {
  quarter: { startsAt: string; endsAt: string };
  onClose: () => void;
}) {
  const [drafts, setDrafts] = useState<EventDraft[]>([]);
  const [status, setStatus] = useState(
    "Seleccioná un PDF, imagen, captura o archivo de texto.",
  );
  const [working, setWorking] = useState(false);
  const analyze = async (file?: File) => {
    if (!file) return;
    setWorking(true);
    setStatus("Interpretando el archivo localmente…");
    try {
      const text = await extractFileText(file);
      const parsed = parseScheduleText(text, {
        startsOn: localDate(new Date()),
        endsOn: quarter.endsAt,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      });
      setDrafts(parsed);
      setStatus(
        parsed.length
          ? `Encontramos ${parsed.length} eventos. Revisalos antes de confirmar.`
          : "No encontramos horarios completos. Podés añadir un evento manualmente y completar lo que faltó.",
      );
    } catch (reason) {
      setStatus(
        reason instanceof Error
          ? reason.message
          : "No pudimos interpretar el archivo.",
      );
    } finally {
      setWorking(false);
    }
  };
  const save = async () => {
    const now = new Date().toISOString();
    for (const draft of drafts.filter((item) => item.title.trim())) {
      const event = {
        ...draft,
        id: createId(),
        createdAt: now,
        updatedAt: now,
      };
      await db.calendarEvents.add({ ...event, source: "local" });
    }
    onClose();
  };
  return (
    <Modal onClose={onClose}>
      <div className="import-dialog">
        <span className="card-kicker">IMPORTACIÓN LOCAL</span>
        <h2>Importar organización</h2>
        <p>
          Productivity interpreta el archivo, marca lo detectado y nunca crea
          eventos sin tu confirmación.
        </p>
        <input
          type="file"
          accept=".pdf,image/*,.txt,.csv"
          disabled={working}
          onChange={(event) => void analyze(event.target.files?.[0])}
        />
        <p role="status">{status}</p>
        {drafts.map((draft, index) => (
          <EventFields
            key={index}
            event={draft}
            onChange={(patch) =>
              setDrafts((current) =>
                current.map((item, itemIndex) =>
                  itemIndex === index ? { ...item, ...patch } : item,
                ),
              )
            }
            onRemove={() =>
              setDrafts((current) =>
                current.filter((_, itemIndex) => itemIndex !== index),
              )
            }
          />
        ))}
        <button
          className="ghost fit"
          onClick={() => setDrafts((current) => [...current, newDraftEvent()])}
        >
          <CirclePlus /> Añadir evento faltante
        </button>
        <footer>
          <button className="ghost" onClick={onClose}>
            Cancelar
          </button>
          <button
            className="primary"
            disabled={!drafts.length || working}
            onClick={() => void save()}
          >
            Confirmar {drafts.length} eventos
          </button>
        </footer>
      </div>
    </Modal>
  );
}

function VoiceDialog({ onClose }: { onClose: () => void }) {
  const [transcript, setTranscript] = useState("");
  const [drafts, setDrafts] = useState<EventDraft[]>([]);
  const [message, setMessage] = useState(
    "Podés dictar varios eventos en una misma grabación. Ninguno se guardará sin confirmación.",
  );
  const listen = () => {
    const SpeechRecognition =
      (window as SpeechWindow).SpeechRecognition ??
      (window as SpeechWindow).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setMessage(
        "Este navegador no ofrece reconocimiento de voz local. Probá con Chrome o Edge.",
      );
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = "es-AR";
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.onresult = (event) => {
      const text = Array.from(
        { length: event.results.length },
        (_, index) => event.results[index][0].transcript,
      ).join(" ");
      setTranscript(text);
      const interpreted = eventsFromSpeech(text);
      if (interpreted.length) {
        setDrafts(interpreted);
        setMessage(
          `${interpreted.length} evento(s) interpretado(s). Revisá todos antes de confirmar.`,
        );
      } else
        setMessage(
          "Todavía falta una hora reconocible, por ejemplo: “mañana reunión a las 8 con Messi”.",
        );
    };
    recognition.onerror = () =>
      setMessage("No pudimos reconocer el audio. Podés intentarlo nuevamente.");
    recognition.start();
  };
  const save = async () => {
    if (!drafts.length) return;
    const now = new Date().toISOString();
    for (const draft of drafts.filter((item) => item.title.trim())) {
      const event = {
        ...draft,
        id: createId(),
        createdAt: now,
        updatedAt: now,
      };
      await db.calendarEvents.add({ ...event, source: "local" });
    }
    onClose();
  };
  return (
    <Modal onClose={onClose}>
      <div className="import-dialog">
        <span className="card-kicker">PLANIFICACIÓN POR VOZ</span>
        <h2>Dictá tus eventos</h2>
        <button className="primary fit" onClick={listen}>
          <Volume2 /> Empezar a escuchar
        </button>
        <label>
          Transcripción
          <textarea
            value={transcript}
            onChange={(event) => {
              setTranscript(event.target.value);
              setDrafts(eventsFromSpeech(event.target.value));
            }}
            placeholder="Ej.: mañana reunión a las 8 y mañana clase a las 10"
          />
        </label>
        <p role="status">{message}</p>
        {drafts.map((draft, index) => (
          <EventFields
            key={`${draft.startsAt}-${index}`}
            event={draft}
            onChange={(patch) =>
              setDrafts((current) =>
                current.map((item, itemIndex) =>
                  itemIndex === index ? { ...item, ...patch } : item,
                ),
              )
            }
            onRemove={() =>
              setDrafts((current) =>
                current.filter((_, itemIndex) => itemIndex !== index),
              )
            }
          />
        ))}
        <footer>
          <button className="ghost" onClick={onClose}>
            Cancelar
          </button>
          <button
            className="primary"
            disabled={!drafts.length}
            onClick={() => void save()}
          >
            Confirmar {drafts.length} evento(s)
          </button>
        </footer>
      </div>
    </Modal>
  );
}

interface SpeechRecognitionResultLike {
  [index: number]: { transcript: string };
}
interface SpeechRecognitionEventLike {
  results: { length: number; [index: number]: SpeechRecognitionResultLike };
}
interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: (event: SpeechRecognitionEventLike) => void;
  onerror: () => void;
  start(): void;
}
interface SpeechRecognitionConstructor {
  new (): SpeechRecognitionLike;
}
interface SpeechWindow extends Window {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
}

function AreaDialog({
  existing,
  quarterId,
  areas,
  onClose,
}: {
  existing?: Area;
  quarterId: string;
  areas: Area[];
  onClose: () => void;
}) {
  const [name, setName] = useState(existing?.name ?? "");
  const [description, setDescription] = useState(existing?.description ?? "");
  const [desiredState, setDesiredState] = useState(
    existing?.desiredState ?? "",
  );
  const [color, setColor] = useState(existing?.color ?? colors[0]);
  const remove = async () => {
    if (!existing) return;
    const [projectCount, milestoneCount, habitCount, taskCount, ratingCount] =
      await Promise.all([
        db.projects.where("areaId").equals(existing.id).count(),
        db.milestones.where("areaId").equals(existing.id).count(),
        db.habits.where("areaId").equals(existing.id).count(),
        db.tasks.where("areaId").equals(existing.id).count(),
        db.monthlyAreaRatings.where("areaId").equals(existing.id).count(),
      ]);
    const summary = `${projectCount} objetivos/proyectos, ${milestoneCount} hitos, ${habitCount} hábitos, ${taskCount} tareas y ${ratingCount} evaluaciones históricas.`;
    const choice = window
      .prompt(`${summary}\nEscribí ARCHIVAR, REASIGNAR o ELIMINAR.`, "ARCHIVAR")
      ?.trim()
      .toUpperCase();
    if (choice === "ARCHIVAR") {
      await db.areas.update(existing.id, {
        archived: true,
        archivedAt: new Date().toISOString(),
      });
      onClose();
      return;
    }
    if (choice === "REASIGNAR") {
      const targets = areas.filter((area) => area.id !== existing.id);
      const targetName = window.prompt(
        `Área de destino: ${targets.map((area) => area.name).join(", ")}`,
      );
      const target = targets.find(
        (area) =>
          area.name.toLocaleLowerCase() ===
          targetName?.trim().toLocaleLowerCase(),
      );
      if (!target) return;
      await db.transaction(
        "rw",
        [
          db.projects,
          db.habits,
          db.tasks,
          db.milestones,
          db.areaQuarterPlans,
          db.areas,
        ],
        async () => {
          await Promise.all([
            db.projects
              .where("areaId")
              .equals(existing.id)
              .modify({ areaId: target.id }),
            db.habits
              .where("areaId")
              .equals(existing.id)
              .modify({ areaId: target.id }),
            db.tasks
              .where("areaId")
              .equals(existing.id)
              .modify({ areaId: target.id }),
            db.milestones
              .where("areaId")
              .equals(existing.id)
              .modify({ areaId: target.id }),
            db.areaQuarterPlans
              .where("areaId")
              .equals(existing.id)
              .modify({ areaId: target.id }),
          ]);
          await db.areas.delete(existing.id);
        },
      );
      onClose();
      return;
    }
    if (
      choice !== "ELIMINAR" ||
      !window.confirm(
        `Eliminación permanente: ${summary} Esta acción no puede deshacerse.`,
      ) ||
      !window.confirm(
        "Segunda confirmación: ¿eliminar el área y sus elementos dependientes?",
      )
    )
      return;
    await db.transaction(
      "rw",
      [
        db.areas,
        db.projects,
        db.habits,
        db.habitLogs,
        db.tasks,
        db.milestones,
        db.areaQuarterPlans,
      ],
      async () => {
        const projectIds = (await db.projects
          .where("areaId")
          .equals(existing.id)
          .primaryKeys()) as string[];
        const habitIds = (await db.habits
          .where("areaId")
          .equals(existing.id)
          .primaryKeys()) as string[];
        for (const habitId of habitIds)
          await db.habitLogs.where("habitId").equals(habitId).delete();
        await db.tasks.where("areaId").equals(existing.id).delete();
        await db.milestones.where("areaId").equals(existing.id).delete();
        await db.areaQuarterPlans.where("areaId").equals(existing.id).delete();
        await db.habits.where("areaId").equals(existing.id).delete();
        await db.projects.bulkDelete(projectIds);
        await db.areas.delete(existing.id);
      },
    );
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
            name: name.trim(),
            description: description.trim() || undefined,
            desiredState: desiredState.trim(),
            color,
            archived: false,
            archivedAt: undefined,
            year: existing?.year ?? Number(quarterId.slice(0, 4)),
            createdAt: existing?.createdAt ?? now,
          });
          onClose();
        }}
      >
        <h2>{existing ? "Editar área" : "Nueva área"}</h2>
        <label>
          Nombre
          <input
            required
            autoFocus
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        <label>
          Descripción opcional
          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
        </label>
        <label>
          Estado deseado al finalizar el trimestre
          <textarea
            required
            value={desiredState}
            onChange={(event) => setDesiredState(event.target.value)}
          />
        </label>
        <label>
          Color
          <input
            type="color"
            value={color}
            onChange={(event) => setColor(event.target.value)}
          />
        </label>
        <footer>
          {existing && (
            <>
              <button
                type="button"
                className="ghost"
                onClick={async () => {
                  await db.areas.update(existing.id, {
                    archived: true,
                    archivedAt: new Date().toISOString(),
                  });
                  onClose();
                }}
              >
                <Archive /> Archivar
              </button>
              <button
                type="button"
                className="danger-button"
                onClick={() => void remove()}
              >
                <Trash2 /> Eliminar o reasignar
              </button>
            </>
          )}
          <span className="footer-spacer" />
          <button type="button" className="ghost" onClick={onClose}>
            Cancelar
          </button>
          <button className="primary">Guardar</button>
        </footer>
      </form>
    </Modal>
  );
}

function ProjectDialog({
  areaId,
  existing,
  quarterEnd,
  onClose,
}: {
  areaId: string;
  existing?: Project;
  quarterEnd: string;
  onClose: () => void;
}) {
  const siblings =
    useLiveQuery(
      () =>
        db.projects
          .where("areaId")
          .equals(areaId)
          .filter((project) => !project.archived)
          .toArray(),
      [areaId],
    ) ?? [];
  const [draft, setDraft] = useState({
    name: existing?.name ?? "",
    measurableResult: existing?.measurableResult ?? "",
    completionCriteria: existing?.completionCriteria ?? "",
    reason: existing?.reason ?? "",
    endDate: existing?.endDate ?? quarterEnd,
    weight: existing?.weight ?? 100,
  });
  const remove = async () => {
    if (
      !existing ||
      !window.confirm(
        "El objetivo se eliminará. Sus tareas y hábitos seguirán existiendo sin objetivo asociado. ¿Continuar?",
      )
    )
      return;
    const remaining = siblings.filter((project) => project.id !== existing.id);
    const redistribute =
      remaining.length > 0 &&
      window.confirm(
        "¿Redistribuir equitativamente el peso entre los objetivos restantes?",
      );
    await db.transaction("rw", [db.projects, db.tasks, db.habits], async () => {
      await db.tasks
        .where("projectId")
        .equals(existing.id)
        .modify({ projectId: undefined });
      await db.habits
        .where("projectId")
        .equals(existing.id)
        .modify({ projectId: undefined });
      await db.projects.delete(existing.id);
      if (redistribute) {
        const weights = equalWeights(remaining.length);
        await Promise.all(
          remaining.map((project, index) =>
            db.projects.update(project.id, { weight: weights[index] }),
          ),
        );
      }
    });
    onClose();
  };
  return (
    <Modal onClose={onClose}>
      <form
        onSubmit={async (event) => {
          event.preventDefault();
          const distribution = [
            ...siblings.filter((project) => project.id !== existing?.id),
            { weight: draft.weight },
          ];
          if (!validWeights(distribution)) {
            window.alert("La suma de los pesos del área debe ser 100 %.");
            return;
          }
          await db.projects.put({
            id: existing?.id ?? createId(),
            areaId,
            ...draft,
            reason: draft.reason.trim() || undefined,
            name: draft.name.trim(),
            measurableResult: draft.measurableResult.trim(),
            completionCriteria: draft.completionCriteria.trim(),
            completed: existing?.completed ?? false,
            completedAt: existing?.completedAt,
            originalEndDate: existing?.originalEndDate ?? draft.endDate,
            archived: false,
            createdAt: existing?.createdAt ?? new Date().toISOString(),
          });
          onClose();
        }}
      >
        <h2>{existing ? "Editar objetivo" : "Nuevo objetivo"}</h2>
        <p>
          El progreso suma el peso de los objetivos completados. La distribución
          total del área debe ser 100 %.
        </p>
        <button
          type="button"
          className="ghost fit"
          onClick={() => {
            if (!window.confirm("¿Redistribuir equitativamente los pesos?"))
              return;
            const all = siblings.filter(
              (project) => project.id !== existing?.id,
            );
            const weights = equalWeights(all.length + 1);
            void Promise.all(
              all.map((project, index) =>
                db.projects.update(project.id, { weight: weights[index] }),
              ),
            );
            setDraft((current) => ({
              ...current,
              weight: weights[weights.length - 1],
            }));
          }}
        >
          Redistribuir equitativamente
        </button>
        <div className="form-grid">
          <label>
            Nombre
            <input
              required
              autoFocus
              value={draft.name}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  name: event.target.value,
                }))
              }
            />
          </label>
          <label>
            Fecha límite
            <input
              required
              type="date"
              value={draft.endDate}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  endDate: event.target.value,
                }))
              }
            />
          </label>
          <label>
            Peso (%)
            <input
              required
              type="number"
              min="0"
              max="100"
              step="0.01"
              value={draft.weight}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  weight: Number(event.target.value),
                }))
              }
            />
          </label>
          <label>
            Resultado medible
            <input
              required
              value={draft.measurableResult}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  measurableResult: event.target.value,
                }))
              }
            />
          </label>
          <label>
            Criterio de cumplimiento
            <input
              required
              value={draft.completionCriteria}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  completionCriteria: event.target.value,
                }))
              }
            />
          </label>
          <label className="full">
            Motivo opcional
            <input
              value={draft.reason}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  reason: event.target.value,
                }))
              }
            />
          </label>
        </div>
        <footer>
          {existing && (
            <>
              <button
                type="button"
                className="ghost"
                onClick={async () => {
                  await db.projects.update(existing.id, { archived: true });
                  onClose();
                }}
              >
                <Archive /> Archivar
              </button>
              <button
                type="button"
                className="danger-button"
                onClick={() => void remove()}
              >
                <Trash2 /> Eliminar
              </button>
            </>
          )}
          <span className="footer-spacer" />
          <button type="button" className="ghost" onClick={onClose}>
            Cancelar
          </button>
          <button className="primary">Guardar</button>
        </footer>
      </form>
    </Modal>
  );
}

function HabitDialog({
  areas,
  projects,
  existing,
  onClose,
}: {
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
  const remove = async () => {
    if (
      !existing ||
      !window.confirm("Se eliminará el hábito y todo su historial. ¿Continuar?")
    )
      return;
    await db.transaction("rw", [db.habits, db.habitLogs], async () => {
      await db.habitLogs.where("habitId").equals(existing.id).delete();
      await db.habits.delete(existing.id);
    });
    onClose();
  };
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
            daysOfWeek:
              frequency === "weekdays"
                ? (existing?.daysOfWeek ?? [1, 2, 3, 4, 5])
                : undefined,
            archived: false,
            createdAt: existing?.createdAt ?? new Date().toISOString(),
          });
          onClose();
        }}
      >
        <h2>{existing ? "Editar hábito" : "Nuevo hábito"}</h2>
        <label>
          Nombre
          <input
            required
            autoFocus
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        <label>
          Área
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
                {area.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Objetivo relacionado
          <select
            value={projectId}
            onChange={(event) => setProjectId(event.target.value)}
          >
            <option value="">Ninguno</option>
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
          Frecuencia
          <select
            value={frequency}
            onChange={(event) =>
              setFrequency(event.target.value as Habit["frequency"])
            }
          >
            <option value="daily">Todos los días</option>
            <option value="weekdays">Días hábiles</option>
            <option value="weekly-count">Cantidad semanal</option>
          </select>
        </label>
        {frequency === "weekly-count" && (
          <label>
            Veces por semana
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
            <>
              <button
                type="button"
                className="ghost"
                onClick={async () => {
                  await db.habits.update(existing.id, { archived: true });
                  onClose();
                }}
              >
                <Archive /> Archivar
              </button>
              <button
                type="button"
                className="danger-button"
                onClick={() => void remove()}
              >
                <Trash2 /> Eliminar
              </button>
            </>
          )}
          <span className="footer-spacer" />
          <button type="button" className="ghost" onClick={onClose}>
            Cancelar
          </button>
          <button className="primary">Guardar</button>
        </footer>
      </form>
    </Modal>
  );
}

function TaskDialog({
  areas,
  projects,
  existing,
  onClose,
}: {
  areas: Area[];
  projects: Project[];
  existing?: Task;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(existing?.title ?? "");
  const [areaId, setAreaId] = useState(existing?.areaId ?? "");
  const [projectId, setProjectId] = useState(existing?.projectId ?? "");
  const [scheduledDate, setScheduledDate] = useState(
    existing?.scheduledDate ?? "",
  );
  const [scheduledTime, setScheduledTime] = useState(
    existing?.scheduledTime ?? "",
  );
  const [dueDate, setDueDate] = useState(existing?.dueDate ?? "");
  return (
    <Modal onClose={onClose}>
      <form
        onSubmit={async (event) => {
          event.preventDefault();
          const value = {
            id: existing?.id ?? createId(),
            title: title.trim(),
            areaId: areaId || undefined,
            projectId: projectId || undefined,
            scheduledDate: scheduledDate || undefined,
            scheduledTime: scheduledTime || undefined,
            dueDate: dueDate || undefined,
            reminderAt: existing?.reminderAt,
            completed: existing?.completed ?? false,
            completedAt: existing?.completedAt,
            createdAt: existing?.createdAt ?? new Date().toISOString(),
            quarterId: scheduledDate
              ? quarterFor(new Date(`${scheduledDate}T12:00:00`)).id
              : undefined,
          };
          await db.tasks.put(value);
          onClose();
        }}
      >
        <h2>{existing ? "Editar tarea" : "Nueva tarea"}</h2>
        <label>
          Título
          <input
            required
            autoFocus
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
        </label>
        <label>
          Área
          <select
            value={areaId}
            onChange={(event) => {
              setAreaId(event.target.value);
              setProjectId("");
            }}
          >
            <option value="">Sin área</option>
            {areas.map((area) => (
              <option key={area.id} value={area.id}>
                {area.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Objetivo
          <select
            value={projectId}
            onChange={(event) => setProjectId(event.target.value)}
          >
            <option value="">Ninguno</option>
            {projects
              .filter((project) => project.areaId === areaId)
              .map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
          </select>
        </label>
        <div className="form-grid">
          <label>
            Fecha de ejecución
            <input
              type="date"
              value={scheduledDate}
              onChange={(event) => setScheduledDate(event.target.value)}
            />
          </label>
          <label>
            Horario opcional
            <input
              type="time"
              value={scheduledTime}
              onChange={(event) => setScheduledTime(event.target.value)}
            />
          </label>
          <label>
            Fecha límite opcional
            <input
              type="date"
              value={dueDate}
              onChange={(event) => setDueDate(event.target.value)}
            />
          </label>
        </div>
        <footer>
          {existing && (
            <button
              type="button"
              className="danger-button"
              onClick={() =>
                window.confirm("¿Eliminar esta tarea?") &&
                void db.tasks.delete(existing.id).then(onClose)
              }
            >
              Eliminar
            </button>
          )}
          <span className="footer-spacer" />
          <button type="button" className="ghost" onClick={onClose}>
            Cancelar
          </button>
          <button className="primary">Guardar tarea</button>
        </footer>
      </form>
    </Modal>
  );
}

function EventDialog({
  existing,
  onClose,
}: {
  existing?: CalendarEvent;
  onClose: () => void;
}) {
  const [event, setEvent] = useState<EventDraft>(
    existing ? stripEvent(existing) : newDraftEvent(),
  );
  if (existing?.source === "google")
    return (
      <Modal onClose={onClose}>
        <div className="panel">
          <h2>{existing.title}</h2>
          <p>Este evento proviene de Google y es de solo lectura.</p>
          <a
            className="primary fit"
            href={existing.remoteUrl ?? "https://calendar.google.com/"}
            target="_blank"
            rel="noreferrer"
          >
            Abrir en Google Calendar
          </a>
        </div>
      </Modal>
    );
  return (
    <Modal onClose={onClose}>
      <form
        onSubmit={async (submit) => {
          submit.preventDefault();
          const now = new Date().toISOString();
          if (existing) {
            const saved = { ...existing, ...event, updatedAt: now };
            await db.calendarEvents.put(saved);
          } else {
            const saved = {
              ...event,
              id: createId(),
              createdAt: now,
              updatedAt: now,
            };
            await db.calendarEvents.add({ ...saved, source: "local" });
          }
          onClose();
        }}
      >
        <h2>{existing ? "Editar evento" : "Nuevo evento"}</h2>
        <EventFields
          event={event}
          onChange={(patch) =>
            setEvent((current) => ({ ...current, ...patch }))
          }
        />
        <footer>
          {existing && (
            <button
              type="button"
              className="danger-button"
              onClick={async () => {
                await db.calendarEvents.delete(existing.id);
                onClose();
              }}
            >
              Eliminar
            </button>
          )}
          <span className="footer-spacer" />
          <button type="button" className="ghost" onClick={onClose}>
            Cancelar
          </button>
          <button className="primary">Guardar evento</button>
        </footer>
      </form>
    </Modal>
  );
}

function EventFields({
  event,
  onChange,
  onRemove,
}: {
  event: Omit<CalendarEvent, "id" | "createdAt" | "updatedAt">;
  onChange: (patch: Partial<typeof event>) => void;
  onRemove?: () => void;
}) {
  return (
    <article className="event-form">
      <label className="full">
        Título
        <input
          required
          value={event.title}
          onChange={(change) => onChange({ title: change.target.value })}
        />
      </label>
      <label className="toggle-line">
        <input
          type="checkbox"
          checked={event.allDay}
          onChange={(change) => onChange({ allDay: change.target.checked })}
        />{" "}
        Todo el día
      </label>
      <div className="form-grid">
        <label>
          Inicio
          <input
            type="datetime-local"
            value={event.startsAt.slice(0, 16)}
            onChange={(change) => onChange({ startsAt: change.target.value })}
          />
        </label>
        <label>
          Final
          <input
            type="datetime-local"
            value={event.endsAt.slice(0, 16)}
            onChange={(change) => onChange({ endsAt: change.target.value })}
          />
        </label>
        <label>
          Repetición
          <select
            value={event.recurrence ?? ""}
            onChange={(change) =>
              onChange({ recurrence: change.target.value || undefined })
            }
          >
            <option value="">No se repite</option>
            <option value="daily">Todos los días</option>
            <option value="weekly">Todas las semanas</option>
            <option value="monthly">Todos los meses</option>
          </select>
        </label>
        <label>
          Ubicación
          <input
            value={event.location ?? ""}
            onChange={(change) => onChange({ location: change.target.value })}
          />
        </label>
        <label>
          Zona horaria
          <input
            value={event.timezone}
            onChange={(change) => onChange({ timezone: change.target.value })}
          />
        </label>
        <label>
          Notificación
          <select
            value={event.notificationMinutes ?? 10}
            onChange={(change) =>
              onChange({ notificationMinutes: Number(change.target.value) })
            }
          >
            <option value="0">Al comenzar</option>
            <option value="10">10 minutos antes</option>
            <option value="30">30 minutos antes</option>
            <option value="60">1 hora antes</option>
          </select>
        </label>
        <label>
          Color
          <input
            type="color"
            value={event.color}
            onChange={(change) => onChange({ color: change.target.value })}
          />
        </label>
        <label>
          Adjunto
          <input
            type="file"
            onChange={(change) =>
              onChange({ attachmentName: change.target.files?.[0]?.name })
            }
          />
        </label>
        <label className="full">
          Descripción
          <textarea
            value={event.description ?? ""}
            onChange={(change) =>
              onChange({ description: change.target.value })
            }
          />
        </label>
      </div>
      {onRemove && (
        <button className="text-button" onClick={onRemove}>
          Eliminar evento
        </button>
      )}
    </article>
  );
}

function TaskRow({ task }: { task: Task }) {
  return (
    <div className={task.completed ? "task-row completed" : "task-row"}>
      <button
        className="check-button"
        disabled={task.source === "google"}
        aria-label={
          task.source === "google" ? "Google read-only task" : undefined
        }
        onClick={() =>
          task.source !== "google" &&
          void db.tasks.update(task.id, {
            completed: !task.completed,
            completedAt: !task.completed ? new Date().toISOString() : undefined,
          })
        }
      >
        {task.completed && <Check />}
      </button>
      <div>
        <strong>{task.title}</strong>
        <small>{task.dueDate ? formatDate(task.dueDate) : "Sin fecha"}</small>
        {task.source === "google" && (
          <small className="source-badge">Google</small>
        )}
      </div>
    </div>
  );
}
function HabitButton({
  habit,
  area,
  project,
  date,
  done,
}: {
  habit: Habit;
  area?: Area;
  project?: Project;
  date: string;
  done: boolean;
}) {
  return (
    <button
      className={done ? "habit-row done" : "habit-row"}
      onClick={() =>
        void db.habitLogs.put({
          id: `${habit.id}-${date}`,
          habitId: habit.id,
          date,
          completed: !done,
        })
      }
    >
      <span>{done ? <Check /> : <Flame />}</span>
      <div>
        <strong>{habit.name}</strong>
        <small>
          {area?.name}
          {project ? ` · ${project.name}` : ""}
        </small>
      </div>
    </button>
  );
}
function AreaTabs({
  areas,
  active,
  onChange,
}: {
  areas: DraftArea[];
  active: number;
  onChange: (index: number) => void;
}) {
  return (
    <div className="filter-row">
      {areas.map((area, index) => (
        <button
          className={active === index ? "active" : ""}
          key={area.id}
          onClick={() => onChange(index)}
        >
          {area.name || `Área ${index + 1}`}
        </button>
      ))}
    </div>
  );
}
function SetupSection({
  eyebrow,
  title,
  copy,
  children,
}: {
  eyebrow: string;
  title: string;
  copy: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <p className="eyebrow">{eyebrow}</p>
      <h1>{title}</h1>
      <p>{copy}</p>
      {children}
    </section>
  );
}
function Nav({
  tab,
  current,
  set,
  icon,
  label,
}: {
  tab: Tab;
  current: Tab;
  set: (tab: Tab) => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      className={tab === current ? "nav-button active" : "nav-button"}
      onClick={() => set(tab)}
    >
      {icon}
      {label}
    </button>
  );
}
function PageTitle({
  eyebrow,
  title,
  subtitle,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
}) {
  return (
    <header className="page-header">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
    </header>
  );
}
function Empty({ title }: { title: string }) {
  return (
    <div className="empty">
      <Inbox />
      <p>{title}</p>
    </div>
  );
}
function Metric({ value, label }: { value: string; label: string }) {
  return (
    <article className="metric-card">
      <strong>{value}</strong>
      <span>{label}</span>
    </article>
  );
}
function StatsCard({
  title,
  rows,
}: {
  title: string;
  rows: [string, string | number][];
}) {
  return (
    <article className="panel">
      <h2>{title}</h2>
      {rows.map(([label, value]) => (
        <div className="stat-row" key={label}>
          <span>{label}</span>
          <strong>{value}</strong>
        </div>
      ))}
    </article>
  );
}
function ThemeButton({
  value,
  current,
  icon,
}: {
  value: Theme;
  current: Theme;
  icon: React.ReactNode;
}) {
  return (
    <button
      className={current === value ? "active" : ""}
      onClick={() => void updateProfile({ theme: value })}
    >
      {icon}
      {value === "light" ? "Claro" : value === "dark" ? "Oscuro" : "Sistema"}
    </button>
  );
}
function Modal({
  onClose,
  children,
}: {
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <section
        className="dialog"
        onMouseDown={(event) => event.stopPropagation()}
      >
        {children}
      </section>
    </div>
  );
}

function MiniMonth({
  year,
  month,
  events,
}: {
  year: number;
  month: number;
  events: CalendarEvent[];
}) {
  const first = new Date(year, month, 1);
  const days = new Date(year, month + 1, 0).getDate();
  const offset = (first.getDay() + 6) % 7;
  return (
    <article className="mini-month">
      <strong>
        {new Intl.DateTimeFormat("es", { month: "long" }).format(first)}
      </strong>
      <div>
        {["L", "M", "X", "J", "V", "S", "D"].map((day) => (
          <small key={day}>{day}</small>
        ))}
        {Array.from({ length: offset }, (_, index) => (
          <span key={`x${index}`} />
        ))}
        {Array.from({ length: days }, (_, index) => {
          const key = localDate(new Date(year, month, index + 1));
          return (
            <span
              className={
                events.some((event) => event.startsAt.slice(0, 10) === key)
                  ? "has-event"
                  : ""
              }
              key={key}
            >
              {index + 1}
            </span>
          );
        })}
      </div>
    </article>
  );
}
function MonthGrid({
  anchor,
  events,
  onEdit,
}: {
  anchor: Date;
  events: CalendarEvent[];
  onEdit: (event: CalendarEvent) => void;
}) {
  const first = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
  const offset = (first.getDay() + 6) % 7;
  const cells = Array.from(
    { length: 42 },
    (_, index) =>
      new Date(anchor.getFullYear(), anchor.getMonth(), index - offset + 1),
  );
  return (
    <div className="month-grid">
      {["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map((day) => (
        <strong key={day}>{day}</strong>
      ))}
      {cells.map((day) => {
        const key = localDate(day);
        return (
          <article
            className={day.getMonth() === anchor.getMonth() ? "" : "muted"}
            key={key}
          >
            <span>{day.getDate()}</span>
            {events
              .filter((event) => event.startsAt.slice(0, 10) === key)
              .slice(0, 3)
              .map((event) => (
                <small
                  key={event.id}
                  onClick={() => onEdit(event)}
                  style={{ borderColor: event.color }}
                >
                  {event.title}
                </small>
              ))}
          </article>
        );
      })}
    </div>
  );
}

function newDraftEvent(): Omit<
  CalendarEvent,
  "id" | "createdAt" | "updatedAt"
> {
  const start = new Date();
  start.setMinutes(0, 0, 0);
  start.setHours(start.getHours() + 1);
  const end = new Date(start);
  end.setHours(end.getHours() + 1);
  return {
    title: "",
    startsAt: localInput(start),
    endsAt: localInput(end),
    allDay: false,
    color: "#c7a75a",
    notificationMinutes: 10,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  };
}
function stripEvent(event: CalendarEvent): EventDraft {
  return {
    title: event.title,
    startsAt: event.startsAt,
    endsAt: event.endsAt,
    allDay: event.allDay,
    recurrence: event.recurrence,
    location: event.location,
    description: event.description,
    attachmentName: event.attachmentName,
    color: event.color,
    notificationMinutes: event.notificationMinutes,
    timezone: event.timezone,
  };
}
function localInput(date: Date) {
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}
function formatDate(value: string) {
  return new Intl.DateTimeFormat("es-AR", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(`${value.slice(0, 10)}T12:00:00`));
}
function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("es-AR", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}
function formatDateLocale(value: string, language: Profile["language"]) {
  return new Intl.DateTimeFormat(language === "es" ? "es-AR" : "en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(value.length === 10 ? `${value}T12:00:00` : value));
}
function formatNumber(value: number, language: Profile["language"]) {
  return new Intl.NumberFormat(language === "es" ? "es-AR" : "en-US", {
    maximumFractionDigits: 2,
  }).format(value);
}
function formatPercent(value: number, language: Profile["language"]) {
  return `${formatNumber(value, language)}%`;
}
function formatSigned(value: number, language: Profile["language"]) {
  return `${value >= 0 ? "+" : ""}${formatPercent(value, language)}`;
}
function statusLabel(
  status: ReturnType<typeof areaStatus>,
  language: Profile["language"],
) {
  const labels = {
    es: {
      ahead: "Adelantado",
      "on-track": "En orden",
      "at-risk": "En riesgo",
      completed: "Cumplido",
    },
    en: {
      ahead: "Ahead",
      "on-track": "On track",
      "at-risk": "At risk",
      completed: "Completed",
    },
  };
  return labels[language][status];
}
function time(value: string) {
  return new Intl.DateTimeFormat("es-AR", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}
function daysUntil(value: string) {
  return Math.max(
    0,
    Math.ceil(
      (new Date(`${value}T23:59:59`).getTime() - Date.now()) / 86400000,
    ),
  );
}
function dateSort(a: Task, b: Task) {
  return (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999");
}
function calendarTitle(date: Date, mode: CalendarViewMode) {
  return mode === "year"
    ? String(date.getFullYear())
    : new Intl.DateTimeFormat("es", { month: "long", year: "numeric" }).format(
        date,
      );
}
function habitRate(
  habits: Habit[],
  logs: { habitId: string; completed: boolean }[],
) {
  if (!habits.length) return 0;
  const related = logs.filter((log) =>
    habits.some((habit) => habit.id === log.habitId),
  );
  return related.length
    ? Math.round(
        (related.filter((log) => log.completed).length / related.length) * 100,
      )
    : 0;
}
function bestHabitStreak(
  habits: Habit[],
  logs: { habitId: string; date: string; completed: boolean }[],
) {
  const dates = [
    ...new Set(
      logs
        .filter(
          (log) =>
            log.completed && habits.some((habit) => habit.id === log.habitId),
        )
        .map((log) => log.date),
    ),
  ].sort();
  let best = 0;
  let run = 0;
  let previous = "";
  for (const date of dates) {
    const expected = previous ? new Date(`${previous}T12:00:00`) : undefined;
    expected?.setDate(expected.getDate() + 1);
    run = expected && localDate(expected) === date ? run + 1 : 1;
    best = Math.max(best, run);
    previous = date;
  }
  return best;
}
async function updateProfile(patch: Partial<Profile>) {
  await db.profiles.update(PROFILE_ID, patch);
}
async function exportWorkbook() {
  const [
    areas,
    projects,
    tasks,
    habits,
    logs,
    events,
    lifeRatings,
    exercise,
    sleep,
    nutrition,
    wellbeing,
    finances,
    budgets,
    financialGoals,
  ] = await Promise.all([
    db.areas.toArray(),
    db.projects.toArray(),
    db.tasks.toArray(),
    db.habits.toArray(),
    db.habitLogs.toArray(),
    db.calendarEvents.toArray(),
    db.monthlyAreaRatings.toArray(),
    db.exerciseSessions.toArray(),
    db.sleepLogs.toArray(),
    db.nutritionLogs.toArray(),
    db.wellbeingLogs.toArray(),
    db.financialTransactions.toArray(),
    db.budgets.toArray(),
    db.financialGoals.toArray(),
  ]);
  const sheets = {
    Areas: areas,
    Goals: projects,
    Tasks: tasks,
    Habits: habits,
    HabitLogs: logs,
    Calendar: events,
    LifeWheel: lifeRatings,
    Exercise: exercise,
    Sleep: sleep,
    Nutrition: nutrition,
    Wellbeing: wellbeing,
    Finances: finances,
    Budgets: budgets,
    FinancialGoals: financialGoals,
  };
  const html = `<html><head><meta charset="utf-8"></head><body>${Object.entries(
    sheets,
  )
    .map(
      ([name, rows]) =>
        `<table><tr><th colspan="99">${name}</th></tr>${
          rows.length
            ? `<tr>${Object.keys(rows[0])
                .map((key) => `<th>${key}</th>`)
                .join("")}</tr>${rows
                .map(
                  (row) =>
                    `<tr>${Object.values(row)
                      .map((value) => `<td>${String(value ?? "")}</td>`)
                      .join("")}</tr>`,
                )
                .join("")}`
            : "<tr><td>Sin datos</td></tr>"
        }</table><br/>`,
    )
    .join("")}</body></html>`;
  const blob = new Blob([html], { type: "application/vnd.ms-excel" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `productivity-${localDate(new Date())}.xls`;
  link.click();
  URL.revokeObjectURL(link.href);
}
