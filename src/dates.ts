const monthLong = new Intl.DateTimeFormat("en-US", { month: "long" });
const monthShort = new Intl.DateTimeFormat("en-US", { month: "short" });
const weekdayShort = new Intl.DateTimeFormat("en-US", { weekday: "short" });
const weekdayLong = new Intl.DateTimeFormat("en-US", { weekday: "long" });

export const WEEKDAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function todayISO(): string {
  return toISO(new Date());
}

export function toISO(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function parseISO(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

export function isValidDate(iso: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  return toISO(parseISO(iso)) === iso;
}

export function addDaysISO(iso: string, days: number): string {
  const date = parseISO(iso);
  date.setDate(date.getDate() + days);
  return toISO(date);
}

export function addMonthsISO(iso: string, count: number): string {
  const date = parseISO(iso);
  const day = date.getDate();
  const next = new Date(date.getFullYear(), date.getMonth() + count, 1);
  const last = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate();
  next.setDate(Math.min(day, last));
  return toISO(next);
}

export function startOfMonthISO(iso: string): string {
  return `${iso.slice(0, 7)}-01`;
}

export function startOfWeekISO(iso: string): string {
  const date = parseISO(iso);
  const day = date.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  date.setDate(date.getDate() + diff);
  return toISO(date);
}

export function weekISOs(focus: string): string[] {
  const start = startOfWeekISO(focus);
  return Array.from({ length: 7 }, (_, index) => addDaysISO(start, index));
}

export function monthGridISOs(focus: string): string[] {
  const start = startOfWeekISO(startOfMonthISO(focus));
  return Array.from({ length: 42 }, (_, index) => addDaysISO(start, index));
}

export function isSameMonth(iso: string, monthISO: string): boolean {
  return iso.slice(0, 7) === monthISO.slice(0, 7);
}

export function isWeekend(iso: string): boolean {
  const day = parseISO(iso).getDay();
  return day === 0 || day === 6;
}

export function dayNumber(iso: string): number {
  return parseISO(iso).getDate();
}

export function weekdayLabel(iso: string): string {
  return weekdayShort.format(parseISO(iso));
}

export function formatMonthShort(iso: string): string {
  return monthShort.format(parseISO(iso));
}

export function formatMonthYear(iso: string): string {
  const date = parseISO(iso);
  return `${monthLong.format(date)} ${date.getFullYear()}`;
}

export function formatDayTitle(iso: string): string {
  const date = parseISO(iso);
  return `${weekdayLong.format(date)}, ${monthLong.format(date)} ${date.getDate()}, ${date.getFullYear()}`;
}

export function formatShort(iso: string): string {
  const date = parseISO(iso);
  return `${weekdayShort.format(date)}, ${monthShort.format(date)} ${date.getDate()}`;
}

export function formatWeekTitle(focus: string): string {
  const days = weekISOs(focus);
  const start = parseISO(days[0]);
  const end = parseISO(days[6]);
  if (start.getFullYear() === end.getFullYear() && start.getMonth() === end.getMonth()) {
    return `${monthLong.format(start)} ${start.getDate()} – ${end.getDate()}, ${start.getFullYear()}`;
  }
  if (start.getFullYear() === end.getFullYear()) {
    return `${monthShort.format(start)} ${start.getDate()} – ${monthShort.format(end)} ${end.getDate()}, ${start.getFullYear()}`;
  }
  return `${monthShort.format(start)} ${start.getDate()}, ${start.getFullYear()} – ${monthShort.format(end)} ${end.getDate()}, ${end.getFullYear()}`;
}
