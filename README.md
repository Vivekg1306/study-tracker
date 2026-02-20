# Study Tracker - Stage-1 Manual-First

A comprehensive study tracking application that helps you manage skills, topics, sessions, and timetables. Built with React, TypeScript, Express, and Supabase.

## Features

✅ **Skills Management** - Create and track multiple skills
✅ **Hierarchical Topics** - Organize learning with roadmaps and subtopics
✅ **Manual Session Logging** - Log study time with retro-dating support
✅ **Progress Tracking** - Real-time progress calculations with ETA
✅ **Mark Topics Complete** - Track completion with optional time logging
✅ **Weekly Timetable** - Plan and track recurring study slots
✅ **Quick Add Buttons** - Fast session logging (15m, 30m, 1h)
✅ **CSV Export** - Download session history for analysis
✅ **Beautiful UI** - Modern, responsive design with Tailwind CSS

## Tech Stack

### Frontend
- **React 18** with TypeScript
- **Vite** for blazing-fast development
- **Tailwind CSS** for styling
- **TanStack Query** for data fetching
- **React Router** for navigation
- **Zustand** for state management

### Backend
- **Node.js** with TypeScript
- **Express** for REST API
- **Supabase** for database and authentication
- **Zod** for validation

### Database
- **PostgreSQL** (via Supabase)
- **Row Level Security** (RLS) enabled

### Deployment
- **Vercel** for frontend hosting
- **Vercel Serverless** or **Render** for backend
- **Supabase** (free tier) for database & auth

## Project Structure

```
study-tracker/
├── apps/
│   ├── api/                 # Backend API (Express + TypeScript)
│   │   ├── src/
│   │   │   ├── routes/      # API routes
│   │   │   ├── middleware/  # Auth & error handling
│   │   │   ├── services/    # Business logic
│   │   │   └── __tests__/   # Unit tests
│   │   └── package.json
│   └── web/                 # Frontend (React + TypeScript)
│       ├── src/
│       │   ├── pages/       # Page components
│       │   ├── components/  # Reusable components
│       │   ├── lib/         # API client & utilities
│       │   └── stores/      # Zustand stores
│       └── package.json
├── db/
│   └── migrations/          # SQL migration files
├── .github/
│   └── workflows/           # CI/CD workflows
└── package.json             # Monorepo root
```

## Getting Started

### Prerequisites

- **Node.js** 18+ 
- **pnpm** 8+
- **Supabase account** (free tier)
- **Vercel account** (optional, for deployment)

### 1. Clone the Repository

```bash
git clone https://github.com/yourusername/study-tracker.git
cd study-tracker
```

### 2. Install Dependencies

```bash
pnpm install
```

### 3. Setup Supabase

1. Create a new project at [supabase.com](https://supabase.com)
2. Go to **SQL Editor** and run the migration:
   ```bash
   # Copy contents from db/migrations/001_initial_schema.sql
   # Paste and run in Supabase SQL Editor
   ```
3. Get your project keys from **Settings → API**:
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_KEY`

### 4. Configure Environment Variables

**Backend** (`apps/api/.env`):
```env
PORT=3001
NODE_ENV=development

SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_KEY=your-service-role-key
SUPABASE_ANON_KEY=your-anon-key
SUPABASE_JWT_SECRET=your-jwt-secret
```

**Frontend** (`apps/web/.env`):
```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

### 5. Run Development Servers

Start both frontend and backend:
```bash
pnpm dev
```

Or run separately:
```bash
# Terminal 1 - Backend
pnpm dev:api

# Terminal 2 - Frontend
pnpm dev:web
```

The app will be available at:
- **Frontend**: http://localhost:3000
- **Backend**: http://localhost:3001

## Database Schema

### Core Tables

- **skills** - Top-level skills being learned
- **roadmaps** - Learning roadmaps for organizing topics
- **topics** - Topics and subtopics (hierarchical)
- **sessions** - Manual time log entries
- **timetables** - Weekly study timetables
- **slots** - Recurring time slots in timetables
- **slot_instances** - History of slot completions

See `db/migrations/001_initial_schema.sql` for full schema.

## API Endpoints

### Skills
- `POST /api/skills` - Create skill
- `GET /api/skills` - List skills
- `GET /api/skills/:id` - Get skill details
- `GET /api/skills/:skillId/topics` - Get topics for skill
- `GET /api/skills/:skillId/progress` - Get progress calculation
- `GET /api/skills/:skillId/sessions` - Get sessions for skill

### Topics
- `POST /api/roadmaps/:roadmapId/topics` - Create topic
- `POST /api/topics/:topicId/complete` - Mark topic complete

### Sessions
- `POST /api/sessions` - Log a session
- `GET /api/sessions?skillId=&from=&to=` - Get sessions with filters

### Timetables
- `POST /api/timetables` - Create timetable
- `GET /api/timetables` - List timetables
- `POST /api/timetables/:id/slots` - Add slot
- `GET /api/timetables/:id/week?startDate=` - Get week view
- `POST /api/timetables/:id/slots/:slotId/mark-done` - Mark slot done

## Testing

### Run All Tests
```bash
pnpm test
```

### Run Backend Tests Only
```bash
pnpm --filter api test
```

### Run with Coverage
```bash
pnpm --filter api test --coverage
```

## Linting & Formatting

```bash
# Lint all code
pnpm lint

# Format all code
pnpm format
```

## Deployment

### Deploy to Vercel (Frontend + Serverless Backend)

1. **Connect GitHub Repository**
   - Go to [vercel.com](https://vercel.com)
   - Import your GitHub repository
   
2. **Configure Build Settings**
   - Framework Preset: `Vite`
   - Root Directory: `apps/web`
   - Build Command: `pnpm build`
   - Output Directory: `dist`

3. **Add Environment Variables**
   ```
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key
   SUPABASE_SERVICE_KEY=your-service-role-key (Secret)
   ```

4. **Deploy**
   ```bash
   git push origin main
   ```
   Vercel will auto-deploy on push.

### Alternative: Deploy Backend to Render

1. **Create Web Service**
   - Go to [render.com](https://render.com)
   - Connect your repository
   - Select `apps/api` as root directory

2. **Configure Build**
   - Build Command: `pnpm install && pnpm build`
   - Start Command: `pnpm start`
   
3. **Add Environment Variables**
   ```
   PORT=3001
   NODE_ENV=production
   SUPABASE_URL=...
   SUPABASE_SERVICE_KEY=...
   SUPABASE_ANON_KEY=...
   ```

4. **Update Frontend API URL**
   - In `apps/web/src/lib/api.ts`, update `API_BASE_URL` to your Render URL

## Seeding Data

Run the seed script to populate with sample data:

```bash
pnpm --filter api tsx scripts/seed.ts
```

See `apps/api/scripts/seed.ts` for details.

## Features Roadmap

### Stage 1 (Current) ✅
- Manual time logging
- Progress tracking
- Timetable management
- Mark topics complete

### Stage 2 (Future)
- AI-powered roadmap generation
- Smart reminders & notifications
- Analytics & reports
- Mobile app
- Collaborative learning

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

See `.github/PULL_REQUEST_TEMPLATE.md` for PR guidelines.

## License

MIT License - see LICENSE file for details

## Support

- **Issues**: [GitHub Issues](https://github.com/yourusername/study-tracker/issues)
- **Discussions**: [GitHub Discussions](https://github.com/yourusername/study-tracker/discussions)

## Acknowledgments

- Built with [Vite](https://vitejs.dev/)
- UI powered by [Tailwind CSS](https://tailwindcss.com/)
- Database & Auth by [Supabase](https://supabase.com/)
- Deployed on [Vercel](https://vercel.com/)

---

Made with ❤️ for learners everywhere

