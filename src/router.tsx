import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

export const getRouter = () => {
  // One client per request: a module-level QueryClient leaks cached data between SSR requests.
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 1000 * 60, // 1 min tak data cache mein rahega -> 0ms tab switching
        gcTime: 1000 * 60 * 10, // 10 min tak memory mein keep-alive
        refetchOnWindowFocus: false, // iPhone par app/tab switch karte waqt lag nahi hoga
        retry: 1,
      },
    },
  });

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    defaultPreload: "intent", // Touch start hote hi next route preload ho jayega
    defaultPreloadStaleTime: 30_000,
  });

  return router;
};
