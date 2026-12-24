import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { supportsPageTransitions, transitionTypes } from "./lib/page-transition";
import { routeTree } from "./routeTree.gen";
export const getRouter = () => {
  const queryClient = new QueryClient();
  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    defaultPreload: "intent",
    ...(supportsPageTransitions ? { defaultViewTransition: { types: transitionTypes } } : {}),
    defaultPreloadStaleTime: 0,
  });
  return router;
};
