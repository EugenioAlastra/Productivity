/** Last time the user ticked a habit: a new record is celebrated only when it was just earned. */
let lastHabitTouch = 0;

export function habitTouchedRecently(withinMs = 15_000) {
  return Date.now() - lastHabitTouch < withinMs;
}

/** Registers the tap and gives a short vibration when the habit gets completed. */
export function habitFeedback(completed: boolean, haptics: boolean) {
  lastHabitTouch = Date.now();
  if (haptics && completed && typeof navigator.vibrate === "function")
    navigator.vibrate(18);
}
