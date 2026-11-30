export const DAY_START = 7 * 60;
export const DAY_LAST_START = 22 * 60;
export const DAY_LAST_END = 23 * 60;
export const SLOT_MINUTES = 30;

export function isValidTime(value: string): boolean {
  if (!/^\d{2}:\d{2}$/.test(value)) return false;
  const [hours, minutes] = value.split(":").map(Number);
  return hours >= 0 && hours <= 23 && minutes >= 0 && minutes <= 59;
}

export function toMinutes(hhmm: string): number {
  const [hours, minutes] = hhmm.split(":").map(Number);
  return hours * 60 + minutes;
}

export function fromMinutes(total: number): string {
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

export function formatRange(start: string, end: string): string {
  const startMinutes = toMinutes(start);
  const endMinutes = toMinutes(end);
  const startPeriod = startMinutes >= 12 * 60 ? "pm" : "am";
  const endPeriod = endMinutes >= 12 * 60 ? "pm" : "am";
  const clock = (minutes: number) => {
    const hours24 = Math.floor(minutes / 60);
    const mins = minutes % 60;
    const hours12 = hours24 % 12 || 12;
    return `${hours12}:${String(mins).padStart(2, "0")}`;
  };
  if (startPeriod === endPeriod) {
    return `${clock(startMinutes)} - ${clock(endMinutes)}${endPeriod}`;
  }
  return `${clock(startMinutes)}${startPeriod} - ${clock(endMinutes)}${endPeriod}`;
}

export function formatTimeLabel(hhmm: string): string {
  const minutes = toMinutes(hhmm);
  const hours24 = Math.floor(minutes / 60);
  const mins = minutes % 60;
  const period = hours24 >= 12 ? "PM" : "AM";
  const hours12 = hours24 % 12 || 12;
  return `${hours12}:${String(mins).padStart(2, "0")} ${period}`;
}

export function formatDuration(minutes: number): string {
  if (minutes % 60 === 0) {
    const hours = minutes / 60;
    return hours === 1 ? "1 hour" : `${hours} hours`;
  }
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${hours} hr ${mins} min`;
}

export function timeChoices(from: number, toInclusive: number, step = 15): string[] {
  const choices: string[] = [];
  for (let minutes = from; minutes <= toInclusive; minutes += step) {
    choices.push(fromMinutes(minutes));
  }
  return choices;
}

export function floorToSlot(hhmm: string, step = SLOT_MINUTES): string {
  const minutes = Math.floor(toMinutes(hhmm) / step) * step;
  return fromMinutes(minutes);
}

export function buildSlots(starts: string[], ends: string[] = []): string[] {
  let first = DAY_START;
  let last = DAY_LAST_START;
  for (const start of starts) {
    const floored = Math.floor(toMinutes(start) / SLOT_MINUTES) * SLOT_MINUTES;
    first = Math.min(first, floored);
    last = Math.max(last, floored);
  }
  for (const end of ends) {
    const covered = Math.floor((toMinutes(end) - 1) / SLOT_MINUTES) * SLOT_MINUTES;
    last = Math.max(last, covered);
  }
  first = Math.max(0, first);
  last = Math.min(23 * 60, last);
  const slots: string[] = [];
  for (let minutes = first; minutes <= last; minutes += SLOT_MINUTES) {
    slots.push(fromMinutes(minutes));
  }
  return slots;
}
