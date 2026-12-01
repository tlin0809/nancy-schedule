export const DEFAULT_SUBJECTS = ["Piano", "English", "IELTS"] as const;

export const LOCATIONS = ["在家", "上門"] as const;

export const REPEAT_OPTIONS = [
  { value: "1", label: "Every 1 week" },
  { value: "2", label: "Every 2 weeks" },
  { value: "never", label: "Never" },
] as const;

export type LocationMode = (typeof LOCATIONS)[number];

export type RepeatMode = (typeof REPEAT_OPTIONS)[number]["value"];

export type CalendarView = "day" | "week" | "month";

export interface Lesson {
  id: string;
  students: string[];
  subject: string;
  date: string;
  start: string;
  end: string;
  location: LocationMode;
  repeat: RepeatMode;
  seriesId: string | null;
}

export interface Draft {
  students: string[];
  subject: string;
  date: string;
  start: string;
  end: string;
  location: LocationMode;
  repeat: RepeatMode;
}

export interface Store {
  version: 1;
  lessons: Lesson[];
  students: string[];
  subjects: string[];
  lastSubject: string | null;
}
