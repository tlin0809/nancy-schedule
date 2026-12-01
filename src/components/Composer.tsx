import { useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, FormEvent } from "react";
import { MiniCalendar } from "./MiniCalendar";
import { DEFAULT_SUBJECTS, LOCATIONS, REPEAT_OPTIONS, type Draft, type Lesson, type LocationMode, type RepeatMode } from "../types";
import { startOfMonthISO, todayISO } from "../dates";
import { subjectColor } from "../colors";
import { canonicalNames, formatStudents, lessonLabel, overlaps, parseStudentNames } from "../schedule";
import { DAY_LAST_END, DAY_LAST_START, DAY_START, formatTimeLabel, fromMinutes, timeChoices, toMinutes } from "../time";
import { cx } from "../cx";

const DURATIONS = [
  { label: "30 min", minutes: 30 },
  { label: "45 min", minutes: 45 },
  { label: "1 hour", minutes: 60 },
  { label: "1.5 hr", minutes: 90 },
  { label: "2 hr", minutes: 120 },
];

function subjectStyle(subject: string): CSSProperties {
  return { "--subject": subjectColor(subject) } as CSSProperties;
}

export function Composer({
  mode,
  initial,
  students,
  subjects,
  lessons,
  editingId,
  onAddSubject,
  onRemoveSubject,
  onRemoveStudent,
  onCancel,
  onSave,
  onDelete,
}: {
  mode: "create" | "edit";
  initial: Draft;
  students: string[];
  subjects: string[];
  lessons: Lesson[];
  editingId?: string;
  onAddSubject: (name: string) => string | null;
  onRemoveSubject: (name: string) => void;
  onRemoveStudent: (name: string) => void;
  onCancel: () => void;
  onSave: (draft: Draft) => void;
  onDelete?: () => void;
}) {
  const [picked, setPicked] = useState(initial.students);
  const [query, setQuery] = useState("");
  const [subject, setSubject] = useState(initial.subject);
  const [date, setDate] = useState(initial.date);
  const [start, setStart] = useState(initial.start);
  const [end, setEnd] = useState(initial.end);
  const [location, setLocation] = useState<LocationMode>(initial.location);
  const [repeat, setRepeat] = useState<RepeatMode>(initial.repeat);
  const [calMonth, setCalMonth] = useState(() => startOfMonthISO(initial.date));
  const [adding, setAdding] = useState(false);
  const [draftSubject, setDraftSubject] = useState("");
  const [attempted, setAttempted] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const studentRef = useRef<HTMLInputElement>(null);
  const today = todayISO();

  useEffect(() => {
    if (students.length === 0 && initial.students.length === 0) studentRef.current?.focus();
  }, [students.length, initial.students.length]);

  useEffect(() => {
    if (!confirmDelete) return;
    const timer = window.setTimeout(() => setConfirmDelete(false), 4000);
    return () => window.clearTimeout(timer);
  }, [confirmDelete]);

  const marked = useMemo(() => new Set(lessons.map((lesson) => lesson.date)), [lessons]);
  const typed = parseStudentNames(query);
  const needle = query.trim().toLowerCase();
  const choices = students.filter((name) => {
    if (picked.some((item) => item.toLowerCase() === name.toLowerCase())) return false;
    return needle.length === 0 || name.toLowerCase().includes(needle);
  });
  const pendingNew = typed.filter(
    (part) =>
      !students.some((name) => name.toLowerCase() === part.toLowerCase()) &&
      !picked.some((name) => name.toLowerCase() === part.toLowerCase()),
  );
  const starts = timeChoices(DAY_START, DAY_LAST_START, 15);
  const ends = timeChoices(Math.min(DAY_LAST_END, toMinutes(start) + 15), DAY_LAST_END, 15);
  const duration = toMinutes(end) - toMinutes(start);
  const classStudents = canonicalNames(students, [...picked, ...typed]);
  const studentError = attempted && classStudents.length === 0 ? "Add at least one student." : "";
  const subjectError = attempted && !subject ? "Choose a subject." : "";
  const clashes = lessons.filter((lesson) => overlaps({ date, start, end }, lesson, editingId));

  function changeStart(next: string) {
    const currentDuration = Math.max(15, toMinutes(end) - toMinutes(start));
    let nextEnd = toMinutes(next) + currentDuration;
    if (nextEnd > DAY_LAST_END) nextEnd = Math.min(DAY_LAST_END, toMinutes(next) + 60);
    if (nextEnd <= toMinutes(next)) nextEnd = Math.min(DAY_LAST_END, toMinutes(next) + 15);
    setStart(next);
    setEnd(fromMinutes(nextEnd));
  }

  function commitSubject() {
    const created = onAddSubject(draftSubject);
    if (!created) return;
    setSubject(created);
    setDraftSubject("");
    setAdding(false);
  }

  function addTyped() {
    const incoming = parseStudentNames(query);
    if (incoming.length === 0) return;
    setPicked((current) => canonicalNames(students, [...current, ...incoming]));
    setQuery("");
  }

  function removePicked(name: string) {
    setPicked((current) => current.filter((item) => item.toLowerCase() !== name.toLowerCase()));
  }

  function save(event: FormEvent) {
    event.preventDefault();
    setAttempted(true);
    const nextStudents = canonicalNames(students, [...picked, ...parseStudentNames(query)]);
    if (nextStudents.length === 0 || !subject || toMinutes(end) <= toMinutes(start)) return;
    onSave({ students: nextStudents, subject, date, start, end, location, repeat });
  }

  return (
    <div className="modal-root">
      <div className="modal-backdrop" />
      <form className="composer" role="dialog" aria-modal="true" aria-labelledby="composer-title" onSubmit={save}>
        <header className="composer__header">
          <div>
            <h2 id="composer-title">{mode === "edit" ? "Edit class" : "New class"}</h2>
            <p>{mode === "edit" ? "Update this class, then save." : "It is added to the week of the date you pick."}</p>
          </div>
          <button type="button" className="composer__close" onClick={onCancel} aria-label="Close">
            ×
          </button>
        </header>

        <section className="field">
          <h3><span>1</span>Students</h3>
          <div className="student-add">
            <input
              ref={studentRef}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Add a student"
              aria-label="Add a student"
              maxLength={240}
              autoCapitalize="words"
              autoCorrect="off"
              autoComplete="off"
              spellCheck={false}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  event.stopPropagation();
                  addTyped();
                }
              }}
            />
            <button type="button" onClick={addTyped} disabled={typed.length === 0}>
              Add
            </button>
          </div>
          {studentError ? <p className="field-error">{studentError}</p> : null}
          {pendingNew.length > 0 ? (
            <p className="field-note">
              {pendingNew.length === 1 ? "New student" : "New students"} — remembered after you add the class.
            </p>
          ) : null}
          {picked.length > 0 ? (
            <div className="chip-list chip-list--picked" aria-label="Students in this class">
              {picked.map((name) => (
                <span key={name} className="chip is-on">
                  <span className="chip__name">{name}</span>
                  <button type="button" className="chip__x" aria-label={`Remove ${name} from this class`} onClick={() => removePicked(name)}>
                    ×
                  </button>
                </span>
              ))}
            </div>
          ) : null}
          {choices.length > 0 ? (
            <div className="chip-list">
              {choices.map((name) => {
                const unused = !lessons.some((lesson) =>
                  lesson.students.some((student) => student.toLowerCase() === name.toLowerCase()),
                );
                return (
                  <span key={name} className="chip">
                    <button type="button" onClick={() => setPicked((current) => canonicalNames(students, [...current, name]))}>
                      {name}
                    </button>
                    {unused ? (
                      <button type="button" className="chip__x" aria-label={`Remove ${name}`} onClick={() => onRemoveStudent(name)}>
                        ×
                      </button>
                    ) : null}
                  </span>
                );
              })}
            </div>
          ) : null}
        </section>

        <section className="field">
          <h3><span>2</span>Subject</h3>
          <div className="chip-list">
            {subjects.map((name) => {
              const custom = !DEFAULT_SUBJECTS.some((item) => item === name);
              return (
                <span key={name} className={cx("chip", "chip--subject", subject === name && "is-on")} style={subjectStyle(name)}>
                  <button type="button" onClick={() => setSubject(name)} aria-pressed={subject === name}>
                    {name}
                  </button>
                  {custom ? (
                    <button type="button" className="chip__x" aria-label={`Remove ${name}`} onClick={() => onRemoveSubject(name)}>
                      ×
                    </button>
                  ) : null}
                </span>
              );
            })}
            {adding ? (
              <span className="subject-add">
                <input
                  value={draftSubject}
                  onChange={(event) => setDraftSubject(event.target.value)}
                  placeholder="New subject"
                  aria-label="New subject"
                  maxLength={40}
                  autoFocus
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      event.stopPropagation();
                      commitSubject();
                    }
                    if (event.key === "Escape") {
                      event.preventDefault();
                      event.stopPropagation();
                      setAdding(false);
                    }
                  }}
                />
                <button type="button" onClick={commitSubject}>
                  Add
                </button>
              </span>
            ) : (
              <button type="button" className="chip chip--add" onClick={() => setAdding(true)}>
                + Subject
              </button>
            )}
          </div>
          {subjectError ? <p className="field-error">{subjectError}</p> : null}
        </section>

        <section className="field">
          <h3><span>3</span>Date</h3>
          <MiniCalendar
            size="lg"
            month={calMonth}
            onMonthChange={(iso) => setCalMonth(startOfMonthISO(iso))}
            selected={date}
            onSelect={(iso) => {
              setDate(iso);
              setCalMonth(startOfMonthISO(iso));
            }}
            marked={marked}
            today={today}
          />
        </section>

        <section className="field">
          <h3><span>4</span>Time</h3>
          <div className="time-row">
            <label>
              <span>Start</span>
              <select value={start} onChange={(event) => changeStart(event.target.value)} aria-label="Start time">
                {starts.map((option) => (
                  <option key={option} value={option}>
                    {formatTimeLabel(option)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>End</span>
              <select value={end} onChange={(event) => setEnd(event.target.value)} aria-label="End time">
                {ends.map((option) => (
                  <option key={option} value={option}>
                    {formatTimeLabel(option)}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="duration-list">
            {DURATIONS.map((item) => {
              const disabled = toMinutes(start) + item.minutes > DAY_LAST_END;
              return (
                <button
                  key={item.minutes}
                  type="button"
                  className={cx("duration", duration === item.minutes && "is-on")}
                  disabled={disabled}
                  onClick={() => {
                    setEnd(fromMinutes(toMinutes(start) + item.minutes));
                  }}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
          <div className="time-row repeat-row">
            <label>
              <span>Repeat</span>
              <select value={repeat} onChange={(event) => setRepeat(event.target.value as RepeatMode)} aria-label="Repeat">
                {REPEAT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </section>

        <section className="field">
          <h3><span>5</span>Location</h3>
          <div className="loc-toggle" role="radiogroup" aria-label="Location">
            {LOCATIONS.map((item) => (
              <button
                key={item}
                type="button"
                role="radio"
                aria-checked={location === item}
                className={cx("loc-toggle__btn", location === item && "is-on")}
                onClick={() => setLocation(item)}
              >
                {item}
              </button>
            ))}
          </div>
        </section>

        {clashes.length > 0 ? (
          <p className="overlap">
            Overlaps {clashes.map((lesson) => `${formatStudents(lesson.students)} (${lessonLabel(lesson).split(" | ")[0]})`).join("; ")}. You can still save it.
          </p>
        ) : null}

        <div className="preview">
          <span>On the calendar</span>
          <strong>
            {classStudents.length > 0 && subject
              ? lessonLabel({ start, end, students: classStudents, subject })
              : "Students and subject will appear here."}
          </strong>
          <em>{location}</em>
        </div>

        <footer className="composer__footer">
          {mode === "edit" && onDelete ? (
            <button type="button" className="danger" onClick={() => (confirmDelete ? onDelete() : setConfirmDelete(true))}>
              {confirmDelete ? "Confirm delete" : "Delete class"}
            </button>
          ) : (
            <span />
          )}
          <div className="composer__actions">
            <button type="button" className="ghost" onClick={onCancel}>
              Cancel
            </button>
            <button type="submit" className="primary">
              {mode === "edit" ? "Save changes" : "Add class"}
            </button>
          </div>
        </footer>
      </form>
    </div>
  );
}
