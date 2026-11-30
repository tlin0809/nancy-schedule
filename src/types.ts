export const DEFAULT_SUBJECTS = ["Piano", "English", "IELTS"] as const;

export const LOCATIONS = ["在家", "上門"] as const;

export type LocationMode = (typeof LOCATIONS)[number];

export type CalendarView = "day" | "week" | "month";

export interface Lesson {
  id: string;
  student: string;
  subject: string;
  date: string;
  start: string;
  end: string;
  location: LocationMode;
}

export interface Draft {
  student: string;
  subject: string;
  date: string;
  start: string;
  end: string;
  location: LocationMode;
}

export interface Store {
  version: 1;
  lessons: Lesson[];
  students: string[];
  subjects: string[];
  lastSubject: string | null;
}
