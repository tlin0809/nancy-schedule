import { useDroppable } from "@dnd-kit/core";
import {
  dayNumber,
  formatDayTitle,
  isSameMonth,
  isWeekend,
  monthGridISOs,
  WEEKDAY_LABELS,
} from "../dates";
import { lessonsOn } from "../schedule";
import type { Lesson } from "../types";
import { cx } from "../cx";
import { LessonCard } from "./LessonCard";

function MonthCell({
  iso,
  month,
  lessons,
  today,
  focus,
  justSavedId,
  draggingDate,
  onEdit,
  onOpenDay,
}: {
  iso: string;
  month: string;
  lessons: Lesson[];
  today: string;
  focus: string;
  justSavedId: string | null;
  draggingDate: string | null;
  onEdit: (lesson: Lesson) => void;
  onOpenDay: (iso: string) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: `date:${iso}` });
  const shown = lessons.slice(0, 3);
  const extra = lessons.length - shown.length;
  const canDrop = isOver && draggingDate !== null && draggingDate !== iso;

  return (
    <div
      ref={setNodeRef}
      className={cx(
        "month-cell",
        !isSameMonth(iso, month) && "is-out",
        iso === today && "is-today",
        iso === focus && "is-focus",
        isWeekend(iso) && "is-weekend",
        canDrop && "is-over",
      )}
      data-date={iso}
    >
      <button type="button" className="month-cell__num" onClick={() => onOpenDay(iso)} aria-label={`Open ${formatDayTitle(iso)}`}>
        {dayNumber(iso)}
      </button>
      <div className="month-cell__events">
        {shown.map((lesson) => (
          <LessonCard key={lesson.id} lesson={lesson} compact fresh={lesson.id === justSavedId} onEdit={onEdit} />
        ))}
        {extra > 0 ? (
          <button type="button" className="month-more" onClick={() => onOpenDay(iso)}>
            +{extra} more
          </button>
        ) : null}
      </div>
    </div>
  );
}

export function MonthView({
  focus,
  lessons,
  today,
  justSavedId,
  draggingDate,
  onEdit,
  onOpenDay,
}: {
  focus: string;
  lessons: Lesson[];
  today: string;
  justSavedId: string | null;
  draggingDate: string | null;
  onEdit: (lesson: Lesson) => void;
  onOpenDay: (iso: string) => void;
}) {
  const days = monthGridISOs(focus);

  return (
    <div className="month" aria-label="Month">
      {WEEKDAY_LABELS.map((label) => (
        <div key={label} className="month-dow">
          {label}
        </div>
      ))}
      {days.map((iso) => (
        <MonthCell
          key={iso}
          iso={iso}
          month={focus}
          lessons={lessonsOn(lessons, iso)}
          today={today}
          focus={focus}
          justSavedId={justSavedId}
          draggingDate={draggingDate}
          onEdit={onEdit}
          onOpenDay={onOpenDay}
        />
      ))}
    </div>
  );
}
