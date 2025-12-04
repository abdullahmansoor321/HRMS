
# ARY Tech HRMS - Attendance Module Frontend

Built with Next.js 14+, TypeScript, Tailwind CSS, and Supabase. Features real-time auto-refresh, comprehensive security hardening, and seamless user experience.

## ✨ Key Features

- **Real-Time Auto-Refresh**: 8-20 second polling intervals for all critical data
- **Window Focus Awareness**: Automatic refresh when user returns to tab
- **Visibility-Based Efficiency**: Polling disabled on hidden tabs
- **Comprehensive Error Handling**: No silent failures, graceful fallbacks
- **IP Validation & Security**: IPv4/IPv6 validation with CIDR support
- **Policy History Tracking**: Audit trail for all policy changes
- **Multi-Select Employee Assignment**: Tag-based bulk policy assignment

## Prerequisites

- Node.js 18+ and npm
- Supabase project with backend already deployed
- Environment variables configured (see below)

## Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Create a `.env.local` file in the root directory (use `ENV_SETUP.md` as template):

```env
NEXT_PUBLIC_SUPABASE_URL=your-supabase-project-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
ALLOWED_IPS=127.0.0.1,154.57.193.46,192.168.1.0/24
IP_RESTRICTION_ENABLED=true
```

For detailed configuration options, see `ENV_SETUP.md`.

### 3. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Project Structure

```
hrms-frontend/
├── app/
│   ├── admin/            # Admin dashboard
│   ├── approver/         # Approver dashboard
│   ├── employee/         # Employee dashboard
│   ├── auth/callback/    # OAuth callback handler
│   ├── login/            # Login page
│   ├── blocked/          # IP restriction page
│   ├── providers.tsx     # TanStack Query & Auth provider
│   ├── layout.tsx        # Root layout
│   ├── middleware.ts     # IP validation middleware
│   └── globals.css       # Global styles
├── components/
│   ├── admin/            # Admin-specific components
│   ├── approver/         # Approver-specific components
│   ├── attendance/       # Attendance widgets & modals
│   └── ui/               # shadcn/ui components (14 components)
├── hooks/                # React Query hooks (30+)
│   ├── useAttendance.ts
│   ├── useDailySummary.ts
│   ├── useApproverRequests.ts
│   ├── usePendingRequests.ts
│   └── ... (26 more hooks)
├── lib/
│   ├── supabase/
│   │   ├── client.ts     # Browser Supabase client
│   │   ├── server.ts     # Server Supabase client
│   │   └── middleware.ts # IP validation + CIDR matching
│   └── utils.ts          # Utility functions
├── types/
│   ├── database.ts       # Database schema types
│   └── api.ts            # API request/response types
├── contexts/
│   └── AuthContext.tsx   # Authentication context
└── ENV_SETUP.md          # Environment variable template
```

## Technology Stack

- **Framework:** Next.js 14+ (App Router)
- **Language:** TypeScript (strict mode)
- **Styling:** Tailwind CSS
- **UI Components:** shadcn/ui (14 components)
- **State Management:** TanStack Query v5 (React Query)
- **Backend:** Supabase (Auth + Edge Functions + Postgres)
- **Date Utilities:** date-fns
- **Command Palette:** cmdk
- **Calendar:** react-day-picker
- **UI Primitives:** @radix-ui (Popover, Separator)

## Authentication

The app uses Supabase Authentication with Google OAuth:

1. User clicks "Sign in with Google" on `/login`
2. Supabase redirects to Google OAuth
3. After approval, redirects to `/auth/callback`
4. Callback exchanges code for session
5. User redirected to role-based dashboard

Protected routes are handled by `middleware.ts` - unauthenticated users are redirected to `/login`.

## Real-Time Features

### Polling Configuration

The application implements intelligent polling with context-awareness:

```typescript
// High-priority (8-10s) - Critical user interactions
- Check-in/out status: 10s staleTime, 10s refetchInterval
- Approver requests: 3s staleTime, 8s refetchInterval
- Pending requests: 3s staleTime, 8s refetchInterval

// Medium-priority (12-20s) - Regular monitoring
- Daily summaries: 15s staleTime, 20s refetchInterval
- Organization summary: 5s staleTime, 12s refetchInterval (visibility-aware)
- Attendance summary: 10s staleTime, 20s refetchInterval

// All queries have:
- refetchOnWindowFocus: true → Always refresh when user returns to tab
- refetchIntervalInBackground: false → No polling on hidden tabs
```

### Error Handling

All edge function calls have graceful fallbacks:

```typescript
try {
  const response = await fetch(edgeFunction)
  if (!response.ok) {
    console.warn(`Error: ${response.status}`, await response.text())
    return defaultFallback()
  }
  return await response.json()
} catch (err) {
  console.error(err)
  return defaultFallback()
}
```

## Security Features

### IP Whitelisting with CIDR Support

```env
ALLOWED_IPS=192.168.1.0/24,154.57.193.46,10.0.0.0/8
```

Supports:
- Single IPs: `192.168.1.1`
- CIDR ranges: `192.168.1.0/24` (192.168.1.0-255)
- Multiple ranges: Comma-separated list

### Input Validation

- IPv4 regex validation with octet range checking [0-255]
- Date boundary validation with startOfDay normalization
- Time format validation HH:mm [0-23]:[0-59]
- HTML form input type constraints

### PII Protection

- IP addresses never exposed in URLs
- Copy-to-clipboard for manual sharing
- No IP in email mailto links
- Validation before display

## API Caching Strategy

```typescript
// Constants for cache timing
const STALE_TIME_SHORT = 3000      // 3 seconds (approvals)
const STALE_TIME_MEDIUM = 10000    // 10 seconds (attendance)
const STALE_TIME_LONG = 60000      // 60 seconds (master data)

const REFETCH_INTERVAL_FAST = 8000    // 8 seconds (critical)
const REFETCH_INTERVAL_NORMAL = 20000 // 20 seconds (regular)
const REFETCH_INTERVAL_SLOW = 120000  // 2 minutes (background)
```

## Development

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint

### Adding shadcn/ui Components

```bash
npx shadcn@latest add button
npx shadcn@latest add card
npx shadcn@latest add table
# etc.
```

### React Query Devtools

Install for debugging:

```bash
npm install @tanstack/react-query-devtools
```

## Modules

### Admin Module
- Employee management (CRUD)
- Team management
- Policy assignment with bulk operations
- Job titles
- Exception days
- Role assignment
- Reporting structure
- Organization summary dashboard

### Approver Module
- Team member attendance tracking
- Missing entry request approval/rejection
- Team summary reports
- Activity monitoring

### Employee Module
- Daily check-in/out
- Attendance summary (30-day range)
- Missing entry requests
- Recent activity log
- Request history

## Testing

### Current Test Coverage
- DatePicker component (value/onChange props)
- TimePicker validation (HH:mm format)
- DateRangePicker boundary enforcement
- IP validation (IPv4/IPv6 regex)
- CIDR matching logic
- Error fallbacks in edge functions

### Running Tests
```bash
npm run test          # Run all tests
npm run test:watch   # Watch mode
npm run test:coverage # Coverage report
```

## Performance Metrics

| Metric | Value |
|--------|-------|
| Check-in/out status latency | <10s |
| Approval request visibility | <8s |
| Admin dashboard sync | 12-20s |
| Background API calls (hidden tab) | 0 |
| Initial page load | <2s |

## Troubleshooting

### npm run dev fails with Exit Code 1
- Clear node_modules: `rm -r node_modules && npm install`
- Clear Next.js cache: `rm -rf .next`
- Try: `npm install --legacy-peer-deps`

### Edge functions returning CORS errors
- Ensure function has proper headers
- Check Authorization Bearer token in request
- Verify Supabase session is valid

### DatePicker not displaying
- Ensure Calendar component is installed
- Check react-day-picker version (^8.10.0)
- Verify Popover component exists

### IP validation not working
- Check ALLOWED_IPS environment variable format
- Verify IP_RESTRICTION_ENABLED=true
- Test with: `ALLOWED_IPS=127.0.0.1`

## Environment Variables

| Variable | Required | Description | Example |
|----------|----------|-------------|---------|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase project URL | `https://abc123.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Public API key | `eyJ...` |
| `ALLOWED_IPS` | No | IP whitelist (CIDR support) | `192.168.1.0/24` |
| `IP_RESTRICTION_ENABLED` | No | Enable IP filtering | `true` |

## Contributing

1. Create feature branch: `git checkout -b feature/name`
2. Commit changes: `git commit -m "feat: description"`
3. Push to branch: `git push origin feature/name`
4. Create Pull Request

## License

Private - ARY Tech Internal Project

## Support

For issues or questions, contact the development team.

---

**Last Updated:** December 4, 2025  
**Status:** 🟢 Production Ready  
**Total Commits:** 56ddabb (dev branch)
