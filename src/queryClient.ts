import { QueryClient } from 'react-query';

/**
 * Single shared React Query client for the app.
 * Extracted so screens, tests and future features use the same cache.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // The card list lives in AsyncStorage; a failure is almost never
      // transient, so retrying three times only delays the error state.
      retry: 1,
    },
  },
});
