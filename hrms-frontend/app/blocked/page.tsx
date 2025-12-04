'use client'

import { useSearchParams } from 'next/navigation'
import { ShieldX, Building2, Wifi, Copy, Check } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Suspense, useMemo, useState } from 'react'

// IPv4 and IPv6 validation regex patterns
const IPV4_REGEX = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/
const IPV6_REGEX = /^(?:[a-fA-F0-9]{1,4}:){7}[a-fA-F0-9]{1,4}$|^::(?:[a-fA-F0-9]{1,4}:){0,6}[a-fA-F0-9]{1,4}$|^(?:[a-fA-F0-9]{1,4}:){1,7}:$|^(?:[a-fA-F0-9]{1,4}:){1,6}:[a-fA-F0-9]{1,4}$|^(?:[a-fA-F0-9]{1,4}:){1,5}(?::[a-fA-F0-9]{1,4}){1,2}$|^(?:[a-fA-F0-9]{1,4}:){1,4}(?::[a-fA-F0-9]{1,4}){1,3}$|^(?:[a-fA-F0-9]{1,4}:){1,3}(?::[a-fA-F0-9]{1,4}){1,4}$|^(?:[a-fA-F0-9]{1,4}:){1,2}(?::[a-fA-F0-9]{1,4}){1,5}$|^[a-fA-F0-9]{1,4}:(?::[a-fA-F0-9]{1,4}){1,6}$|^:(?::[a-fA-F0-9]{1,4}){1,7}$|^::$$/

function isValidIP(ip: string | null): boolean {
    if (!ip || typeof ip !== 'string') return false
    const trimmed = ip.trim()
    return IPV4_REGEX.test(trimmed) || IPV6_REGEX.test(trimmed)
}

function BlockedContent() {
    const searchParams = useSearchParams()
    const rawIp = searchParams.get('ip')
    const [copied, setCopied] = useState(false)
    
    // Validate and sanitize the IP address
    const validatedIp = useMemo(() => {
        if (isValidIP(rawIp)) {
            return rawIp!.trim()
        }
        return null
    }, [rawIp])

    const handleCopyIp = async () => {
        if (validatedIp) {
            try {
                await navigator.clipboard.writeText(validatedIp)
                setCopied(true)
                setTimeout(() => setCopied(false), 2000)
            } catch (err) {
                console.error('Failed to copy IP:', err)
            }
        }
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-red-50 to-orange-50 flex items-center justify-center p-4">
            <Card className="max-w-md w-full shadow-xl border-red-200">
                <CardContent className="pt-8 pb-8 text-center">
                    <div className="mb-6">
                        <div className="mx-auto w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mb-4">
                            <ShieldX className="h-10 w-10 text-red-600" />
                        </div>
                        <h1 className="text-2xl font-bold text-gray-900 mb-2">
                            Access Restricted
                        </h1>
                        <p className="text-gray-600">
                            This system can only be accessed from the office network.
                        </p>
                    </div>

                    <div className="bg-gray-50 rounded-lg p-4 mb-6 space-y-3">
                        <div className="flex items-center gap-3 text-left">
                            <Wifi className="h-5 w-5 text-gray-400 flex-shrink-0" />
                            <div className="flex-1">
                                <p className="text-sm font-medium text-gray-700">Your IP Address</p>
                                <div className="flex items-center gap-2 mt-1">
                                    <p className="text-sm text-gray-500 font-mono">{validatedIp || 'Unknown'}</p>
                                    {validatedIp && (
                                        <button
                                            onClick={handleCopyIp}
                                            className="p-1 text-gray-400 hover:text-gray-600 transition-colors"
                                            title="Copy IP address"
                                        >
                                            {copied ? (
                                                <Check className="h-4 w-4 text-green-600" />
                                            ) : (
                                                <Copy className="h-4 w-4" />
                                            )}
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                        <div className="flex items-center gap-3 text-left">
                            <Building2 className="h-5 w-5 text-gray-400 flex-shrink-0" />
                            <div>
                                <p className="text-sm font-medium text-gray-700">Required</p>
                                <p className="text-sm text-gray-500">Office Network Connection</p>
                            </div>
                        </div>
                    </div>

                    <div className="text-sm text-gray-500">
                        <p>Please connect to the office WiFi or network to access the HRMS.</p>
                        <p className="mt-3">
                            <strong>To request access:</strong>
                        </p>
                        <p className="mt-2">
                            Email <a href="mailto:it@arytech.com?subject=HRMS%20Access%20Request" className="text-blue-600 hover:text-blue-800 font-medium">it@arytech.com</a> with subject "HRMS Access Request" and include your IP address above (use the copy button).
                        </p>
                        <p className="mt-2">
                            If you believe this is an error, contact IT support immediately.
                        </p>
                    </div>
                </CardContent>
            </Card>
        </div>
    )
}

export default function BlockedPage() {
    return (
        <Suspense fallback={
            <div className="min-h-screen bg-gradient-to-br from-red-50 to-orange-50 flex items-center justify-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-600"></div>
            </div>
        }>
            <BlockedContent />
        </Suspense>
    )
}
