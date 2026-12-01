import { useEffect } from "react";
import { useDroppable } from "@dnd-kit/core";
import { dayNumber, formatDayTitle, formatMonthShort, isWeekend, weekISOs, weekdayLabel } from "../dates";
import { lessonsOn } from "../schedule";
import type { Lesson } from "../types";
import { cx } from "../cx";
import { PlusIcon } from "./icons";
import { LessonCard } from "./LessonCard";

function DayColumn({
  iso,
  index,
  lessons,
  today,
  focus,
  justSavedId,
  draggingDate,
  onEdit,
  onCreate,
}: {
  iso: string;
  index: number;
  lessons: Lesson[];
  today: string;
  focus: string;
  justSavedId: string | null;
  draggingDate: string | null;
  onEdit: (lesson: Lesson) => void;
  onCreate: (iso: string) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: `date:${iso}` });
  const showMonth = index === 0 || dayNumber(iso) === 1;
  const canDrop = isOver && draggingDate !== null && draggingDate !== iso;

  return (
    <section
      ref={setNodeRef}
      className={cx(
        "day-column",
        iso === today && "is-today",
        iso === focus && "is-focus",
        isWeekend(iso) && "is-weekend",
        canDrop && "is-over",
      )}
      data-date={iso}
      aria-label={formatDayTitle(iso)}
    >
      <header className="day-head">
        <div>
          <div className="day-head__dow">
            {weekdayLabel(iso)}
            {showMonth ? ` · ${formatMonthShort(iso)}` : ""}
          </div>
          <div className="day-head__num">{dayNumber(iso)}</div>
        </div>
        <button type="button" className="day-head__add" aria-label={`Add a class on ${formatDayTitle(iso)}`} onClick={() => onCreate(iso)}>
          <PlusIcon />
        </button>
      </header>
      <div className="day-column__body">
        {canDrop ? <div className="drop-hint">Move here</div> : null}
        {lessons.map((lesson) => (
          <LessonCard key={lesson.id} lesson={lesson} fresh={lesson.id === justSavedId} onEdit={onEdit} />
        ))}
      </div>
    </section>
  );
}

export function WeekView({
  focus,
  lessons,
  today,
  justSavedId,
  draggingDate,
  onEdit,
  onCreate,
}: {
  focus: string;
  lessons: Lesson[];
  today: string;
  justSavedId: string | null;
  draggingDate: string | null;
  onEdit: (lesson: Lesson) => void;
  onCreate: (iso: string) => void;
}) {
  const days = weekISOs(focus);
  const empty = days.every((iso) => lessonsOn(lessons, iso).length === 0);

  useEffect(() => {
    const column = document.querySelector(`.week [data-date="${focus}"]`);
    const scroller = column?.parentElement;
    if (!(column instanceof HTMLElement) || !(scroller instanceof HTMLElement)) return;
    if (scroller.scrollWidth <= scroller.clientWidth + 8) return;
    const delta = column.getBoundingClientRect().left - scroller.getBoundingClientRect().left;
    const next = scroller.scrollLeft + delta - (scroller.clientWidth - column.clientWidth) / 2;
    scroller.scrollTo({ left: Math.max(0, next), behavior: "auto" });
  }, [focus]);

  return (
    <div className="week-board">
      {empty ? <p className="empty-banner">No classes this week. Use New class to add one.</p> : null}
      <div className="week">
        {days.map((iso, index) => (
          <DayColumn
            key={iso}
            iso={iso}
            index={index}
            lessons={lessonsOn(lessons, iso)}
            today={today}
            focus={focus}
            justSavedId={justSavedId}
            draggingDate={draggingDate}
            onEdit={onEdit}
            onCreate={onCreate}
          />
        ))}
      </div>
    </div>
  );
}
