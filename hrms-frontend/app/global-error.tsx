'use client'

/**
 * Global Error Boundary
 * 
 * This catches errors in the root layout itself.
 * It must define its own <html> and <body> tags because the root layout
 * has already failed to render.
 * 
 * This is a fallback of last resort - it should rarely be triggered.
 */

export default function GlobalError({
    error,
    reset,
}: {
    error: Error & { digest?: string }
    reset: () => void
}) {
    return (
        <html lang="en">
            <body style={{
                backgroundColor: '#0a0a0a',
                color: '#fafafa',
                fontFamily: 'system-ui, sans-serif',
                minHeight: '100vh',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: 0,
                padding: '1rem',
            }}>
                <div style={{
                    textAlign: 'center',
                    maxWidth: '400px',
                }}>
                    {/* Error Icon */}
                    <div style={{
                        width: '64px',
                        height: '64px',
                        borderRadius: '50%',
                        backgroundColor: 'rgba(239, 68, 68, 0.1)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        margin: '0 auto 1.5rem',
                        fontSize: '2rem',
                    }}>
                        ⚠️
                    </div>

                    <h2 style={{
                        fontSize: '1.5rem',
                        fontWeight: 600,
                        marginBottom: '0.5rem',
                    }}>
                        Critical Error
                    </h2>

                    <p style={{
                        color: '#a1a1aa',
                        marginBottom: '1.5rem',
                        fontSize: '0.875rem',
                    }}>
                        The application failed to load. Please try refreshing the page.
                    </p>

                    {/* Retry Button */}
                    <button
                        onClick={reset}
                        style={{
                            backgroundColor: '#3b82f6',
                            color: 'white',
                            border: 'none',
                            padding: '0.75rem 1.5rem',
                            borderRadius: '0.5rem',
                            fontSize: '0.875rem',
                            fontWeight: 500,
                            cursor: 'pointer',
                            marginRight: '0.5rem',
                        }}
                    >
                        Try Again
                    </button>

                    {/* Reload Button */}
                    <button
                        onClick={() => window.location.reload()}
                        style={{
                            backgroundColor: 'transparent',
                            color: '#a1a1aa',
                            border: '1px solid #27272a',
                            padding: '0.75rem 1.5rem',
                            borderRadius: '0.5rem',
                            fontSize: '0.875rem',
                            fontWeight: 500,
                            cursor: 'pointer',
                        }}
                    >
                        Reload Page
                    </button>
                </div>
            </body>
        </html>
    )
}
