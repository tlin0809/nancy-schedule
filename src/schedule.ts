import type { Draft, Lesson, RepeatMode } from "./types";
import { addDaysISO } from "./dates";
import { DAY_LAST_END, formatRange, toMinutes } from "./time";

const REPEAT_SPAN_DAYS = 49;

export function compareLessons(a: Lesson, b: Lesson): number {
  const byStart = a.start.localeCompare(b.start);
  if (byStart !== 0) return byStart;
  const byEnd = a.end.localeCompare(b.end);
  if (byEnd !== 0) return byEnd;
  return a.student.localeCompare(b.student, undefined, { sensitivity: "base" });
}

export function lessonsOn(lessons: Lesson[], iso: string): Lesson[] {
  return lessons.filter((lesson) => lesson.date === iso).sort(compareLessons);
}

export function lessonLabel(lesson: Pick<Lesson, "start" | "end" | "student" | "subject">): string {
  return `${formatRange(lesson.start, lesson.end)} | ${lesson.student} | ${lesson.subject}`;
}

export function overlaps(draft: Pick<Draft, "date" | "start" | "end">, lesson: Lesson, ignoreId?: string): boolean {
  if (lesson.id === ignoreId || lesson.date !== draft.date) return false;
  return toMinutes(draft.start) < toMinutes(lesson.end) && toMinutes(lesson.start) < toMinutes(draft.end);
}

export function shiftLesson(lesson: Lesson, newStart: string): Lesson | null {
  const duration = toMinutes(lesson.end) - toMinutes(lesson.start);
  if (duration <= 0) return null;
  const start = toMinutes(newStart);
  const end = start + duration;
  if (end > DAY_LAST_END) return null;
  return { ...lesson, start: newStart, end: minutesToTime(end) };
}

function minutesToTime(total: number): string {
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

export function repeatDates(start: string, repeat: RepeatMode): string[] {
  if (repeat === "never") return [start];
  const step = repeat === "1" ? 7 : 14;
  const last = addDaysISO(start, REPEAT_SPAN_DAYS);
  const dates: string[] = [];
  for (let date = start; date <= last; date = addDaysISO(date, step)) dates.push(date);
  return dates;
}

export function canonicalName(existing: string[], name: string): string {
  const trimmed = name.trim().replace(/\s+/g, " ");
  const found = existing.find((item) => item.toLowerCase() === trimmed.toLowerCase());
  return found ?? trimmed;
}
