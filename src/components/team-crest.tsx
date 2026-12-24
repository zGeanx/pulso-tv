import { MediaImage } from "@/components/media-image";
import type { ApiTeam } from "@/lib/api";
import { cn } from "@/lib/utils";

function initials(name: string): string {
  const [first, second] = name.trim().split(/\s+/).filter(Boolean);
  if (!first) return "·";
  return (second ? `${first[0]}${second[0]}` : first.slice(0, 2)).toUpperCase();
}

/** Escudo do time. O tamanho vem por className (size-9, size-24...). */
export function TeamCrest({ team, className }: { team: ApiTeam; className?: string }) {
  const sources = team.logos?.length ? team.logos : team.logo;
  return (
    <span className={cn("crest", className)}>
      <MediaImage
        src={sources}
        alt=""
        className="size-full bg-transparent"
        fallback={<span className="crest-initials">{initials(team.name)}</span>}
      />
    </span>
  );
}
