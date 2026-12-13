import { Music2, MicVocal, Trophy, Drama, Sparkles } from "lucide-react";
import type { EventCategory } from "../../services/events";
export const categories = {
  Concert: Music2,
  Conference: MicVocal,
  Sports: Trophy,
  Theatre: Drama,
  Other: Sparkles,
};
export const names = Object.keys(categories) as EventCategory[];
export function Visual({ category }: { category: EventCategory }) {
  const Icon = categories[category];
  return (
    <div className={"visual " + category}>
      <div className="motif" aria-hidden="true">
        {Array.from({ length: 12 }, (_, i) => (
          <i
            key={i}
            style={{
              transform:
                "rotate(" + i * 9 + "deg) scale(" + (1 + i * 0.09) + ")",
            }}
          />
        ))}
      </div>
      <Icon strokeWidth={1.6} />
      <span>{category}</span>
    </div>
  );
}
