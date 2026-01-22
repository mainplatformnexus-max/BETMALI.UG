# Betmali - Sports Betting Application

## Overview
Betmali is a sports betting web application built with React, TypeScript, and Vite. It features live sports betting, virtual betting, user authentication via Firebase, and a modern dark-themed UI.

## Tech Stack
- **Frontend**: React 18, TypeScript, Vite
- **Styling**: TailwindCSS, shadcn/ui components
- **State Management**: React Context, TanStack Query
- **Routing**: React Router DOM v6
- **Authentication**: Firebase Auth with Realtime Database
- **UI Components**: Radix UI primitives

## Project Structure
```
src/
├── components/       # Reusable UI components
│   ├── ui/          # shadcn/ui base components
│   ├── icons/       # Custom icon components
│   └── ...          # Feature-specific components
├── contexts/        # React Context providers (Auth, Betslip, etc.)
├── hooks/           # Custom React hooks
├── lib/             # Utilities and Firebase config
├── pages/           # Route page components
└── assets/          # Static assets
```

## Key Features
- Live sports betting with real-time odds
- Virtual soccer betting with external API proxy
- User authentication (login/register)
- Betslip management
- User dashboard and account management
- Mobile-responsive design

## Development
The app runs on port 5000 using Vite's development server. The virtual soccer data is fetched via a Vite proxy that forwards requests to the external API to avoid CORS issues.

### Running the App
```bash
npm run dev
```

### Building for Production
```bash
npm run build
```

## Environment Variables (Optional)
Firebase configuration uses fallback defaults but can be overridden with:
- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_DATABASE_URL`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`
- `VITE_FIREBASE_MEASUREMENT_ID`

## Recent Changes
- Migrated from Lovable to Replit environment
- Removed Supabase Edge Functions dependency
- Added Vite proxy for external API calls
- Updated port from 8080 to 5000 for Replit compatibility
- Moved Firebase config to support environment variables
