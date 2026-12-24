import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { type ReactNode } from "react";
import appCss from "../styles.css?url";
import { AdsNotice } from "../components/ads-notice";
import { Empty, Retry } from "../components/pieces";
import { PulsoShell } from "../components/pulso-shell";
import { THEME_INIT_SCRIPT } from "../lib/theme";
function NotFoundComponent() {
  return (
    <Empty title="Esta página não existe" text="O endereço mudou ou foi digitado errado.">
      <Link to="/" className="btn btn-primary press">
        Ir para o início
      </Link>
    </Empty>
  );
}
function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  return (
    <Empty title="Esta página não carregou" text="Tente de novo ou volte ao início.">
      <Retry
        onClick={() => {
          router.invalidate();
          reset();
        }}
      />
      <a href="/" className="btn press">
        Ir para o início
      </a>
    </Empty>
  );
}
export const Route = createRootRouteWithContext<{
  queryClient: QueryClient;
}>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      {
        name: "viewport",
        content:
          "width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content",
      },
      { name: "color-scheme", content: "dark light" },
      { name: "theme-color", content: "#0b0e13" },
      { title: "Pulso TV" },
      { name: "description", content: "TV aberta, canais e transmissões ao vivo." },
      { name: "author", content: "Pulso TV" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@100..125,400..700&display=swap",
      },
      { rel: "icon", href: "/favicon.ico?v=2", sizes: "any" },
      { rel: "icon", type: "image/png", sizes: "32x32", href: "/favicon-32x32.png?v=2" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png?v=2" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});
function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        <HeadContent />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body>
        {children}
        <script
          dangerouslySetInnerHTML={{
            __html:
              'if("serviceWorker"in navigator){navigator.serviceWorker.register("/sw.js").catch(function(error){console.error(error)})}',
          }}
        />
        <Scripts />
      </body>
    </html>
  );
}
function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  return (
    <QueryClientProvider client={queryClient}>
      <PulsoShell>
        <Outlet />
      </PulsoShell>
      <AdsNotice />
    </QueryClientProvider>
  );
}
