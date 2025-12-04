import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

// ============================================
// IP RESTRICTION CONFIGURATION
// Configure via environment variables for production
// ============================================

// IMPORTANT: IPv6 addresses are NOT currently supported for IP restriction.
// If you need to restrict by IPv6, consider using a reverse proxy or WAF.
// The ALLOWED_IPS configuration below should only contain IPv4 addresses or IPv4 CIDR ranges.
// Example: ALLOWED_IPS=127.0.0.1,192.168.1.0/24,154.57.193.46
// IPv6 addresses like ::1 or 2001:db8::1 will be rejected by the validation logic.

// Comma-separated list of allowed IPv4 IPs and CIDR ranges (set in .env)
// Example: ALLOWED_IPS=127.0.0.1,::1,154.57.193.46
const ALLOWED_IPS: string[] = process.env.ALLOWED_IPS
    ? process.env.ALLOWED_IPS.split(',').map(ip => ip.trim())
    : [
        '127.0.0.1',        // Localhost IPv4 (fallback for dev)
        '::1',              // WARNING: IPv6 localhost - will be rejected; use only for dev testing
    ]

// Enable/disable IP restriction (default: enabled in production)
const IP_RESTRICTION_ENABLED = process.env.IP_RESTRICTION_ENABLED !== 'false'

// ============================================
// IP DETECTION UTILITIES
// ============================================
function getClientIP(request: NextRequest): string {
    // Priority order for IP headers (handles various proxies/CDNs)
    const ipHeaders = [
        'x-original-forwarded-for',  // Dev tunnels
        'cf-connecting-ip',          // Cloudflare
        'x-real-ip',                 // Nginx
        'x-forwarded-for',           // Standard proxy header
        'x-vercel-forwarded-for',    // Vercel
        'true-client-ip',            // Akamai/Cloudflare Enterprise
    ]

    for (const header of ipHeaders) {
        const value = request.headers.get(header)
        if (value) {
            // x-forwarded-for can contain multiple IPs; first is the client
            return value.split(',')[0].trim()
        }
    }

    return '0.0.0.0'
}

function isIPAllowed(ip: string): boolean {
    if (!IP_RESTRICTION_ENABLED) return true
    
    // Check exact match
    if (ALLOWED_IPS.includes(ip)) return true
    
    // Check CIDR notation support (e.g., 192.168.1.0/24)
    for (const allowedIP of ALLOWED_IPS) {
        if (allowedIP.includes('/') && isIPInCIDR(ip, allowedIP)) {
            return true
        }
    }
    
    return false
}

function isIPInCIDR(ip: string, cidr: string): boolean {
    try {
        const [range, bits] = cidr.split('/')
        
        // Validate CIDR notation exists
        if (!range || !bits) {
            console.error(`Invalid CIDR format: ${cidr} - expected "IP/BITS"`)
            return false
        }
        
        const bitsNum = parseInt(bits, 10)
        
        // Validate CIDR bits are in valid range [0, 32] for IPv4
        if (isNaN(bitsNum) || bitsNum < 0 || bitsNum > 32) {
            console.error(`Invalid CIDR prefix length: ${bits} - must be 0-32`)
            return false
        }
        
        // Calculate network mask using left shift for clarity
        // (0xFFFFFFFF << (32 - bitsNum)) >>> 0 creates mask, then shift right to ensure unsigned
        const mask = (0xFFFFFFFF << (32 - bitsNum)) >>> 0
        const ipNum = ipToNumber(ip)
        const rangeNum = ipToNumber(range)
        
        return (ipNum & mask) === (rangeNum & mask)
    } catch (err) {
        // Log validation errors and reject the IP (fail-safe: deny on invalid input)
        console.error(`CIDR matching error for IP ${ip} against range ${cidr}:`, err)
        return false
    }
}

function ipToNumber(ip: string): number {
    // Reject IPv6 addresses (contain ':')
    if (ip.includes(':')) {
        throw new Error(`IPv6 addresses not supported for CIDR matching: ${ip}`)
    }

    // Validate IPv4 format: must have exactly 4 octets separated by '.'
    const parts = ip.split('.')
    if (parts.length !== 4) {
        throw new Error(`Invalid IPv4 format: ${ip} - expected 4 octets, got ${parts.length}`)
    }

    // Parse each octet and validate range [0, 255]
    const octets: number[] = []
    for (let i = 0; i < parts.length; i++) {
        const num = parseInt(parts[i], 10)
        
        if (isNaN(num)) {
            throw new Error(`Invalid octet at position ${i}: "${parts[i]}" is not a number`)
        }
        
        if (num < 0 || num > 255 || !Number.isInteger(num)) {
            throw new Error(`Octet at position ${i} out of range [0-255]: ${num}`)
        }
        
        octets.push(num)
    }

    // Compute 32-bit unsigned integer value safely
    // Using >>> 0 ensures unsigned 32-bit result (JavaScript bitwise ops return signed ints)
    return ((octets[0] << 24) | (octets[1] << 16) | (octets[2] << 8) | octets[3]) >>> 0
    
    // Note: For production systems requiring IPv6 support or more robust IP parsing,
    // consider using a dedicated IP library like 'ip' or 'ipaddr.js' npm packages
}

export async function updateSession(request: NextRequest) {
    // Check IP restriction first (before any other logic)
    const clientIP = getClientIP(request)
    
    // Allow access to the blocked page itself
    if (!isIPAllowed(clientIP) && !request.nextUrl.pathname.startsWith('/blocked')) {
        const url = request.nextUrl.clone()
        url.pathname = '/blocked'
        url.searchParams.set('ip', clientIP)
        return NextResponse.redirect(url)
    }

    let supabaseResponse = NextResponse.next({
        request,
    })

    const supabase = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
            cookies: {
                getAll() {
                    return request.cookies.getAll()
                },
                setAll(cookiesToSet) {
                    cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
                    supabaseResponse = NextResponse.next({
                        request,
                    })
                    cookiesToSet.forEach(({ name, value, options }) =>
                        supabaseResponse.cookies.set(name, value, options)
                    )
                },
            },
        }
    )

    // IMPORTANT: Avoid writing invalidated data to the cache by ensuring
    // session is fresh before responding
    const {
        data: { user },
    } = await supabase.auth.getUser()

    // Protected routes logic - redirect to login if not authenticated
    if (!user && !request.nextUrl.pathname.startsWith('/login') && !request.nextUrl.pathname.startsWith('/blocked')) {
        const url = request.nextUrl.clone()
        url.pathname = '/login'
        return NextResponse.redirect(url)
    }

    // Redirect to dashboard if user is logged in and trying to access login page
    if (user && request.nextUrl.pathname === '/login') {
        const url = request.nextUrl.clone()
        url.pathname = '/dashboard'
        return NextResponse.redirect(url)
    }

    return supabaseResponse
}
