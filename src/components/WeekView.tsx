import { useEffect, type CSSProperties } from "react";
import { useDroppable } from "@dnd-kit/core";
import { dayNumber, formatDayTitle, formatMonthShort, isWeekend, weekISOs, weekdayLabel } from "../dates";
import { lessonsOn, placeLessons } from "../schedule";
import { buildSlots, formatTimeLabel, SLOT_MINUTES, toMinutes } from "../time";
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
  gridStart,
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
  gridStart: number;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: `date:${iso}` });
  const showMonth = index === 0 || dayNumber(iso) === 1;
  const canDrop = isOver && draggingDate !== null && draggingDate !== iso;
  const placed = placeLessons(lessons);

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
      <div className="day-column__body is-clock" style={{ "--grid-start": gridStart } as CSSProperties}>
        {canDrop ? <div className="drop-hint">Move here</div> : null}
        {lessons.map((lesson) => {
          const frame = placed.get(lesson.id);
          if (!frame) return null;
          return <LessonCard key={lesson.id} lesson={lesson} fresh={lesson.id === justSavedId} frame={frame} onEdit={onEdit} />;
        })}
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
  const dayLists = days.map((iso) => lessonsOn(lessons, iso));
  const weekLessons = dayLists.flat();
  const empty = weekLessons.length === 0;
  const slots = buildSlots(
    weekLessons.map((lesson) => lesson.start),
    weekLessons.map((lesson) => lesson.end),
  );
  const gridStart = toMinutes(slots[0] ?? "07:00");

  useEffect(() => {
    const column = document.querySelector(`.week [data-date="${focus}"]`);
    const scroller = column?.parentElement;
    if (!(column instanceof HTMLElement) || !(scroller instanceof HTMLElement)) return;
    const dayLessons = lessonsOn(lessons, focus);
    const start = dayLessons.length > 0 ? toMinutes(dayLessons[0].start) : 8 * 60;
    const top = Math.max(0, ((start - gridStart) / SLOT_MINUTES) * 68 - 12);
    let left = scroller.scrollLeft;
    if (scroller.scrollWidth > scroller.clientWidth + 8) {
      const delta = column.getBoundingClientRect().left - scroller.getBoundingClientRect().left;
      left = Math.max(0, scroller.scrollLeft + delta - (scroller.clientWidth - column.clientWidth) / 2);
    }
    scroller.scrollTo({ left, top, behavior: "auto" });
  }, [focus, gridStart, lessons]);

  return (
    <div className="week-board">
      {empty ? <p className="empty-banner">No classes this week. Use New class to add one.</p> : null}
      <div className="week" style={{ "--grid-start": gridStart, "--rows": slots.length } as CSSProperties}>
        <div className="week-scale" aria-hidden="true">
          <div className="week-scale__head" />
          {slots.map((slot) => {
            const minutes = toMinutes(slot);
            const hour = minutes % 60 === 0;
            return (
              <div key={slot} className={cx("week-scale__slot", hour && "is-hour")}>
                {hour ? formatTimeLabel(slot) : null}
              </div>
            );
          })}
        </div>
        {days.map((iso, index) => (
          <DayColumn
            key={iso}
            iso={iso}
            index={index}
            lessons={dayLists[index]}
            today={today}
            focus={focus}
            justSavedId={justSavedId}
            draggingDate={draggingDate}
            onEdit={onEdit}
            onCreate={onCreate}
            gridStart={gridStart}
          />
        ))}
      </div>
    </div>
  );
}
