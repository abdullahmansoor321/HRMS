# ARY Tech HRMS - Attendance Module Frontend

Built with Next.js 14+, TypeScript, Tailwind CSS, and Supabase.

## Prerequisites

- Node.js 18+ and npm
- Supabase project with backend already deployed

## Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Create a `.env.local` file in the root directory:

```env
NEXT_PUBLIC_SUPABASE_URL=your-supabase-project-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
```

Replace with your actual Supabase credentials.

### 3. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Project Structure

```
hrms-frontend/
├── app/
│   ├── auth/callback/     # OAuth callback handler
│   ├── login/            # Login page
│   ├── dashboard/        # Dashboard pages (to be implemented)
│   ├── providers.tsx     # TanStack Query provider
│   ├── layout.tsx        # Root layout
│   └── globals.css       # Global styles
├── lib/
│   ├── supabase/
│   │   ├── client.ts     # Browser Supabase client
│   │   ├── server.ts     # Server Supabase client
│   │   └── middleware.ts # Auth middleware helper
│   └── utils.ts          # Utility functions (shadcn)
├── types/
│   ├── database.ts       # Database schema types
│   └── api.ts            # API request/response types
├── components/
│   └── ui/               # shadcn/ui components
├── middleware.ts         # Next.js middleware for auth
└── ENV_SETUP.md          # Environment variable template
```

## Technology Stack

- **Framework:** Next.js 14+ (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS
- **UI Components:** shadcn/ui
- **State Management:** TanStack Query v5
- **Backend:** Supabase (Auth + Edge Functions)
- **Date Utilities:** date-fns

## Authentication

The app uses Supabase Authentication with Google OAuth:

1. User clicks "Sign in with Google" on `/login`
2. Supabase redirects to Google OAuth
3. After approval, redirects to `/auth/callback`
4. Callback exchanges code for session
5. User redirected to `/dashboard`

Protected routes are handled by `middleware.ts` - unauthenticated users are redirected to `/login`.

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

## Next Steps

- [ ] Implement Employee Dashboard
- [ ] Implement Approver Dashboard
- [ ] Implement Admin Dashboard
- [ ] Add attendance check-in/out functionality
- [ ] Create missing entry request forms
- [ ] Build summary tables and reports

## Environment Variables

| Variable | Description |
|----------|-------------|
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Your Supabase anonymous/public API key |

## License

Private - ARY Tech Internal Project
