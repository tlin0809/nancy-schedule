import { useEffect, useRef, type CSSProperties, type KeyboardEvent } from "react";
import { useDraggable } from "@dnd-kit/core";
import { subjectColor } from "../colors";
import { lessonLabel, type LessonPlacement } from "../schedule";
import { formatRange } from "../time";
import type { Lesson } from "../types";
import { cx } from "../cx";
import { PencilIcon } from "./icons";

function StudentNames({ students }: { students: string[] }) {
  if (students.length === 0) return null;
  const label = students.join(", ");
  return (
    <p className="lesson-card__names" title={label}>
      <span className="lesson-card__mark">{label}</span>
    </p>
  );
}

function LessonBody({ lesson, compact }: { lesson: Lesson; compact?: boolean }) {
  const range = formatRange(lesson.start, lesson.end);
  if (compact) {
    return (
      <>
        <p className="lesson-card__line">
          <span className="lesson-card__time">{range}</span>
          <span className="lesson-card__subject">{lesson.subject}</span>
        </p>
        <StudentNames students={lesson.students} />
      </>
    );
  }
  return (
    <>
      <p className="lesson-card__time">{range}</p>
      <StudentNames students={lesson.students} />
      <p className="lesson-card__subject">{lesson.subject}</p>
      <p className={cx("lesson-card__loc", lesson.location === "上門" && "is-visit")}>{lesson.location}</p>
    </>
  );
}

export function LessonFace({
  lesson,
  compact = false,
  overlay = false,
  fresh = false,
  dragging = false,
}: {
  lesson: Lesson;
  compact?: boolean;
  overlay?: boolean;
  fresh?: boolean;
  dragging?: boolean;
}) {
  return (
    <article
      className={cx(
        "lesson-card",
        compact && "lesson-card--compact",
        overlay && "is-overlay",
        fresh && "is-fresh",
        dragging && "is-dragging",
      )}
      style={{ "--subject": subjectColor(lesson.subject) } as CSSProperties}
      data-lesson={lesson.id}
      aria-label={`${lessonLabel(lesson)}, ${lesson.location}. Double-click to edit.`}
    >
      <LessonBody lesson={lesson} compact={compact} />
    </article>
  );
}

export function LessonCard({
  lesson,
  compact = false,
  fresh = false,
  frame,
  onEdit,
}: {
  lesson: Lesson;
  compact?: boolean;
  fresh?: boolean;
  frame?: LessonPlacement;
  onEdit: (lesson: Lesson) => void;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `lesson:${lesson.id}`,
    data: { lessonId: lesson.id },
  });
  const dragged = useRef(false);

  useEffect(() => {
    if (isDragging) dragged.current = true;
  }, [isDragging]);

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
      onEdit(lesson);
    }
  }

  function onClick() {
    if (dragged.current) {
      dragged.current = false;
      return;
    }
    if (window.matchMedia("(pointer: coarse)").matches) onEdit(lesson);
  }

  const card = (
    <article
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      role="group"
      tabIndex={0}
      className={cx(
        "lesson-card",
        compact && "lesson-card--compact",
        fresh && "is-fresh",
        isDragging && "is-dragging",
      )}
      style={{ "--subject": subjectColor(lesson.subject) } as CSSProperties}
      data-lesson={lesson.id}
      aria-label={`${lessonLabel(lesson)}, ${lesson.location}. Drag to reschedule. Double-click to edit.`}
      onClick={onClick}
      onDoubleClick={(event) => {
        event.stopPropagation();
        onEdit(lesson);
      }}
      onKeyDown={onKeyDown}
    >
      <LessonBody lesson={lesson} compact={compact} />
    </article>
  );

  if (compact) return card;

  const framed = frame
    ? ({
        "--start": frame.start,
        "--minutes": frame.minutes,
        "--lane": frame.lane,
        "--lanes": frame.lanes,
      } as CSSProperties)
    : undefined;

  return (
    <div className={cx("lesson-wrap", frame && "is-framed")} style={framed}>
      {card}
      <button
        type="button"
        className="lesson-wrap__edit"
        aria-label={`Edit ${lesson.students.join(", ")}`}
        onClick={() => onEdit(lesson)}
      >
        <PencilIcon />
      </button>
    </div>
  );
}
