'use client'

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { useState } from 'react'
import { AuthProvider } from '@/contexts/AuthContext'

export function Providers({ children }: { children: React.ReactNode }) {
    const [queryClient] = useState(
        () =>
            new QueryClient({
                defaultOptions: {
                    queries: {
                        staleTime: 60 * 1000, // 60 seconds - data considered fresh
                        gcTime: 5 * 60 * 1000, // 5 minutes cache
                        retry: 1,
                        refetchOnWindowFocus: false, // Disabled to reduce API load
                        refetchOnReconnect: true, // Refresh on network reconnect
                    },
                    mutations: {
                        // No global retry - prevents duplicate side-effects
                        // Enable retry per-mutation only for idempotent operations
                    },
                },
            })
    )

    return (
        <QueryClientProvider client={queryClient}>
            <AuthProvider>
                {children}
            </AuthProvider>
            <ReactQueryDevtools initialIsOpen={false} />
        </QueryClientProvider>
    )
}
