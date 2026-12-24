import { createFileRoute, Outlet } from "@tanstack/react-router";
import { WatchPanel } from "@/components/watch-panel";
/** Layout de /canal e /evento: a lista ao lado não desmonta ao trocar o que está passando. */
export const Route = createFileRoute("/_watch")({ component: WatchLayout });
function WatchLayout() {
  return (
    <div className="watch">
      <div className="watch-main">
        <Outlet />
      </div>
      <WatchPanel />
    </div>
  );
}
