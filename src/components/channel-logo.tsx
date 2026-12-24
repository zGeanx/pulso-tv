import type { CSSProperties } from "react";
import { MediaImage } from "@/components/media-image";
import type { ApiChannel } from "@/lib/api";
import { logoTone } from "@/lib/colors";
import { cn } from "@/lib/utils";

/**
 * Logo sobre a placa em que ele é legível. Canais numerados dividem o mesmo logo, então o número
 * aparece ao lado; `brand` esconde o número quando o logo vale pela marca inteira.
 */
export function ChannelLogo({
  channel,
  brand,
  className,
}: {
  channel: ApiChannel;
  brand?: boolean;
  className?: string;
}) {
  const tone = logoTone(channel);
  // Logo fora do mapa vem da outra fonte e já traz o número desenhado.
  const number = !brand && tone && /\s(\d+)$/.exec(channel.name)?.[1];
  const [w, h, x, y, ratio] = tone?.fit ?? [];
  const fit = { "--w": w, "--h": h, "--x": x, "--y": y, "--ratio": ratio } as CSSProperties;
  return (
    <span
      className={cn("channel-logo", className)}
      data-plate={tone?.plate ?? "dark"}
      style={ratio ? fit : undefined}
    >
      <MediaImage
        src={channel.logo_url}
        alt=""
        className="channel-logo-box h-full min-w-0 flex-1 bg-transparent"
        {...(ratio ? { imgClassName: "channel-logo-fit" } : {})}
        fallback={<span className="channel-logo-name">{channel.name}</span>}
      />
      {number && <b>{number}</b>}
    </span>
  );
}
