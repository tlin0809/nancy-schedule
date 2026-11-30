import { useEffect, useRef, type CSSProperties } from "react";
import { useDroppable } from "@dnd-kit/core";
import { formatDayTitle } from "../dates";
import { lessonsOn, placeLessons } from "../schedule";
import { buildSlots, floorToSlot, formatTimeLabel, fromMinutes, SLOT_MINUTES, toMinutes } from "../time";
import type { Lesson } from "../types";
import { cx } from "../cx";
import { LessonCard } from "./LessonCard";

function TimeSlot({
  slot,
  today,
  focus,
  draggingStart,
  nowMinutes,
}: {
  slot: string;
  today: string;
  focus: string;
  draggingStart: string | null;
  nowMinutes: number | null;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: `time:${slot}` });
  const slotMinutes = toMinutes(slot);
  const isHour = slotMinutes % 60 === 0;
  const showNow = nowMinutes !== null && nowMinutes >= slotMinutes && nowMinutes < slotMinutes + SLOT_MINUTES;
  const canDrop = isOver && draggingStart !== null && draggingStart !== slot;

  return (
    <div
      ref={setNodeRef}
      className={cx("slot", isHour && "is-hour", showNow && "is-now", canDrop && "is-over")}
      data-slot={slot}
    >
      <div className="slot__label">{formatTimeLabel(slot)}</div>
      <div className="slot__body">{canDrop ? <div className="drop-hint">Move to {formatTimeLabel(slot)}</div> : null}</div>
      {showNow && focus === today ? (
        <div className="now-line" style={{ top: `${((nowMinutes! - slotMinutes) / SLOT_MINUTES) * 100}%` }} />
      ) : null}
    </div>
  );
}

export function DayView({
  focus,
  lessons,
  today,
  justSavedId,
  draggingStart,
  onEdit,
}: {
  focus: string;
  lessons: Lesson[];
  today: string;
  justSavedId: string | null;
  draggingStart: string | null;
  onEdit: (lesson: Lesson) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const dayLessons = lessonsOn(lessons, focus);
  const slots = buildSlots(
    dayLessons.map((lesson) => lesson.start),
    dayLessons.map((lesson) => lesson.end),
  );
  const gridStart = toMinutes(slots[0] ?? "07:00");
  const placed = placeLessons(dayLessons);
  const nowMinutes = focus === today ? new Date().getHours() * 60 + new Date().getMinutes() : null;

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    let target = "08:00";
    if (focus === today) {
      const now = new Date();
      const minutes = Math.floor((now.getHours() * 60 + now.getMinutes()) / SLOT_MINUTES) * SLOT_MINUTES;
      target = fromMinutes(Math.min(Math.max(minutes - 60, 7 * 60), 22 * 60));
    } else if (dayLessons.length > 0) {
      target = floorToSlot(dayLessons[0].start);
    }
    const el = root.querySelector(`[data-slot="${target}"]`);
    if (!(el instanceof HTMLElement)) return;
    const rootRect = root.getBoundingClientRect();
    const elRect = el.getBoundingClientRect();
    const next = root.scrollTop + (elRect.top - rootRect.top) - 12;
    root.scrollTo({ top: next, behavior: "auto" });
  }, [focus, today]);

  return (
    <div className="day-board" ref={ref} aria-label={formatDayTitle(focus)}>
      {dayLessons.length === 0 ? <p className="empty-banner">No classes this day.</p> : null}
      <div className="day-grid">
        {slots.map((slot) => (
          <TimeSlot key={slot} slot={slot} today={today} focus={focus} draggingStart={draggingStart} nowMinutes={nowMinutes} />
        ))}
        <div className="day-events" style={{ "--grid-start": gridStart } as CSSProperties}>
          {dayLessons.map((lesson) => {
            const frame = placed.get(lesson.id);
            if (!frame) return null;
            return <LessonCard key={lesson.id} lesson={lesson} fresh={lesson.id === justSavedId} frame={frame} onEdit={onEdit} />;
          })}
        </div>
      </div>
    </div>
  );
}
