import { useEffect, useMemo, useState } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  pointerWithin,
  rectIntersection,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { Composer } from "./components/Composer";
import { DayView } from "./components/DayView";
import { LessonFace } from "./components/LessonCard";
import { MonthView } from "./components/MonthView";
import { Rail } from "./components/Rail";
import { WeekView } from "./components/WeekView";
import { BrandMark, CalendarIcon, Chevron, PlusIcon } from "./components/icons";
import { addDaysISO, addMonthsISO, formatDayTitle, formatMonthYear, formatShort, formatWeekTitle, startOfMonthISO, todayISO } from "./dates";
import { canonicalNames, formatStudents, lessonLabel, repeatDates, shiftLesson } from "./schedule";
import { normalizeSubjects, saveStore, loadStore } from "./storage";
import { formatRange } from "./time";
import { DEFAULT_SUBJECTS, type CalendarView, type Draft, type Lesson, type Store } from "./types";
import { cx } from "./cx";

const collisionDetection: CollisionDetection = (args) => {
  const hits = pointerWithin(args);
  return hits.length > 0 ? hits : rectIntersection(args);
};

function upsertName(list: string[], name: string): string[] {
  if (list.some((item) => item.toLowerCase() === name.toLowerCase())) return list;
  return [...list, name].sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }));
}

function blankDraft(date: string, subject: string): Draft {
  return { students: [], subject, date, start: "14:00", end: "15:00", location: "在家", repeat: "never" };
}

export function App() {
  const [data, setData] = useState<Store>(() => loadStore());
  const [view, setView] = useState<CalendarView>("week");
  const [focus, setFocus] = useState(todayISO);
  const [panelMonth, setPanelMonth] = useState(() => startOfMonthISO(todayISO()));
  const [miniOpen, setMiniOpen] = useState(false);
  const [composer, setComposer] = useState<null | { mode: "create" | "edit"; lessonId?: string; draft: Draft; key: number }>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [justSavedId, setJustSavedId] = useState<string | null>(null);
  const today = todayISO();

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));
  const marked = useMemo(() => new Set(data.lessons.map((lesson) => lesson.date)), [data.lessons]);
  const activeLesson = data.lessons.find((lesson) => `lesson:${lesson.id}` === activeId) ?? null;

  useEffect(() => {
    saveStore(data);
  }, [data]);

  useEffect(() => {
    setPanelMonth(startOfMonthISO(focus));
  }, [focus]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!justSavedId) return;
    const timer = window.setTimeout(() => setJustSavedId(null), 1800);
    const node = document.querySelector(`[data-lesson="${CSS.escape(justSavedId)}"]`);
    node?.scrollIntoView({ block: "nearest", inline: "nearest" });
    return () => window.clearTimeout(timer);
  }, [justSavedId, view]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target instanceof HTMLElement ? event.target : null;
      const typing =
        target !== null &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable);
      if (event.key === "Escape") {
        setMiniOpen(false);
        setComposer(null);
        return;
      }
      if (typing || composer) return;
      if (event.key === "n" || event.key === "N") {
        event.preventDefault();
        openCreate();
      } else if (event.key === "t" || event.key === "T") {
        setFocus(todayISO());
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        shift(-1);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        shift(1);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  function shift(direction: -1 | 1) {
    setFocus((current) => {
      if (view === "day") return addDaysISO(current, direction);
      if (view === "week") return addDaysISO(current, direction * 7);
      return addMonthsISO(current, direction);
    });
  }

  function rememberedSubject(): string {
    return data.lastSubject && data.subjects.includes(data.lastSubject) ? data.lastSubject : "";
  }

  function openCreate(date = focus) {
    setFocus(date);
    setComposer({ mode: "create", draft: blankDraft(date, rememberedSubject()), key: Date.now() });
  }

  function openEdit(lesson: Lesson) {
    setComposer({
      mode: "edit",
      lessonId: lesson.id,
      key: Date.now(),
      draft: {
        students: lesson.students,
        subject: lesson.subject,
        date: lesson.date,
        start: lesson.start,
        end: lesson.end,
        location: lesson.location,
        repeat: lesson.repeat,
      },
    });
  }

  function replaceLesson(next: Lesson) {
    setData((current) => ({
      ...current,
      lessons: current.lessons.map((lesson) => (lesson.id === next.id ? next : lesson)),
    }));
  }

  function saveDraft(draft: Draft, lessonId?: string) {
    const students = canonicalNames(data.students, draft.students);
    if (students.length === 0) return;
    const existing = lessonId ? data.lessons.find((item) => item.id === lessonId) : undefined;
    const turningOn = draft.repeat !== "never" && !existing?.seriesId;
    const seriesId = draft.repeat === "never" ? null : existing?.seriesId ?? crypto.randomUUID();
    const lesson: Lesson = {
      id: lessonId ?? crypto.randomUUID(),
      students,
      subject: draft.subject,
      date: draft.date,
      start: draft.start,
      end: draft.end,
      location: draft.location,
      repeat: draft.repeat,
      seriesId,
    };
    const cutoff = existing?.date ?? lesson.date;
    setData((current) => {
      let lessons = lessonId
        ? current.lessons.map((item) => (item.id === lessonId ? lesson : item))
        : [...current.lessons, lesson];
      if (draft.repeat === "never" && existing?.seriesId) {
        lessons = lessons.filter((item) => item.id === lesson.id || item.seriesId !== existing.seriesId || item.date <= cutoff);
      } else if (turningOn) {
        const copies = repeatDates(lesson.date, draft.repeat)
          .filter((date) => date !== lesson.date)
          .map((date) => ({ ...lesson, id: crypto.randomUUID(), date }));
        lessons = [...lessons, ...copies];
      }
      const keptOnThisClass = new Set((existing?.students ?? []).map((name) => name.toLowerCase()));
      const remembered = draft.students.reduce((list, name) => {
        if (list.some((item) => item.toLowerCase() === name.toLowerCase())) return list;
        if (keptOnThisClass.has(name.toLowerCase())) return list;
        return upsertName(list, name);
      }, current.students);
      return {
        ...current,
        lessons,
        students: remembered,
        lastSubject: draft.subject,
      };
    });
    setJustSavedId(lesson.id);
    setFocus(lesson.date);
    if (!lessonId) setView("week");
    setComposer(null);
    setToast(lessonId ? "Class updated." : "Class added.");
  }

  function deleteLesson(id: string) {
    const lesson = data.lessons.find((item) => item.id === id);
    setData((current) => ({ ...current, lessons: current.lessons.filter((item) => item.id !== id) }));
    setComposer(null);
    setToast(lesson ? `Deleted the class for ${formatStudents(lesson.students)}.` : "Class deleted.");
  }

  function addSubject(name: string): string | null {
    const trimmed = name.trim().replace(/\s+/g, " ");
    if (!trimmed) return null;
    const existing = data.subjects.find((subject) => subject.toLowerCase() === trimmed.toLowerCase());
    if (existing) return existing;
    setData((current) => ({ ...current, subjects: normalizeSubjects([...current.subjects, trimmed]) }));
    return trimmed;
  }

  function removeSubject(name: string) {
    if (DEFAULT_SUBJECTS.some((subject) => subject === name)) return;
    if (data.lessons.some((lesson) => lesson.subject === name)) {
      setToast("That subject is still used by a class.");
      return;
    }
    setData((current) => ({
      ...current,
      subjects: current.subjects.filter((subject) => subject !== name),
      lastSubject: current.lastSubject === name ? null : current.lastSubject,
    }));
  }

  function removeStudent(name: string) {
    setData((current) => ({
      ...current,
      students: current.students.filter((student) => student.toLowerCase() !== name.toLowerCase()),
    }));
  }

  function onDragStart(event: DragStartEvent) {
    setActiveId(String(event.active.id));
  }

  function onDragEnd(event: DragEndEvent) {
    setActiveId(null);
    if (!event.over) return;
    const lesson = data.lessons.find((item) => `lesson:${item.id}` === String(event.active.id));
    if (!lesson) return;
    const overId = String(event.over.id);
    if (overId.startsWith("date:")) {
      const date = overId.slice("date:".length);
      if (date === lesson.date) return;
      replaceLesson({ ...lesson, date });
      setFocus(date);
      setToast(`Moved ${formatStudents(lesson.students)} to ${formatShort(date)}.`);
      return;
    }
    if (overId.startsWith("time:")) {
      const start = overId.slice("time:".length);
      const next = shiftLesson(lesson, start);
      if (!next) {
        setToast("That time runs too late in the day.");
        return;
      }
      if (next.start === lesson.start) return;
      replaceLesson(next);
      setToast(`Moved ${formatStudents(lesson.students)} to ${formatRange(next.start, next.end)}.`);
    }
  }

  const title = view === "day" ? formatDayTitle(focus) : view === "week" ? formatWeekTitle(focus) : formatMonthYear(focus);
  const previousLabel = view === "day" ? "Previous day" : view === "week" ? "Previous week" : "Previous month";
  const nextLabel = view === "day" ? "Next day" : view === "week" ? "Next week" : "Next month";

  return (
    <div className={cx("app", miniOpen && "is-mini-open", Boolean(activeId) && "is-dragging")}>
      <header className="topbar">
        <div className="brand">
          <BrandMark />
          <h1>Nancy's Schedule</h1>
        </div>
        <div className="nav">
          <button type="button" className="icon-button" aria-label={previousLabel} onClick={() => shift(-1)}>
            <Chevron dir="left" />
          </button>
          <button type="button" className="today-button" onClick={() => setFocus(today)}>
            Today
          </button>
          <button type="button" className="icon-button" aria-label={nextLabel} onClick={() => shift(1)}>
            <Chevron dir="right" />
          </button>
        </div>
        <h2 className="range-title">{title}</h2>
        <div className="top-actions">
          <button type="button" className="icon-button cal-toggle" aria-label="Open calendar" aria-expanded={miniOpen} onClick={() => setMiniOpen((open) => !open)}>
            <CalendarIcon />
          </button>
          <div className="view-switch" role="radiogroup" aria-label="Calendar view">
            {(["day", "week", "month"] as const).map((item) => (
              <button key={item} type="button" role="radio" aria-checked={view === item} onClick={() => setView(item)}>
                {item === "day" ? "Day" : item === "week" ? "Week" : "Month"}
              </button>
            ))}
          </div>
          <button type="button" className="primary" onClick={() => openCreate()}>
            <PlusIcon />
            New class
          </button>
        </div>
      </header>
      <div className="workspace">
        {miniOpen ? <button type="button" className="rail-backdrop" aria-label="Close calendar" onClick={() => setMiniOpen(false)} /> : null}
        <aside className={cx("rail", miniOpen && "is-open")}>
          <Rail
            month={panelMonth}
            onMonthChange={(iso) => setPanelMonth(startOfMonthISO(iso))}
            selected={focus}
            onSelect={(iso) => {
              setFocus(iso);
              setMiniOpen(false);
            }}
            marked={marked}
            today={today}
            store={data}
            onRestore={(store) => {
              setData(store);
              setToast("Schedule restored.");
            }}
            onMessage={setToast}
          />
        </aside>
        <main className="stage" data-view={view}>
          <DndContext
            sensors={sensors}
            collisionDetection={collisionDetection}
            onDragStart={onDragStart}
            onDragCancel={() => setActiveId(null)}
            onDragEnd={onDragEnd}
          >
            {view === "week" ? (
              <WeekView
                focus={focus}
                lessons={data.lessons}
                today={today}
                justSavedId={justSavedId}
                draggingDate={activeLesson?.date ?? null}
                onEdit={openEdit}
                onCreate={openCreate}
              />
            ) : null}
            {view === "day" ? (
              <DayView
                focus={focus}
                lessons={data.lessons}
                today={today}
                justSavedId={justSavedId}
                draggingStart={activeLesson?.start ?? null}
                onEdit={openEdit}
              />
            ) : null}
            {view === "month" ? (
              <MonthView
                focus={focus}
                lessons={data.lessons}
                today={today}
                justSavedId={justSavedId}
                draggingDate={activeLesson?.date ?? null}
                onEdit={openEdit}
                onOpenDay={(iso) => {
                  setFocus(iso);
                  setView("day");
                }}
              />
            ) : null}
            <DragOverlay>
              {activeLesson ? <LessonFace lesson={activeLesson} overlay /> : null}
            </DragOverlay>
          </DndContext>
        </main>
      </div>
      {composer ? (
        <Composer
          key={composer.key}
          mode={composer.mode}
          initial={composer.draft}
          students={data.students}
          subjects={data.subjects}
          lessons={data.lessons}
          editingId={composer.lessonId}
          onAddSubject={addSubject}
          onRemoveSubject={removeSubject}
          onRemoveStudent={removeStudent}
          onCancel={() => setComposer(null)}
          onSave={(draft) => saveDraft(draft, composer.lessonId)}
          onDelete={composer.lessonId ? () => deleteLesson(composer.lessonId!) : undefined}
        />
      ) : null}
      {toast ? (
        <div className="toast" role="status">
          {toast}
        </div>
      ) : null}
      <span className="sr-only" aria-live="polite">
        {activeLesson ? lessonLabel(activeLesson) : ""}
      </span>
    </div>
  );
}
