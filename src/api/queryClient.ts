import { QueryClient } from '@tanstack/react-query'

import { isApiError } from './errors'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Retry network failures and 5xx (e.g. a cold-starting backend); 4xx will not change on retry.
      retry: (failureCount, error) =>
        failureCount < 2 && (!isApiError(error) || error.status === 0 || error.status >= 500),
      refetchOnWindowFocus: false,
    },
  },
})
