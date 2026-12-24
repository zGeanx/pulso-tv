import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";
import { Bone } from "@/components/pieces";
import { SignalHelp } from "@/components/watch-player";
import { useDesktop } from "@/hooks/use-catalog";

/** Linha com o que está passando: imagem, título, contexto e situação. */
export function WatchTitle({
  art,
  title,
  sub,
  children,
}: {
  art?: ReactNode;
  title: string;
  sub: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex items-center gap-3 px-4 py-4 lg:gap-5 lg:px-0">
      {art}
      <div className="min-w-0 flex-1">
        <h1 className="wide line-clamp-2 text-balance text-lg font-semibold leading-tight lg:text-2xl 2xl:text-[28px]">
          {title}
        </h1>
        <p className="mt-0.5 truncate text-sm text-secondary lg:text-base">{sub}</p>
      </div>
      {children && <div className="shrink-0 text-right">{children}</div>}
    </div>
  );
}

/** Tudo o que não é controle. No celular fica fechado numa linha, para a lista seguir à vista. */
export function WatchDetails({ label, children }: { label: string; children?: ReactNode }) {
  const desktop = useDesktop();
  return (
    <details open={desktop} className="more px-4 pt-1 lg:px-0 lg:pt-6">
      <summary className="press flex h-11 items-center justify-between text-sm font-medium text-secondary lg:hidden">
        {label}
        <ChevronDown className="size-4" />
      </summary>
      <div className="grid gap-6 pb-4 pt-1">
        {children}
        <SignalHelp />
      </div>
    </details>
  );
}

export function WatchBones() {
  return (
    <div aria-busy="true" aria-label="Carregando">
      <Bone className="aspect-video rounded-none lg:rounded-[14px]" />
      <Bone className="mx-4 mt-5 h-9 w-2/3 lg:mx-0" />
      <Bone className="mx-4 mt-4 h-11 w-1/2 lg:mx-0" />
    </div>
  );
}
