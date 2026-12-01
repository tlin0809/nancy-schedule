import { DEFAULT_SUBJECTS, type Lesson, type LocationMode, type RepeatMode, type Store } from "./types";
import { isValidDate } from "./dates";
import { canonicalNames, formatStudents, parseStudentNames } from "./schedule";
import { isValidTime, toMinutes } from "./time";

const KEY = "nancys-schedule-v1";
const RETIRED_SUBJECTS = ["music theory"];

function isRetiredSubject(name: string): boolean {
  return RETIRED_SUBJECTS.includes(name.trim().toLowerCase());
}

function emptyStore(): Store {
  return {
    version: 1,
    lessons: [],
    students: [],
    subjects: [...DEFAULT_SUBJECTS],
    lastSubject: null,
  };
}

function isLocation(value: unknown): value is LocationMode {
  return value === "在家" || value === "上門";
}

function repeatMode(value: unknown): RepeatMode {
  return value === "1" || value === "2" ? value : "never";
}

function seriesId(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function lessonStudents(raw: Record<string, unknown>): string[] {
  if (Array.isArray(raw.students)) {
    const listed = canonicalNames(
      [],
      raw.students
        .filter((item): item is string => typeof item === "string")
        .map((item) => item.trim().replace(/\s+/g, " "))
        .filter(Boolean),
    );
    if (listed.length > 0) return listed;
  }
  if (typeof raw.student === "string") return canonicalNames([], parseStudentNames(raw.student));
  return [];
}

function readLesson(value: unknown): Lesson | null {
  if (!value || typeof value !== "object") return null;
  const lesson = value as Record<string, unknown>;
  const students = lessonStudents(lesson);
  if (
    typeof lesson.id !== "string" ||
    lesson.id.length === 0 ||
    students.length === 0 ||
    typeof lesson.subject !== "string" ||
    lesson.subject.trim().length === 0 ||
    typeof lesson.date !== "string" ||
    !isValidDate(lesson.date) ||
    typeof lesson.start !== "string" ||
    !isValidTime(lesson.start) ||
    typeof lesson.end !== "string" ||
    !isValidTime(lesson.end) ||
    toMinutes(lesson.start) >= toMinutes(lesson.end) ||
    !isLocation(lesson.location)
  ) {
    return null;
  }
  return {
    id: lesson.id,
    students,
    subject: lesson.subject.trim().replace(/\s+/g, " "),
    date: lesson.date,
    start: lesson.start,
    end: lesson.end,
    location: lesson.location,
    repeat: repeatMode(lesson.repeat),
    seriesId: seriesId(lesson.seriesId),
  };
}

export function normalizeSubjects(list: string[]): string[] {
  const customs: string[] = [];
  for (const name of list) {
    const trimmed = name.trim().replace(/\s+/g, " ");
    if (!trimmed || isRetiredSubject(trimmed)) continue;
    const exists =
      DEFAULT_SUBJECTS.some((subject) => subject.toLowerCase() === trimmed.toLowerCase()) ||
      customs.some((subject) => subject.toLowerCase() === trimmed.toLowerCase());
    if (!exists) customs.push(trimmed);
  }
  customs.sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }));
  return [...DEFAULT_SUBJECTS, ...customs];
}

export function normalizeStore(input: unknown): Store | null {
  if (!input || typeof input !== "object") return null;
  const raw = input as Partial<Store>;
  if (!Array.isArray(raw.lessons)) return null;
  const lessons = raw.lessons.map(readLesson).filter((lesson): lesson is Lesson => lesson !== null);
  const roster = (Array.isArray(raw.students) ? raw.students : [])
    .filter((name): name is string => typeof name === "string")
    .flatMap((name) => parseStudentNames(name));
  const students = sortNames([...roster, ...lessons.flatMap((lesson) => lesson.students)]);
  const subjects = normalizeSubjects([
    ...DEFAULT_SUBJECTS,
    ...(Array.isArray(raw.subjects) ? raw.subjects.filter((name): name is string => typeof name === "string") : []),
    ...lessons.map((lesson) => lesson.subject),
  ]);
  for (const lesson of lessons) {
    if (isRetiredSubject(lesson.subject) && !subjects.some((subject) => subject.toLowerCase() === lesson.subject.toLowerCase())) {
      subjects.push(lesson.subject);
    }
  }
  const lastSubject =
    typeof raw.lastSubject === "string" && subjects.some((subject) => subject === raw.lastSubject)
      ? raw.lastSubject
      : null;
  return {
    version: 1,
    lessons,
    students: sortNames(students),
    subjects,
    lastSubject,
  };
}

function sortNames(list: string[]): string[] {
  const unique: string[] = [];
  for (const name of list) {
    if (!unique.some((item) => item.toLowerCase() === name.toLowerCase())) unique.push(name);
  }
  return unique.sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }));
}

export function loadStore(): Store {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return emptyStore();
    return normalizeStore(JSON.parse(raw)) ?? emptyStore();
  } catch {
    return emptyStore();
  }
}

function persistable(store: Store) {
  return {
    ...store,
    lessons: store.lessons.map((lesson) => ({
      ...lesson,
      student: formatStudents(lesson.students),
    })),
  };
}

export function saveStore(store: Store) {
  localStorage.setItem(KEY, JSON.stringify(persistable(store)));
}

export function storeToJson(store: Store): string {
  return JSON.stringify(persistable(store), null, 2);
}
