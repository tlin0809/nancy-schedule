import { useRef, useState } from "react";
import { MiniCalendar } from "./MiniCalendar";
import { normalizeStore, storeToJson } from "../storage";
import type { Store } from "../types";

export function Rail({
  month,
  onMonthChange,
  selected,
  onSelect,
  marked,
  today,
  store,
  onRestore,
  onMessage,
}: {
  month: string;
  onMonthChange: (iso: string) => void;
  selected: string;
  onSelect: (iso: string) => void;
  marked: Set<string>;
  today: string;
  store: Store;
  onRestore: (store: Store) => void;
  onMessage: (message: string) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<Store | null>(null);

  function download() {
    const blob = new Blob([storeToJson(store)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "nancys-schedule.json";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    onMessage("Backup downloaded.");
  }

  return (
    <div className="rail__inner">
      <MiniCalendar
        month={month}
        onMonthChange={onMonthChange}
        selected={selected}
        onSelect={onSelect}
        marked={marked}
        today={today}
      />
      <div className="rail__backup">
        <p>Saved in this browser. A backup file can move the schedule to your iPad, laptop, or phone.</p>
        {pending ? (
          <div className="restore-confirm">
            <p>Replace every class on this device with that backup?</p>
            <div className="restore-confirm__actions">
              <button
                type="button"
                className="primary"
                onClick={() => {
                  onRestore(pending);
                  setPending(null);
                }}
              >
                Replace
              </button>
              <button type="button" className="ghost" onClick={() => setPending(null)}>
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <div className="restore-confirm__actions">
            <button type="button" className="ghost" onClick={download}>
              Download backup
            </button>
            <button type="button" className="ghost" onClick={() => fileRef.current?.click()}>
              Restore backup
            </button>
          </div>
        )}
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (!file) return;
            void file.text().then((text) => {
              try {
                const parsed = normalizeStore(JSON.parse(text));
                if (!parsed) {
                  onMessage("That file is not a Nancy's Schedule backup.");
                  return;
                }
                setPending(parsed);
              } catch {
                onMessage("That file is not a Nancy's Schedule backup.");
              }
            });
          }}
        />
      </div>
    </div>
  );
}
