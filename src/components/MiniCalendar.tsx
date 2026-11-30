import {
  addMonthsISO,
  dayNumber,
  formatDayTitle,
  formatMonthYear,
  isSameMonth,
  monthGridISOs,
  WEEKDAY_LABELS,
} from "../dates";
import { cx } from "../cx";
import { Chevron } from "./icons";

export function MiniCalendar({
  month,
  onMonthChange,
  selected,
  onSelect,
  marked,
  today,
  size = "md",
}: {
  month: string;
  onMonthChange: (iso: string) => void;
  selected: string;
  onSelect: (iso: string) => void;
  marked: Set<string>;
  today: string;
  size?: "md" | "lg";
}) {
  const days = monthGridISOs(month);

  return (
    <div className={cx("mini-cal", size === "lg" && "mini-cal--lg")}>
      <div className="mini-cal__nav">
        <button type="button" className="icon-button" aria-label="Previous month" onClick={() => onMonthChange(addMonthsISO(month, -1))}>
          <Chevron dir="left" />
        </button>
        <h3>{formatMonthYear(month)}</h3>
        <button type="button" className="icon-button" aria-label="Next month" onClick={() => onMonthChange(addMonthsISO(month, 1))}>
          <Chevron dir="right" />
        </button>
      </div>
      <div className="mini-cal__weekdays" aria-hidden="true">
        {WEEKDAY_LABELS.map((label) => (
          <span key={label}>{label}</span>
        ))}
      </div>
      <div className="mini-cal__grid">
        {days.map((iso) => {
          const outside = !isSameMonth(iso, month);
          const isSelected = iso === selected;
          const isToday = iso === today;
          return (
            <button
              key={iso}
              type="button"
              className={cx(
                "mini-day",
                outside && "is-out",
                isSelected && "is-selected",
                isToday && "is-today",
              )}
              aria-pressed={isSelected}
              aria-label={`${formatDayTitle(iso)}${marked.has(iso) ? ", has classes" : ""}`}
              onClick={() => onSelect(iso)}
            >
              <span>{dayNumber(iso)}</span>
              {marked.has(iso) ? <i className="mini-day__dot" /> : <i className="mini-day__dot is-empty" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}
