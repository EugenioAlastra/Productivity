const copy = {
  es: {
    today: 'Hoy', calendar: 'Calendario', goals: 'Objetivos', habits: 'Hábitos', progress: 'Progreso', settings: 'Configuración',
    nextAction: 'Próxima acción', start: 'Comenzar', tasks: 'Tareas del día', agenda: 'Agenda inmediata', noTasks: 'Tu día está despejado.',
    addTask: 'Nueva tarea', addHabit: 'Nuevo hábito', focus: 'Concentración', inbox: 'Bandeja de entrada', complete: 'Completar',
    taskList: 'Tareas', finance: 'Finanzas', lifeWheel: 'Rueda de la vida', more: 'Más', voiceTransaction: 'Registrar por voz',
  },
  en: {
    today: 'Today', calendar: 'Calendar', goals: 'Goals', habits: 'Habits', progress: 'Progress', settings: 'Settings',
    nextAction: 'Next action', start: 'Start', tasks: "Today's tasks", agenda: 'Upcoming schedule', noTasks: 'Your day is clear.',
    addTask: 'New task', addHabit: 'New habit', focus: 'Focus', inbox: 'Inbox', complete: 'Complete',
    taskList: 'Tasks', finance: 'Finance', lifeWheel: 'Wheel of life', more: 'More', voiceTransaction: 'Register by voice',
  }
} as const;

export type Locale = keyof typeof copy;
export const t = (locale: Locale, key: keyof typeof copy.es) => copy[locale][key];
