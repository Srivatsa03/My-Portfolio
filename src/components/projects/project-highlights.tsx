import type { ProjectHighlight } from "@/lib/projects";

// The two or three numbers a recruiter should leave with, in plain words.
// The full results table with sources sits in the technical details.
export function ProjectHighlights({ items }: { items: ProjectHighlight[] }) {
  if (items.length === 0) return null;
  return (
    <div className="not-prose my-8 grid grid-cols-1 gap-3 sm:grid-cols-3">
      {items.map((h) => (
        <div key={h.label} className="glass-chip rounded-[1.25rem] p-4">
          <p className="text-2xl font-bold tabular-nums tracking-tight text-foreground">{h.value}</p>
          <p className="mt-1 text-sm leading-snug text-foreground/80">{h.label}</p>
        </div>
      ))}
    </div>
  );
}
