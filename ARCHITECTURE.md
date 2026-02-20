# 🏗️ Study Tracker - Architecture Documentation

## 📋 Table of Contents
1. [System Overview](#system-overview)
2. [Architecture Diagram](#architecture-diagram)
3. [Technology Stack](#technology-stack)
4. [Application Structure](#application-structure)
5. [Data Flow](#data-flow)
6. [API Architecture](#api-architecture)
7. [Frontend Architecture](#frontend-architecture)
8. [Database Architecture](#database-architecture)
9. [Security Architecture](#security-architecture)
10. [Deployment Architecture](#deployment-architecture)

---

## 🎯 System Overview

**Study Tracker** is a comprehensive learning management platform that helps users track their study progress, manage skills, organize topics, and gamify their learning journey.

### Core Capabilities
- **Skills Management**: Create and track multiple learning skills
- **Hierarchical Learning**: Organize topics with roadmaps and subtopics
- **Session Tracking**: Manual time logging with retro-dating
- **Progress Analytics**: Real-time progress calculations and insights
- **Gamification**: XP, levels, streaks, achievements, and badges
- **AI Features**: Quiz generation, flashcards, learning plans, chat companion
- **Notes System**: Rich note-taking with attachments and full-text search
- **Timetable Management**: Weekly recurring study slots
- **Portfolio Export**: Generate PDF portfolios of learning achievements

---

## 🏛️ Architecture Diagram

```mermaid
graph TB
    subgraph "Client Layer"
        WEB[React Web App<br/>Port 3000]
        MOBILE[Mobile App<br/>Future]
    end
    
    subgraph "API Gateway Layer"
        API[Express API Server<br/>Port 3001]
        AUTH[Auth Middleware]
        ERROR[Error Handler]
    end
    
    subgraph "Service Layer"
        SKILLS[Skills Service]
        SESSIONS[Sessions Service]
        AI[AI Service<br/>Gemini/GPT]
        GAMIFY[Gamification Service]
        NOTES[Notes Service]
        QUIZ[Quiz Service]
        FLASH[Flashcard Service]
        CHAT[Chat Service]
    end
    
    subgraph "Data Layer"
        SUPABASE[(Supabase<br/>PostgreSQL)]
        STORAGE[(Supabase Storage<br/>Files/Images)]
        CACHE[(Redis Cache<br/>Future)]
    end
    
    subgraph "External Services"
        GEMINI[Google Gemini API]
        GPT[OpenAI GPT API]
        EMAIL[Email Service<br/>Future]
        CALENDAR[Calendar APIs<br/>Google/Outlook]
    end
    
    WEB -->|HTTPS| API
    MOBILE -->|HTTPS| API
    API --> AUTH
    AUTH --> ERROR
    ERROR --> SKILLS
    ERROR --> SESSIONS
    ERROR --> AI
    ERROR --> GAMIFY
    ERROR --> NOTES
    ERROR --> QUIZ
    ERROR --> FLASH
    ERROR --> CHAT
    
    SKILLS --> SUPABASE
    SESSIONS --> SUPABASE
    GAMIFY --> SUPABASE
    NOTES --> SUPABASE
    NOTES --> STORAGE
    QUIZ --> SUPABASE
    FLASH --> SUPABASE
    CHAT --> SUPABASE
    
    AI --> GEMINI
    AI --> GPT
    QUIZ --> AI
    FLASH --> AI
    CHAT --> AI
    
    CHAT --> CALENDAR
    NOTES --> STORAGE
    
    style WEB fill:#4F46E5,color:#fff
    style API fill:#10B981,color:#fff
    style SUPABASE fill:#3ECF8E,color:#fff
    style AI fill:#F59E0B,color:#fff
```

---

## 🛠️ Technology Stack

### Frontend
| Technology | Version | Purpose |
|------------|---------|---------|
| React | 18+ | UI Framework |
| TypeScript | 5.3+ | Type Safety |
| Vite | Latest | Build Tool & Dev Server |
| Tailwind CSS | Latest | Styling |
| TanStack Query | Latest | Data Fetching & Caching |
| React Router | Latest | Client-side Routing |
| Zustand | Latest | State Management |
| Axios | Latest | HTTP Client |

### Backend
| Technology | Version | Purpose |
|------------|---------|---------|
| Node.js | 18+ | Runtime |
| Express | Latest | Web Framework |
| TypeScript | 5.3+ | Type Safety |
| Zod | Latest | Schema Validation |
| Supabase Client | Latest | Database & Auth Client |

### Database & Infrastructure
| Technology | Purpose |
|------------|--------|
| PostgreSQL (Supabase) | Primary Database |
| Supabase Auth | Authentication & Authorization |
| Supabase Storage | File Storage |
| Row Level Security (RLS) | Database-level Security |

### AI & External Services
| Service | Purpose |
|---------|---------|
| Google Gemini API | AI Features (Quizzes, Summaries, Chat) |
| OpenAI GPT API | Alternative AI Provider |
| Calendar APIs | Google Calendar, Outlook Integration |

---

## 📁 Application Structure

### Monorepo Layout
```
study-tracker/
├── apps/
│   ├── api/                    # Backend API
│   │   ├── src/
│   │   │   ├── index.ts        # Express app entry
│   │   │   ├── routes/         # API route handlers
│   │   │   │   ├── skills.ts
│   │   │   │   ├── sessions.ts
│   │   │   │   ├── topics.ts
│   │   │   │   ├── timetables.ts
│   │   │   │   ├── analytics.ts
│   │   │   │   ├── gamification.ts
│   │   │   │   ├── quizzes.ts
│   │   │   │   ├── notes.ts
│   │   │   │   ├── flashcards.ts
│   │   │   │   ├── ai.ts
│   │   │   │   ├── chat.ts
│   │   │   │   ├── portfolio.ts
│   │   │   │   ├── journal.ts
│   │   │   │   └── profile.ts
│   │   │   ├── services/       # Business logic
│   │   │   │   ├── aiService.ts
│   │   │   │   ├── quizService.ts
│   │   │   │   ├── progressService.ts
│   │   │   │   ├── flashcardService.ts
│   │   │   │   └── ...
│   │   │   ├── middleware/     # Express middleware
│   │   │   │   ├── auth.ts
│   │   │   │   └── errorHandler.ts
│   │   │   ├── lib/            # Utilities
│   │   │   │   └── supabase.ts
│   │   │   └── __tests__/      # Unit tests
│   │   └── package.json
│   │
│   └── web/                    # Frontend App
│       ├── src/
│       │   ├── main.tsx        # React entry
│       │   ├── App.tsx         # Router setup
│       │   ├── pages/          # Page components
│       │   │   ├── Dashboard.tsx
│       │   │   ├── SkillDetail.tsx
│       │   │   ├── Timetable.tsx
│       │   │   ├── Analytics.tsx
│       │   │   ├── Quiz.tsx
│       │   │   ├── NotesLibrary.tsx
│       │   │   ├── Flashcards.tsx
│       │   │   ├── Portfolio.tsx
│       │   │   └── ...
│       │   ├── components/     # Reusable components
│       │   │   ├── Layout.tsx
│       │   │   ├── SkillCard.tsx
│       │   │   ├── QuizModal.tsx
│       │   │   ├── ChatBot.tsx
│       │   │   └── ...
│       │   ├── hooks/          # Custom React hooks
│       │   │   └── useStudyTimer.ts
│       │   ├── lib/            # Utilities & API client
│       │   │   ├── api.ts
│       │   │   └── supabase.ts
│       │   └── stores/         # Zustand stores
│       │       └── authStore.ts
│       └── package.json
│
├── db/
│   └── migrations/             # SQL migration files
│       ├── 001_initial_schema.sql
│       ├── 002_add_missing_foreign_keys.sql
│       ├── 003_stage2_gamification.sql
│       ├── 004_notes_system.sql
│       ├── 005_stage3_ai_features.sql
│       └── 006_stage4_features.sql
│
├── scripts/                    # Utility scripts
│   └── clear-ports.js
│
└── package.json                # Monorepo root
```

---

## 🔄 Data Flow

### Request Flow
```mermaid
sequenceDiagram
    participant User
    participant WebApp
    participant API
    participant Auth
    participant Service
    participant Database
    
    User->>WebApp: User Action
    WebApp->>API: HTTP Request
    API->>Auth: Verify Token
    Auth->>API: User ID
    API->>Service: Process Request
    Service->>Database: Query/Update
    Database->>Service: Data
    Service->>API: Response
    API->>WebApp: JSON Response
    WebApp->>User: Update UI
```

### Example: Creating a Study Session
1. **User Action**: User clicks "Log 30 minutes" on Dashboard
2. **Frontend**: `QuickAddButtons` component calls `api.createSession()`
3. **API Request**: POST `/api/sessions` with session data
4. **Authentication**: Middleware verifies JWT token, extracts `user_id`
5. **Service Layer**: `sessionsService.create()` validates and processes
6. **Database**: Insert into `sessions` table
7. **Gamification**: Trigger streak update, XP calculation
8. **Response**: Return created session with updated progress
9. **Frontend**: Update UI with new session and progress stats

---

## 🔌 API Architecture

### RESTful API Design

#### Base URL
- Development: `http://localhost:3001/api`
- Production: `https://your-api-domain.com/api`

#### Authentication
- **Method**: JWT Bearer Token
- **Header**: `Authorization: Bearer <token>`
- **Token Source**: Supabase Auth

#### API Routes Structure

```
/api
├── /skills              # Skills management
│   ├── GET /            # List all skills
│   ├── POST /           # Create skill
│   ├── GET /:id         # Get skill details
│   ├── PUT /:id         # Update skill
│   ├── DELETE /:id      # Delete skill
│   └── GET /:id/progress # Get progress
│
├── /topics              # Topics management
│   ├── POST /           # Create topic
│   ├── GET /:id         # Get topic
│   ├── PUT /:id         # Update topic
│   ├── POST /:id/complete # Mark complete
│   └── DELETE /:id      # Delete topic
│
├── /sessions             # Session logging
│   ├── POST /           # Log session
│   ├── GET /            # List sessions (filtered)
│   ├── GET /:id         # Get session
│   ├── PUT /:id         # Update session
│   └── DELETE /:id      # Delete session
│
├── /timetables           # Timetable management
│   ├── POST /           # Create timetable
│   ├── GET /            # List timetables
│   ├── GET /:id/week    # Get week view
│   └── POST /:id/slots  # Add slot
│
├── /quizzes              # Quiz system
│   ├── POST /generate   # Generate quiz
│   ├── GET /:id         # Get quiz
│   └── POST /:id/attempt # Submit attempt
│
├── /notes                # Notes system
│   ├── GET /            # List notes
│   ├── POST /           # Create note
│   ├── GET /:id         # Get note
│   ├── PUT /:id         # Update note
│   ├── DELETE /:id      # Delete note
│   └── GET /search      # Full-text search
│
├── /flashcards           # Flashcard system
│   ├── GET /            # List flashcards
│   ├── POST /           # Create flashcard
│   ├── GET /review      # Get due cards
│   └── POST /:id/review # Submit review
│
├── /ai                   # AI features
│   ├── POST /summarize  # Summarize note
│   └── POST /suggestions # Get suggestions
│
├── /chat                 # AI Chat companion
│   ├── GET /conversations # List conversations
│   ├── POST /conversations # Create conversation
│   ├── GET /:id/messages # Get messages
│   └── POST /:id/messages # Send message
│
├── /gamification         # Gamification
│   ├── GET /progress    # Get XP & level
│   ├── GET /streak      # Get streak
│   └── GET /achievements # Get achievements
│
├── /analytics            # Analytics
│   ├── GET /overview    # Overview stats
│   ├── GET /timeline    # Timeline data
│   └── GET /insights    # AI insights
│
├── /portfolio            # Portfolio export
│   └── GET /export      # Generate PDF
│
└── /profile              # User profile
    ├── GET /            # Get profile
    └── PUT /            # Update profile
```

### Error Handling
- **Format**: JSON with `error` field
- **Status Codes**: Standard HTTP status codes
- **Example**:
```json
{
  "error": "Validation failed",
  "details": {
    "duration_minutes": "Must be positive"
  }
}
```

---

## 🎨 Frontend Architecture

### Component Hierarchy
```
App
└── Layout
    ├── Sidebar Navigation
    ├── Header (with XP, Streak, Theme Toggle)
    └── Routes
        ├── Dashboard
        │   ├── SkillCard[]
        │   ├── QuickAddButtons
        │   ├── StreakDisplay
        │   └── StudySuggestions
        ├── SkillDetail
        │   ├── TopicTree
        │   ├── ProgressBar
        │   ├── SessionList
        │   └── QuizModal
        ├── Timetable
        │   └── TimetableWeekGrid
        ├── Analytics
        │   └── Charts & Stats
        ├── NotesLibrary
        │   ├── NotesList
        │   ├── NoteComposer
        │   └── NoteViewer
        ├── Flashcards
        │   └── FlashcardReview
        ├── Quiz
        │   └── QuizInterface
        ├── Portfolio
        │   └── PortfolioView
        └── Journal
            └── JournalEntries
```

### State Management

#### Global State (Zustand)
- **authStore**: User authentication state
  - `user`: Current user object
  - `loading`: Auth loading state
  - `login()`: Login function
  - `logout()`: Logout function

#### Server State (TanStack Query)
- **Queries**: Data fetching with caching
- **Mutations**: Data updates
- **Auto-refetch**: On window focus, network reconnect

### Routing
- **React Router v6**: Client-side routing
- **Protected Routes**: Require authentication
- **Lazy Loading**: Code splitting for pages

---

## 🗄️ Database Architecture

See [DATABASE_STRUCTURE.md](./DATABASE_STRUCTURE.md) for detailed database schema.

### Key Design Principles
1. **Row Level Security (RLS)**: All tables have RLS policies
2. **Foreign Keys**: Proper relationships with CASCADE deletes
3. **Indexes**: Optimized for common queries
4. **UUIDs**: All primary keys use UUIDs
5. **Timestamps**: `created_at` and `updated_at` on all tables

---

## 🔒 Security Architecture

### Authentication Flow
```mermaid
sequenceDiagram
    participant User
    participant WebApp
    participant Supabase Auth
    participant API
    participant Database
    
    User->>WebApp: Login Credentials
    WebApp->>Supabase Auth: Authenticate
    Supabase Auth->>WebApp: JWT Token
    WebApp->>WebApp: Store Token
    WebApp->>API: Request with Token
    API->>Supabase Auth: Verify Token
    Supabase Auth->>API: User ID
    API->>Database: Query with RLS
    Database->>API: Filtered Data
    API->>WebApp: Response
```

### Security Layers
1. **Transport**: HTTPS only
2. **Authentication**: JWT tokens via Supabase
3. **Authorization**: Row Level Security (RLS) in database
4. **API**: Token verification middleware
5. **Input Validation**: Zod schemas
6. **CORS**: Configured for specific origins

---

## 🚀 Deployment Architecture

### Production Setup
```mermaid
graph LR
    subgraph "CDN & Hosting"
        VERCEL[Vercel<br/>Frontend]
    end
    
    subgraph "API Layer"
        RENDER[Render/Railway<br/>Backend API]
    end
    
    subgraph "Database"
        SUPABASE_PROD[(Supabase<br/>Production)]
    end
    
    subgraph "External"
        GEMINI_API[Gemini API]
    end
    
    VERCEL -->|HTTPS| RENDER
    RENDER -->|HTTPS| SUPABASE_PROD
    RENDER -->|HTTPS| GEMINI_API
    
    style VERCEL fill:#000,color:#fff
    style RENDER fill:#10B981,color:#fff
    style SUPABASE_PROD fill:#3ECF8E,color:#fff
```

### Environment Variables

#### Frontend (Vercel)
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `VITE_API_URL`

#### Backend (Render/Railway)
- `PORT`
- `NODE_ENV=production`
- `SUPABASE_URL`
- `SUPABASE_SERVICE_KEY`
- `SUPABASE_ANON_KEY`
- `GEMINI_API_KEY`
- `AI_PROVIDER`

---

## 📊 Performance Considerations

### Frontend
- **Code Splitting**: Lazy-loaded routes
- **Query Caching**: TanStack Query caching
- **Optimistic Updates**: Immediate UI feedback
- **Debouncing**: Search and input debouncing

### Backend
- **Database Indexes**: Optimized queries
- **Connection Pooling**: Supabase handles this
- **Caching**: Future Redis integration
- **Rate Limiting**: Future implementation

### Database
- **Indexes**: On all foreign keys and common filters
- **RLS**: Efficient policy evaluation
- **Full-text Search**: GIN indexes on notes

---

## 🔮 Future Enhancements

### Planned Features
1. **Real-time Updates**: WebSocket support
2. **Mobile App**: React Native
3. **Offline Support**: Service Workers + IndexedDB
4. **Advanced Analytics**: ML-based insights
5. **Social Features**: Share progress, study groups
6. **Calendar Sync**: Google Calendar, Outlook
7. **Email Reports**: Weekly/monthly summaries
8. **Voice Assistant**: Voice commands for logging

---

## 📝 Notes

- This architecture supports horizontal scaling
- Database is managed by Supabase (scalable)
- API can be deployed as serverless functions
- Frontend is statically generated (CDN-friendly)

---

**Last Updated**: 2024
**Version**: 1.0.0



