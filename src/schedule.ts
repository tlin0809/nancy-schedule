import type { Draft, Lesson, RepeatMode } from "./types";
import { addDaysISO } from "./dates";
import { DAY_LAST_END, formatRange, toMinutes } from "./time";

const REPEAT_SPAN_DAYS = 49;

export function compareLessons(a: Lesson, b: Lesson): number {
  const byStart = a.start.localeCompare(b.start);
  if (byStart !== 0) return byStart;
  const byEnd = a.end.localeCompare(b.end);
  if (byEnd !== 0) return byEnd;
  return formatStudents(a.students).localeCompare(formatStudents(b.students), undefined, { sensitivity: "base" });
}

export function lessonsOn(lessons: Lesson[], iso: string): Lesson[] {
  return lessons.filter((lesson) => lesson.date === iso).sort(compareLessons);
}

export interface LessonPlacement {
  start: number;
  minutes: number;
  lane: number;
  lanes: number;
}

export function placeLessons(lessons: Lesson[]): Map<string, LessonPlacement> {
  const items = lessons
    .map((lesson) => ({
      id: lesson.id,
      start: toMinutes(lesson.start),
      end: toMinutes(lesson.end),
    }))
    .sort((a, b) => a.start - b.start || a.end - b.end || a.id.localeCompare(b.id));
  const placed = new Map<string, LessonPlacement>();
  let cluster: typeof items = [];
  let clusterEnd = -1;

  function flush() {
    const laneEnds: number[] = [];
    const assigned: { id: string; start: number; end: number; lane: number }[] = [];
    for (const item of cluster) {
      let lane = laneEnds.findIndex((end) => end <= item.start);
      if (lane < 0) {
        lane = laneEnds.length;
        laneEnds.push(item.end);
      } else {
        laneEnds[lane] = item.end;
      }
      assigned.push({ id: item.id, start: item.start, end: item.end, lane });
    }
    for (const item of assigned) {
      placed.set(item.id, {
        start: item.start,
        minutes: Math.max(item.end - item.start, 15),
        lane: item.lane,
        lanes: Math.max(laneEnds.length, 1),
      });
    }
    cluster = [];
    clusterEnd = -1;
  }

  for (const item of items) {
    if (cluster.length > 0 && item.start >= clusterEnd) flush();
    cluster.push(item);
    clusterEnd = Math.max(clusterEnd, item.end);
  }
  if (cluster.length > 0) flush();
  return placed;
}

export function formatStudents(students: readonly string[]): string {
  return students.join(", ");
}

export function parseStudentNames(value: string): string[] {
  return value
    .split(/[,，、]/)
    .map((part) => part.trim().replace(/\s+/g, " "))
    .filter(Boolean);
}

export function canonicalNames(known: readonly string[], incoming: readonly string[]): string[] {
  const result: string[] = [];
  const pool = [...known];
  for (const name of incoming) {
    const canon = canonicalName(pool, name);
    if (!canon) continue;
    if (result.some((item) => item.toLowerCase() === canon.toLowerCase())) continue;
    result.push(canon);
    pool.push(canon);
  }
  return result;
}

export function lessonLabel(lesson: Pick<Lesson, "start" | "end" | "students" | "subject">): string {
  return `${formatRange(lesson.start, lesson.end)} | ${formatStudents(lesson.students)} | ${lesson.subject}`;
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
