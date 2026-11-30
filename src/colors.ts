const KNOWN: Record<string, string> = {
  Piano: "#9a5a32",
  English: "#c05800",
  IELTS: "#5e7a45",
};

const PALETTE = ["#6b7038", "#8a6a3e", "#a86448", "#6a7f58", "#7a5e3a", "#4f7a55", "#a0603c", "#7d6a3a"];

export function subjectColor(subject: string): string {
  const known = KNOWN[subject];
  if (known) return known;
  let hash = 0;
  for (let index = 0; index < subject.length; index += 1) {
    hash = (hash * 31 + subject.charCodeAt(index)) >>> 0;
  }
  return PALETTE[hash % PALETTE.length];
}
