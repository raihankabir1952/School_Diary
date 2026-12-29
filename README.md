<div align="center">

# School Diary

### School Student Digital Diary

**A full-stack digital school diary and management platform connecting administrators, teachers, students, parents, and activity coordinators.**

[![Next.js](https://img.shields.io/badge/Next.js-16.5.3-black?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.3.1-61DAFB?style=for-the-badge&logo=react&logoColor=000)](https://react.dev/)
[![Express](https://img.shields.io/badge/Express-5.3.0-000000?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-7.10.1-47A248?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/)<br/>
[![Better Auth](https://img.shields.io/badge/Better_Auth-1.7.32-6C47FF?style=for-the-badge)](https://www.better-auth.com/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.3.3-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D20.9.0-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org/)

<br/>

[Overview](#project-overview) · [Features](#features) · [Technology Stack](#technology-stack) · [Architecture](#architecture) · [Setup](#installation-and-setup) · [API Reference](#api-reference) · [Notifications](#in-app-notifications) · [Security](#security-and-limitations)

</div>

---

## Table of Contents

<!-- Pixel cell widths keep this 2-column table full width on GitHub, whose CSS otherwise shrinks tables to fit their content. -->
<table>
  <tr>
    <td valign="top" width="9999999">
      <div><strong>🌟 Overview</strong></div>
      <div><a href="#project-overview">📖 Project Overview</a></div>
      <div><a href="#features">✨ Features</a></div>
      <ul>
        <li><a href="#admin">🛠️ Admin</a></li>
        <li><a href="#teacher">👩‍🏫 Teacher</a></li>
        <li><a href="#student">🎓 Student</a></li>
        <li><a href="#parent">👪 Parent</a></li>
        <li><a href="#activity-coordinator">🎯 Activity Coordinator</a></li>
        <li><a href="#public">🌐 Public</a></li>
      </ul>
    </td>
    <td valign="top" width="9999999">
      <div><strong>🏗️ Architecture &amp; Setup</strong></div>
      <div><a href="#technology-stack">🧰 Technology Stack</a></div>
      <div><a href="#architecture">🏛️ Architecture</a></div>
      <div><a href="#project-structure">📁 Project Structure</a></div>
      <div><a href="#installation-and-setup">⚙️ Installation and Setup</a></div>
      <div><a href="#authentication-and-roles">🔐 Authentication and Roles</a></div>
    </td>
  </tr>
  <tr>
    <td valign="top" width="9999999">
      <div><strong>📚 Documentation</strong></div>
      <div><a href="#api-reference">🔌 API Reference</a></div>
      <div><a href="#in-app-notifications">🔔 In-App Notifications</a></div>
      <div><a href="#environment-variables">🔧 Environment Variables</a></div>
    </td>
    <td valign="top" width="9999999">
      <div><strong>🛡️ Project &amp; Quality</strong></div>
      <div><a href="#screenshots">🖼️ Screenshots</a></div>
      <div><a href="#security-and-limitations">🔒 Security and Limitations</a></div>
      <div><a href="#future-improvements">🚀 Future Improvements</a></div>
      <div><a href="#license-and-author">📄 License and Author</a></div>
    </td>
  </tr>
</table>

---

## Project Overview

**School Diary** is a school management web application built around a simple idea: the information a student, parent, teacher, or administrator needs for a school day should be available in one organized place.

The platform gives each school role a dedicated dashboard and workflow:

- **Administrators** manage students, teachers, parent accounts, academic structure, routines, fees, attendance oversight, leaves, diaries, exams and results, notices, activities, and an AI assistant.
- **Teachers** manage attendance, diary entries, homework, schedules, leave requests, and exam marks for their assigned classes and subjects.
- **Students** view their academic profile, class routine, attendance, diary entries, homework, published results, payment history, notices, and activities.
- **Parents** follow linked children's profiles, routines, attendance, diary entries, homework, published results, leaves, notices, and activities.
- **Activity coordinators** create and publish school activities.
- **Visitors** can browse the public website, published notices, notice details, and public activities without an account.

The application replaces scattered notice boards, paper diaries, and manual record keeping with role-based digital workflows. It also provides in-app notifications for important events such as new notices, homework, attendance changes, leave decisions, payments, and published results.

| Layer | Implementation |
| --- | --- |
| **Frontend** | Next.js 16.5.3 App Router, React 19.3.1, Tailwind CSS 4.3.3 |
| **Backend** | Express 5.3.0 REST API using ES modules |
| **Database** | MongoDB accessed through the native `mongodb` driver 7.10.1 |
| **Authentication** | Better Auth 1.7.32 with MongoDB adapter, session cookies, and five roles |
| **Integrations** | SSLCommerz, ImgBB, OpenRouter, Pollinations AI, and PDFKit |

> **Documentation scope:** This README describes the codebase as it currently exists. Features that are only placeholders, APIs without a UI, or planned work are called out explicitly.

---

## Features

**Status legend**

| Status | Meaning |
| --- | --- |
| **Implemented** | UI and supporting API are present and connected in the current codebase. |
| **Partial** | Some functionality exists, but a visible part is a placeholder or the feature is limited. |
| **Not available** | No implementation was found in the current codebase. |

### Admin

| Area | Status | Implemented behavior |
| --- | --- | --- |
| Dashboard | Implemented | Live school statistics from `/api/statistics`, summary cards (students, teachers, parents, classes, today's attendance, pending leaves, activities), recent students, and quick links. |
| User Management | **Not available** | The sidebar's **User Management** item is marked *coming soon* and `/dashboard/users` has no page. There is no generic user list, edit, or delete screen. Role-specific account creation exists through the pages below. |
| Student Management | Implemented | Search, filter, and paginate students; add a student with a Better Auth login and profile; view/edit details; set total fee, paid amount, and account status. |
| Teacher Management | Implemented | Search/filter teachers; create a teacher account with profile details and class/section/subject assignments; view/edit details; toggle account status. |
| Parent Accounts and Links | Implemented | Create parent login accounts; search parent accounts; link and unlink existing students. These live under **Parent - Student Links**. |
| Activity Coordinator Accounts | Implemented | Create `ACTIVITY_COORDINATOR` accounts with a generated login email and temporary password. There is no coordinator list, edit, or delete screen. |
| Payment Collection | Implemented | Search and select a student, view fee summary and recent payments, record manual payments, and automatically recalculate paid amount, due, and `UNPAID` / `PARTIAL` / `PAID` status. Receipt and PDF receipt APIs exist for admins. |
| Classes & Sections | Implemented | Create, edit, and activate/deactivate classes and sections. |
| Subjects and Class Subjects | Implemented | Manage subjects and statuses; assign subjects to classes; activate/deactivate class-subject assignments. |
| Academic Years | Implemented | Create and edit academic years, set the current year, and change year status. |
| Class Routine | Implemented | Create, edit, and delete weekly class routines by class, section, subject, teacher, day, and time. |
| Attendance Monitoring | Implemented | View attendance records and breakdowns, filter by class/section/date/status/search, view a student's attendance history, and correct attendance records. |
| Leave Management | Implemented | View all teacher and parent leave applications and approve or reject them with review notes/rejection reasons. |
| Diary Management | Implemented | View all teacher diary entries, inspect details, edit, and delete entries. |
| Homework | **Not available** | There is no admin homework page or admin-only homework API. Homework is created and managed by teachers. |
| Exam and Results Management | Implemented | Create and manage exams (`DRAFT`, `ACTIVE`, `COMPLETED`, `ARCHIVED`); configure subjects and full/pass marks per class and section; configure grading scales per academic year; review and correct marks; review teacher edit requests; control result workflow; view audit logs; download marksheets. Exam types are seeded at startup and selected when creating an exam; the exam-type CRUD API has no dedicated management screen. |
| Notice Board | Implemented | Create draft or published notices with category, priority, and optional expiry date; edit, delete, search, and filter notices. Published notices appear publicly and trigger notifications. |
| Activities Management | Implemented | Create, edit, publish, cancel, and delete activities. Admin activity pages support manual image upload; the admin create screen also supports AI activity image generation. |
| AI Assistant | Implemented (configuration-dependent) | Admin-only chat with conversation history, school-data tools, and an AI notice-draft workflow. Publishing a notice always requires an explicit admin confirmation. Requires AI environment variables and an OpenRouter key. |
| In-App Notifications | Implemented | Shared notification bell in the admin header with unread count, mark read, mark all read, delete, and links to related pages. Admins receive leave applications and marks edit-request notifications. |
| Profile and Settings | Implemented | Update profile details, profile image, and password; remove profile image. |

#### Result Workflow

For each exam, class, and section, results move through the states below. Results must be complete before advancing; published results are locked until reopened, and published data is the only result data exposed to students and parents. A published result can be moved to `REOPENED` with a reason and then reviewed/finalized again.

```mermaid
stateDiagram-v2
    direction LR
    [*] --> PENDING
    PENDING --> SUBMITTED
    SUBMITTED --> UNDER_REVIEW
    UNDER_REVIEW --> FINALIZED
    FINALIZED --> PUBLISHED
    PUBLISHED --> REOPENED : admin reason required
    REOPENED --> UNDER_REVIEW
    REOPENED --> FINALIZED
```

### Teacher

| Area | Status | Implemented behavior |
| --- | --- | --- |
| Teacher Dashboard | Implemented | Real teacher profile, today's schedule, today's attendance snapshot, recent diary entries, homework, notices, upcoming activities, and quick actions. |
| Assigned Classes and Subjects | **Partial** | Class/section/subject assignments are stored on teacher accounts and used by attendance, homework, diary, marks entry, and schedule APIs. The sidebar's dedicated **My Classes** page is marked *coming soon* and has no page. |
| Student-Related Academic Features | Implemented | Work with students in assigned classes through attendance rosters, diary entries, homework, exam marks entry, and marksheet/results workflows. |
| Attendance | Implemented | View assigned classes, load students for a class/section/date, submit attendance, view submitted records, and edit records the teacher marked. |
| Digital Diary | Implemented | Create, edit, delete, search, and filter diary entries; save as draft or publish. Published diaries are visible to students and linked parents. |
| Homework Management | Implemented | Create, edit, delete, and list homework for assigned class/section/subject combinations. Published homework is visible to students and linked parents. |
| Leave Applications | Implemented | Submit leave applications and view their status. Admins review applications and teachers receive a notification on approval/rejection. |
| Exams and Results | Implemented | View assigned exams, enter and submit marks, view results entry status, submit edit requests after marks are submitted (if not locked), and view edit-request history. |
| My Schedule | Implemented | View the teacher's weekly routine from `/api/routines/my-routine`. |
| Notice Board | Implemented | Read and search published school notices. |
| In-App Notifications | Implemented | Shared notification bell; receives notice/activity publications, leave review decisions, and marks edit-request review decisions. |

### Student

| Area | Status | Implemented behavior |
| --- | --- | --- |
| Student Dashboard | **Partial** | Live academic information (from `/api/students/my-profile`), weekly class routine, published notices, and upcoming activities. The **Attendance** and **Recent Diary Entries** dashboard cards are static placeholder empty states; use the dedicated Attendance and Diary pages for that data. |
| Profile | Implemented | Dedicated `/student-profile` page and settings page to update profile details, photo, and password. |
| Class Routine | Implemented | Weekly class routine is displayed on the student dashboard using `/api/routines/my-routine`; there is no separate routine page in the student sidebar. |
| Attendance | Implemented | Attendance summary, percentage, and date-wise attendance history. |
| Digital Diary | Implemented | Read published diary entries for the student's class/section, with search, subject filter, and detail view. |
| Homework Viewing | Implemented | View homework assigned to the student's class/section, including subject, teacher, due date, and overdue/upcoming state. Homework submission is not implemented. |
| Exam Results | Implemented | View only published results with academic-year/exam filters and download a PDF marksheet. |
| Payment History | Implemented | View fee summary, due amount, payment records, payment status, and receipts; initiate an online SSLCommerz payment when due; view/download receipt PDFs. |
| Notices | Implemented | Browse and search published notices. |
| Activities | Implemented | Browse published school activities. |
| In-App Notifications | Implemented | Shared notification bell; receives published notices/activities, homework, attendance changes, payment confirmations, and published results. |

### Parent

| Area | Status | Implemented behavior |
| --- | --- | --- |
| Parent Dashboard | Implemented | Linked-children summary, child selector, selected child's profile overview, and quick actions. |
| Linked Children | Implemented | View children linked to the parent account. Linking/unlinking is administrator-managed; parents cannot link students themselves. |
| Child Academic Information | Implemented | Per-child profile, routine, diary, attendance, homework, and published results. All access is checked against the parent-child relationship server-side. |
| Attendance | Implemented | Select a linked child and view that child's attendance summary and history. |
| Homework Viewing | Implemented | View homework for linked children. Submission is not implemented. |
| Leave Applications | Implemented | Submit leave applications for a linked child, review application history/status, and receive a notification when an admin approves or rejects it. |
| Notices | Implemented | **Notice Board** links to the public published-notices page. |
| Activities | Implemented | View published school activities in the parent dashboard. |
| In-App Notifications | Implemented | Shared notification bell; receives notices, activities, child homework, child attendance changes, payment confirmations, published results, and leave-review decisions. |
| Routine, Diary, Results, Profile/Settings | Implemented | Class routine per child, child's published diary entries, published results with PDF marksheet, profile/account settings, and password change. |

### Activity Coordinator

| Area | Status | Implemented behavior |
| --- | --- | --- |
| Dashboard | **Partial** | Coordinator dashboard UI with quick links to create/manage activities. The three activity statistic cards are currently hardcoded to `0` rather than loaded from the API. |
| Activity Creation and Management | Implemented | List/search activities; create activities with title, category (`SPORTS`, `CULTURAL`, `ACADEMIC`, `OTHERS`), description, date, start/end time, and venue; edit, publish, cancel, and delete activities. Activity images are not available in the coordinator UI (shown as *coming soon*). |
| Participant Management | **Not available** | No participant/registration fields, API routes, or UI exist. Activities are announcement-style events without a participant roster. |
| Activity Attendance | **Not available** | No activity attendance model, routes, or UI exist. |
| Notices | **Not available** | Notice management is admin-only; the coordinator sidebar has no notices section and no coordinator notices API exists. |
| Profile | Implemented | `/coordinator-profile` provides account details, profile photo, and password change, linked from the header. |
| In-App Notifications | **Partially integrated** | The shared header bell is available to authenticated users, but current notification emitters do not target coordinators. |

### Public

| Area | Status | Implemented behavior |
| --- | --- | --- |
| Home Page | Implemented | Hero, public statistics from `/api/statistics/public`, upcoming published activities, feature overview, and how-it-works sections. |
| About | Implemented | Public `/about` page with the project story, mission/vision, feature overview, audience/role explanation, and calls to action. |
| Contact | **Partial** | `/contact` shows contact details and a validated form. Submitting validates and prepares a prefilled `mailto:` email draft in the visitor's email client; no message is sent or stored by a backend because no contact API exists. The page states this clearly. |
| Public Notice Board | Implemented | `/notices` shows published, non-expired notices with search, category filter, priority highlighting, and links to details. |
| Notice Details | Implemented | `/notices/[noticeId]` shows a published notice's details, with loading, not-found/unpublished/expired states, and optional image/attachment rendering when present. |
| Public Activities | Implemented | `/activities` lists published activities, separates upcoming/past ordering, and shows activity details and images when available. |
| Authentication/Login | Implemented | `/login` provides email/password sign-in through Better Auth. Public self-registration is disabled; the page directs new users to contact the school administrator. There is no sign-up page. |

---

## Technology Stack

Versions below are taken from `web/package.json`, `api/package.json`, and installed package metadata. The project uses JavaScript/JSX, not TypeScript.

### Frontend

| Technology | Version | Use |
| --- | --- | --- |
| Next.js | `16.5.3` | App Router application, layouts, routing, production build |
| React / React DOM | `19.3.1` | UI runtime |
| Tailwind CSS | `4.3.3` | Styling |
| `@tailwindcss/turbopack` | `4.3.3` | Tailwind integration for Turbopack |
| Better Auth React client | `^1.7.32` | Session, sign-in, sign-out, password change, user updates |
| Base UI React | `^1.10.0` | Accessible UI primitives |
| shadcn | `^4.24.1` | UI component tooling/packages |
| Lucide React | `^1.96.0` | Interface icons |
| `@icons-pack/react-simple-icons` | `^13.16.0` | Brand/technology icons |
| Framer Motion | `^15.0.3` | UI animations |
| Sonner | `^2.0.8` | Toast notifications |
| React CountUp | `^6.5.3` | Animated counters |
| React Intersection Observer | `^11.0.1` | Viewport-based UI effects |
| class-variance-authority | `^0.7.1` | Component variants |
| `cn` | `^0.5.2` | Class name utility package |
| `tw-animate-css` | `^1.5.0` | CSS animation utilities |
| ESLint / `eslint-config-next` | `^10` / `16.5.3` | Linting |

**Frontend scripts:** `npm run dev` (`next dev`), `npm run build` (`next build`), `npm run start` (`next start`), `npm run lint` (`eslint`).

### Backend

| Technology | Version | Use |
| --- | --- | --- |
| Node.js | `>= 20.9.0` (required by Next.js; Express requires `>= 18`) | Runtime for the API and frontend tooling |
| Express | `^5.3.0` | HTTP API, routing, middleware |
| MongoDB Node.js driver | `^7.10.1` | Native MongoDB access |
| Better Auth | `^1.7.32` | Authentication and session management |
| `@better-auth/mongo-adapter` | `^1.7.32` | Better Auth MongoDB storage adapter |
| `dotenv` | `^18.0.10` | Loading environment variables |
| `cors` | `^2.8.6` | Cross-origin requests with credentials |
| `multer` | `^2.5.0` | In-memory image upload handling |
| `pdfkit` | `^0.21.0` | Receipt and marksheet PDF generation |

**Backend scripts:** `npm start` (`node src/index.js`) and `npm run dev` (`nodemon src/index.js`).

> **Note:** `nodemon` is not listed in `api/package.json` dependencies, so `npm start` is the dependency-free way to run the API; `npm run dev` requires `nodemon` to be available separately. The API uses ES modules (`"type": "module"`).

### Database and Authentication

| Component | Details |
| --- | --- |
| Database | MongoDB, accessed through the native `mongodb` driver and `getDB()` helpers in each module. Database name comes from `DB_NAME`. |
| Authentication | Better Auth with `mongodbAdapter`, email/password enabled, public sign-up disabled (`disableSignUp: true`), and an additional `userRole` user field. Better Auth's `admin()` and `jwt()` plugins are registered. |
| Application session checks | Express middleware calls `auth.api.getSession()` from request headers, attaches `req.user`, then applies role guards. |
| Roles | `ADMIN`, `TEACHER`, `STUDENT`, `PARENT`, `ACTIVITY_COORDINATOR` |

### Integrations and Tooling

| Component | Details |
| --- | --- |
| UI | Next.js App Router layouts, Tailwind CSS 4, Base UI/shadcn-style components, Lucide icons, Framer Motion, Sonner, responsive sidebars/headers |
| Payments | SSLCommerz gateway integration for student online payments; admin manual payment collection; PDFKit receipt generation |
| Image hosting | ImgBB (`IMGBB_API_KEY`) for manual image uploads and generated activity images |
| AI assistant | OpenRouter chat completions with model `openrouter/free` and a server-side tool allowlist; requires `AI_AGENTS_ENABLED=true`, `AI_PROVIDER=openrouter`, and `OPENROUTER_API_KEY` |
| AI activity images | Pollinations AI (`flux` model) with `POLLINATIONS_API_KEY`; generated images are uploaded to ImgBB |
| PDF generation | PDFKit for payment receipts and exam marksheets |
| Linting | ESLint 10 with `eslint-config-next` |

---

## Architecture

School Diary is split into two independently run applications:

| Application | Stack | Responsibility |
| --- | --- | --- |
| `web/` | Next.js App Router | User interface, role dashboards, public pages, Better Auth React client |
| `api/` | Express REST API with Better Auth | Authentication, role/ownership authorization, domain logic, persistence, integrations |

The frontend calls the backend directly with `fetch` and `credentials: "include"`, using `NEXT_PUBLIC_API_URL`. Authentication state is handled through Better Auth's React client. The API verifies the Better Auth session on each protected request, checks roles, and performs ownership/relationship checks inside the domain services.

### System Diagram

```mermaid
flowchart LR
    subgraph Client["Next.js 16 App Router - web/"]
        Public["Public pages<br/>Home · About · Contact · Notices · Activities · Login"]
        AdminUI["Admin dashboard<br/>/dashboard/*"]
        TeacherUI["Teacher dashboard<br/>/teacher-dashboard/*"]
        StudentUI["Student dashboard<br/>/student-dashboard/*"]
        ParentUI["Parent dashboard<br/>/parent-dashboard/*"]
        CoordUI["Coordinator dashboard<br/>/coordinator-dashboard/*"]
        AuthClient["Better Auth React client<br/>auth-client.js"]
        Bell["Notification bell + dropdown"]
    end

    subgraph Server["Express 5 API - api/"]
        BetterAuth["Better Auth handler<br/>/api/auth/*"]
        AuthMW["verifyAuth + allowRoles<br/>auth.middleware.js"]
        Modules["Domain modules<br/>routes → controllers → services → models"]
        Events["Notification events<br/>notification.events.js"]
    end

    DB[("MongoDB<br/>native driver")]
    Ext["External services<br/>SSLCommerz · ImgBB · OpenRouter · Pollinations"]

    Public -->|"public GET requests"| Modules
    AdminUI -->|"authenticated API requests"| AuthMW
    TeacherUI --> AuthMW
    StudentUI --> AuthMW
    ParentUI --> AuthMW
    CoordUI --> AuthMW
    Bell -->|"/api/notifications"| AuthMW

    AuthClient -->|"sign-in / session<br/>credentials: include"| BetterAuth
    BetterAuth --> DB
    AuthMW -->|"session + role/ownership checks"| Modules
    Modules --> DB
    Modules -->|"domain events"| Events
    Events --> DB
    Modules -->|"payments, uploads, AI"| Ext

    classDef client fill:#eef2ff,stroke:#4f46e5,color:#1e1b4b
    classDef server fill:#ecfeff,stroke:#0891b2,color:#164e63
    classDef data fill:#ecfdf5,stroke:#059669,color:#064e3b
    classDef external fill:#fff7ed,stroke:#ea580c,color:#7c2d12
    class Public,AdminUI,TeacherUI,StudentUI,ParentUI,CoordUI,AuthClient,Bell client
    class BetterAuth,AuthMW,Modules,Events server
    class DB data
    class Ext external
```

### Frontend Architecture

- `web/app/` contains one route segment per page. Role dashboards are grouped under `/dashboard`, `/teacher-dashboard`, `/student-dashboard`, `/parent-dashboard`, and `/coordinator-dashboard`, each with its own `layout.jsx`.
- Dashboard layouts render a shared role sidebar and header. The header includes the notification bell and profile shortcut.
- Public pages (`/`, `/about`, `/contact`, `/notices`, `/notices/[noticeId]`, `/activities`) use the shared `Navbar` and `Footer` through `ConditionalLayout`. Dashboard routes and `/login` omit the public Navbar/Footer.
- Most pages are client components that fetch JSON from the API. Dynamic routes such as notice details and result review wrap client views in App Router pages.
- Shared UI lives in `components/shared/`, dashboard widgets in `components/dashboard/`, attendance-specific UI in `components/attendance/`, parent account settings in `components/parent-dashboard/`, and small primitives in `components/ui/`.
- `web/lib/auth-client.js` configures the Better Auth React client with `NEXT_PUBLIC_API_URL` and `credentials: "include"`.

### Backend Architecture

- `api/src/index.js` configures CORS, mounts Better Auth at `/api/auth/*splat`, adds JSON/URL-encoded middleware, and mounts module routers under `/api/...`.
- Startup connects to MongoDB, initializes module indexes/schema helpers, seeds default exam types if empty, and starts listening on `PORT` (default `5000`).
- Modules follow a route → controller → service → model pattern. Controllers handle HTTP requests/responses; services contain authorization, validation, and business rules; models access MongoDB collections.
- Responses generally use the shape `{ "success": boolean, "message": string, "data": ... }`.
- Domain modules under `api/src/modules/` cover: `academics`, `activities`, `ai`, `attendance`, `diary`, `exams`, `homework`, `leaves`, `notices`, `notifications`, `parents`, `payments`, `routines`, `statistics`, `students`, `teachers`, `uploads`, and `users`.

### Database Access

- `api/src/config/db.js` creates a single `MongoClient` from `MONGODB_URI`, selects the database from `DB_NAME`, connects once, and exposes `db`, `client`, `connectDB`, and `getDB`.
- There is no ORM or ODM. Collections are accessed directly (for example `students`, `teachers`, `parent_students`, `notices`, `activities`, `routines`, `attendance`, `payments`, `exams`, `notifications`, and Better Auth collections).
- Index creation is performed during server startup by module helpers such as `ensureNotificationIndexes`, `createActivityIndexes`, `createPaymentIndexes`, `ensureParentStudentIndexes`, `ensureAttendanceIndexes`, and `ensureExamIndexes`.

### Authentication Flow

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant AuthClient as Better Auth React client
    participant BetterAuth as Better Auth handler
    participant API as Express API middleware
    participant Service as Domain service
    participant DB as MongoDB

    User->>AuthClient: Sign in via /login
    AuthClient->>BetterAuth: signIn.email({ email, password })
    BetterAuth->>DB: Validate user and create session
    BetterAuth-->>AuthClient: Session cookie
    User->>API: API request with credentials: include
    API->>BetterAuth: getSession from request headers
    alt No valid session
        BetterAuth-->>API: No session
        API-->>User: 401 Unauthorized
    else Valid session
        BetterAuth-->>API: Session + user
        alt Role not permitted
            API-->>User: 403 Forbidden
        else Role permitted
            API->>Service: Authorized request
            Service->>DB: Ownership / relationship checks + query
            DB-->>Service: Result
            Service-->>API: Data or error
            API-->>User: { success, message, data }
        end
    end
```

Public routes skip session validation. On protected routes, the flow is:

1. The login page calls `authClient.signIn.email({ email, password })`; Better Auth validates the user and establishes a session cookie.
2. The frontend sends cookies with API requests (`credentials: "include"`).
3. `verifyAuth` calls `auth.api.getSession({ headers: fromNodeHeaders(req.headers) })`, rejects unauthenticated requests with `401`, and attaches `req.user`.
4. Route-level guards (`allowRoles(...)`, or module-specific `verifyAdmin`/`verifyTeacher`/`verifyParent`/`verifyStudent` functions) return `403` for the wrong role.
5. Services apply additional ownership and relationship checks — for example, parents can only read linked students, students only see their own records, teachers only see assigned classes/exams, and notification queries always filter by the authenticated `userId`.

> Although Better Auth's `jwt` plugin is registered, the current API middleware authenticates requests through Better Auth **sessions**, not through a documented JWT bearer-token flow.

---

## Project Structure

```text
school-diary/
├── api/
│   ├── scripts/                     # database/migration and smoke-test utility scripts
│   ├── src/
│   │   ├── config/
│   │   │   ├── auth.js              # Better Auth configuration
│   │   │   ├── db.js                # MongoDB native driver setup
│   │   │   └── sslcommerz.js        # SSLCommerz endpoint configuration
│   │   ├── middlewares/
│   │   │   └── auth.middleware.js   # verifyAuth and allowRoles
│   │   ├── modules/
│   │   │   ├── academics/           # years, classes, sections, subjects, class subjects
│   │   │   ├── activities/          # activity CRUD, publish/cancel
│   │   │   ├── ai/                  # admin AI chat, tools, conversations, notice drafts
│   │   │   ├── attendance/          # admin, teacher, student, parent attendance
│   │   │   ├── diary/               # teacher diary entries and role-based reading
│   │   │   ├── exams/               # exams, marks, results workflow, grading, PDF marksheet
│   │   │   ├── homework/            # teacher homework and student/parent viewing
│   │   │   ├── leaves/              # teacher/parent applications and admin review
│   │   │   ├── notices/             # notices CRUD and public published notices
│   │   │   ├── notifications/       # model, recipients, events, service, controller, routes
│   │   │   ├── parents/             # parent accounts, child links, parent reads
│   │   │   ├── payments/            # SSLCommerz payments, receipts, receipt PDFs
│   │   │   ├── routines/            # weekly routines for admin/teacher/student/parent
│   │   │   ├── statistics/          # public and admin dashboard statistics
│   │   │   ├── students/            # student profiles, payments, admin management
│   │   │   ├── teachers/            # teacher profiles, assignments, admin management
│   │   │   ├── uploads/             # ImgBB image upload and AI image generation
│   │   │   └── users/               # profile, profile image, coordinator creation
│   │   └── index.js                 # Express app, route mounting, startup initialization
│   ├── .env                         # local env file (create locally; git-ignored)
│   └── package.json
├── web/
│   ├── .env.local                   # local env file (create locally; git-ignored)
│   ├── app/
│   │   ├── dashboard/               # admin pages
│   │   ├── teacher-dashboard/       # teacher pages
│   │   ├── student-dashboard/       # student pages
│   │   ├── parent-dashboard/        # parent pages
│   │   ├── coordinator-dashboard/   # coordinator pages
│   │   ├── notices/[noticeId]/      # public notice details
│   │   ├── notices/                 # public notice board
│   │   ├── activities/              # public activities
│   │   ├── about/                   # public about page
│   │   ├── contact/                 # public contact page
│   │   ├── login/                   # sign-in page
│   │   ├── profile/                 # admin profile
│   │   ├── student-profile/         # student profile
│   │   ├── teacher-profile/         # teacher profile
│   │   ├── coordinator-profile/     # coordinator profile
│   │   ├── layout.js                # root layout, metadata, Toaster, ConditionalLayout
│   │   └── globals.css
│   ├── components/
│   │   ├── dashboard/               # Sidebar, Header, widgets, notifications, marksheet button, AI dialog
│   │   ├── shared/                  # Navbar, Footer, ConditionalLayout, home page sections
│   │   ├── attendance/              # attendance report/utilities
│   │   ├── parent-dashboard/        # parent account settings
│   │   └── ui/                      # button primitive
│   ├── lib/
│   │   ├── auth-client.js           # Better Auth client
│   │   ├── notification-api.js      # notification API helpers
│   │   ├── uploadImage.js           # client-side image upload helper
│   │   └── utils.js
│   ├── public/images/               # logo assets and public illustration
│   └── package.json
└── README.md
```

### Frontend Route Map

| Area | Routes |
| --- | --- |
| **Public** | `/`, `/about`, `/contact`, `/notices`, `/notices/[noticeId]`, `/activities`, `/login` |
| **Admin** | `/dashboard`<br>`/dashboard/ai-assistant`<br>`/dashboard/coordinators`<br>`/dashboard/students`<br>`/dashboard/students/add`<br>`/dashboard/students/[studentId]`<br>`/dashboard/students/[studentId]/edit`<br>`/dashboard/teachers`<br>`/dashboard/teachers/add`<br>`/dashboard/teachers/[teacherId]`<br>`/dashboard/teachers/[teacherId]/edit`<br>`/dashboard/parent-students`<br>`/dashboard/payments`<br>`/dashboard/classes`<br>`/dashboard/subjects`<br>`/dashboard/class-subjects`<br>`/dashboard/academic-years`<br>`/dashboard/routines`<br>`/dashboard/attendance`<br>`/dashboard/leaves`<br>`/dashboard/diary`<br>`/dashboard/exams`<br>`/dashboard/exams/create`<br>`/dashboard/exams/[examId]`<br>`/dashboard/results`<br>`/dashboard/results/[examId]`<br>`/dashboard/results/grading`<br>`/dashboard/results/edit-requests`<br>`/dashboard/notices`<br>`/dashboard/notices/create`<br>`/dashboard/activities`<br>`/dashboard/activities/create`<br>`/dashboard/settings`<br>`/profile` |
| **Teacher** | `/teacher-dashboard`<br>`/teacher-dashboard/results`<br>`/teacher-dashboard/results/marks-entry`<br>`/teacher-dashboard/results/edit-requests`<br>`/teacher-dashboard/diary`<br>`/teacher-dashboard/homework`<br>`/teacher-dashboard/attendance`<br>`/teacher-dashboard/schedule`<br>`/teacher-dashboard/leaves`<br>`/teacher-dashboard/notices`<br>`/teacher-dashboard/settings`<br>`/teacher-profile` |
| **Student** | `/student-dashboard`<br>`/student-dashboard/results`<br>`/student-dashboard/payments`<br>`/student-dashboard/attendance`<br>`/student-dashboard/diary`<br>`/student-dashboard/homework`<br>`/student-dashboard/activities`<br>`/student-dashboard/notices`<br>`/student-dashboard/settings`<br>`/student-profile` |
| **Parent** | `/parent-dashboard`<br>`/parent-dashboard/profile`<br>`/parent-dashboard/settings`<br>`/parent-dashboard/children`<br>`/parent-dashboard/routine`<br>`/parent-dashboard/results`<br>`/parent-dashboard/diary`<br>`/parent-dashboard/attendance`<br>`/parent-dashboard/homework`<br>`/parent-dashboard/activities`<br>`/parent-dashboard/leaves` |
| **Activity Coordinator** | `/coordinator-dashboard`<br>`/coordinator-dashboard/activities`<br>`/coordinator-dashboard/activities/create`<br>`/coordinator-dashboard/activities/manage`<br>`/coordinator-profile` |

---

## Installation and Setup

### Prerequisites

- **Node.js `20.9.0` or newer** (required by Next.js 16; Express requires Node `>= 18`)
- **npm** (the repository includes `package-lock.json` files for both apps)
- **MongoDB** — a local MongoDB server or a MongoDB Atlas connection string
- **Git**
- Optional external accounts/keys for optional features:
  - SSLCommerz store credentials for online student payments
  - ImgBB API key for image uploads and generated activity images
  - OpenRouter API key for the AI assistant
  - Pollinations API key for AI activity image generation

### 1. Clone the Repository

```bash
git clone https://github.com/raihankabir1952/School_Diary.git
cd School_Diary
```

Use your local clone directory if you cloned it under a different name.

### 2. Install Backend Dependencies

```bash
cd api
npm install
```

### 3. Install Frontend Dependencies

In a new terminal:

```bash
cd web
npm install
```

### 4. Configure Environment Variables

Create `api/.env` with the backend variables described in [Environment Variables](#environment-variables). At minimum, configure MongoDB and Better Auth:

```env
# api/.env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017
DB_NAME=school_diary
BETTER_AUTH_SECRET=replace-with-a-long-random-secret
BETTER_AUTH_URL=http://localhost:5000
CLIENT_URL=http://localhost:3000
API_BASE_URL=http://localhost:5000
```

Then create `web/.env.local`:

```env
# web/.env.local
NEXT_PUBLIC_API_URL=http://localhost:5000
```

Do not commit `.env` or `.env.local`. Never paste real keys into README examples or source control.

### 5. Configure MongoDB

- Start a local MongoDB instance, or create a cluster in MongoDB Atlas.
- Put the connection string in `MONGODB_URI` and the database name in `DB_NAME`.
- The API creates required indexes and seeds default exam types during startup. No separate migration is required for a fresh database, though migration utilities exist in `api/scripts/`.

### 6. Provision the First Admin Account

Public sign-up is disabled and no first-admin provisioning script or default credential is provided. (The utility scripts in `api/scripts/` create temporary users for smoke tests against the configured database; they are not a production bootstrap flow.) Provision the initial `ADMIN` user through your own Better Auth-compatible bootstrap process before signing in.

After the first admin can sign in, that admin can create students, teachers, parent accounts, and activity coordinators from the admin dashboard. Those flows create the corresponding Better Auth accounts.

### 7. Start the Backend

From `api/`:

```bash
npm start
```

The API runs at `http://localhost:5000` by default and prints `School Diary API running on port 5000`.

Optional development command:

```bash
# Requires nodemon to be available separately
npm run dev
```

`npm run dev` invokes `nodemon src/index.js`, but `nodemon` is not declared in `api/package.json`. Use `npm start` unless `nodemon` is already available in your environment.

### 8. Start the Frontend

From `web/` in another terminal:

```bash
npm run dev
```

The frontend runs at `http://localhost:3000`.

### Local URLs

| Service | URL |
| --- | --- |
| Frontend | `http://localhost:3000` |
| API root | `http://localhost:5000` |
| Better Auth handler | `http://localhost:5000/api/auth/*` |
| API example | `http://localhost:5000/api/notices` |
| Login page | `http://localhost:3000/login` |

### Production Build

```bash
# Backend (from api/)
npm start

# Frontend (from web/)
npm run build
npm run start
```

Before deploying, update the hardcoded development origins described in [Security and Limitations](#security-and-limitations), set production URLs for `BETTER_AUTH_URL`, `CLIENT_URL`, and `API_BASE_URL`, and configure real external service credentials.

---

## Authentication and Roles

### Account Creation

- Public self-registration is disabled in Better Auth (`emailAndPassword.disableSignUp: true`), and there is no `/signup` page.
- Accounts are created by an administrator:
  - **Students** via the admin Add Student flow (initial fee/payment values and a login email are created with the student profile).
  - **Teachers** via the admin Add Teacher flow, including class/section/subject assignments.
  - **Parents** via **Parent - Student Links** (`POST /api/parents/admin/accounts`); admins then link students to the parent account.
  - **Activity Coordinators** via the admin Activity Coordinators page (`POST /api/users/coordinators`).
- The admin User Management page is not implemented; there is no generic user directory to edit or delete arbitrary accounts.

### Login and Session Handling

- `/login` uses Better Auth's email/password sign-in through `authClient.signIn.email`.
- After sign-in, Better Auth manages the session; the React client reads it with `authClient.useSession()` and the API validates it with `auth.api.getSession()` using request headers/cookies.
- Authenticated API calls from the frontend use `credentials: "include"`.
- The `userRole` field is a Better Auth additional user field with default `STUDENT` and `input: false`, so it is not accepted from client sign-up/update input.
- Users can change their password from their role's settings/profile page via `authClient.changePassword`.
- Public **Forgot Password?** link exists on the login page, but no `/forgot-password` page or reset flow is implemented.

### Supported Roles

| Role value | Dashboard prefix | Primary capabilities |
| --- | --- | --- |
| `ADMIN` | `/dashboard` | School setup, user/role account creation, academics, payments, attendance oversight, leaves, diaries, exams/results, notices, activities, AI assistant |
| `TEACHER` | `/teacher-dashboard` | Assigned-class attendance, diary, homework, marks entry, schedule, leaves, notices |
| `STUDENT` | `/student-dashboard` | Profile, routine, attendance, diary, homework, results, payments, notices, activities |
| `PARENT` | `/parent-dashboard` | Linked children, child routine/results/diary/attendance/homework, leave applications, notices, activities |
| `ACTIVITY_COORDINATOR` | `/coordinator-dashboard` | Activity creation, editing, publishing, cancellation, deletion, and profile |

Role authorization is enforced on the API with `verifyAuth` followed by role checks (`allowRoles`, or module-specific `verifyAdmin`/`verifyTeacher`/`verifyParent`/`verifyStudent`). Frontend menus and layouts are role-specific, but frontend route guarding is not handled by Next.js middleware; the API is the security boundary.

---

## API Reference

- **Base URL (local):** `http://localhost:5000`
- **Authentication:** Better Auth session cookies, sent with `credentials: "include"`. Protected routes return `401` when unauthenticated and `403` for insufficient role permissions.
- **Content type:** JSON, except multipart image uploads and PDF downloads.
- **Response shape:** Most JSON endpoints return `{ success, message, data }`.
- **Public routes:** Published notices, public notice details, published activities, public statistics, payment gateway callbacks, the public diagnostic `GET /api/homework/test`, and Better Auth endpoints.

Representative endpoints below are verified from the route files. This is not an exhaustive list of every query parameter or sub-route.

| Module | Prefix | Access | Representative endpoints |
| --- | --- | --- | --- |
| Authentication | `/api/auth` | Public + session | Mounted through Better Auth's Node handler for sign-in, session, sign-out, password change, and related auth operations. |
| Users | `/api/users` | Authenticated / Admin | `GET /profile`, `PATCH /profile`, `DELETE /profile-image`; `POST /coordinators` (Admin) |
| Students | `/api/students` | Student / Admin | `GET /my-profile`, `PATCH /my-profile`, `GET /my-payments`, `POST /online-payment/initiate` (Student); `GET /`, `POST /`, `GET /:studentId`, `PATCH /:studentId`, `POST /:studentId/payments` (Admin) |
| Teachers | `/api/teachers` | Teacher / Admin | `GET /my-profile`, `PATCH /my-profile` (Teacher); `GET /`, `POST /`, `GET /:teacherId`, `PATCH /:teacherId`, `PATCH /:teacherId/status` (Admin) |
| Parents | `/api/parents` | Parent / Admin | `GET /children`, `GET /children/:studentId` (Parent); `GET /`, `POST /admin/accounts`, `GET /admin/:parentUserId/children`, `POST /admin/links`, `DELETE /admin/links/:parentUserId/:studentId` (Admin) |
| Academics | `/api/academics` | Admin | CRUD/status routes for `/years`, `/classes`, `/sections`, `/subjects`, and `/classes/:classId/subjects`; `PATCH /class-subjects/:classSubjectId/status` |
| Routines | `/api/routines` | Admin / Student / Teacher / Parent | `POST /`, `GET /`, `GET /:routineId`, `PATCH /:routineId`, `DELETE /:routineId` (Admin); `GET /my-routine` (Student/Teacher); `GET /parent/:studentId` (Parent) |
| Attendance | `/api/attendance` | Admin / Teacher / Student / Parent | `GET /admin`, `GET /admin/summary`, `GET /admin/student/:studentId`, `PATCH /admin/:attendanceId` (Admin); `GET /teacher/assignments`, `GET /teacher/students`, `GET /teacher`, `POST /`, `PATCH /:attendanceId` (Teacher); `GET /student/my`; `GET /parent/my` |
| Homework | `/api/homework` | Teacher / Student / Parent | `POST /`, `GET /my`, `PATCH /:homeworkId`, `DELETE /:homeworkId` (Teacher); `GET /student/my`; `GET /parent/my` |
| Diary | `/api/diary` | Teacher / Student / Parent / Admin | `POST /`, `GET /my`, `PATCH /:diaryId`, `DELETE /:diaryId` (Teacher); `GET /student/my`; `GET /parent/my`; `GET /admin`, `PATCH /admin/:diaryId`, `DELETE /admin/:diaryId` (Admin) |
| Leaves | `/api/leaves` | Teacher / Parent / Admin | `POST /`, `GET /my` (Teacher); `POST /parent`, `GET /parent/my` (Parent); `GET /admin/all`, `PATCH /admin/:leaveId/review` (Admin) |
| Payments | `/api/payments` | Student + gateway callbacks | `POST /initiate` (Student); `POST /success`, `POST /fail`, `POST /cancel`, `POST /ipn` (SSLCommerz callbacks) |
| Receipts | `/api/receipts` | Student / Parent / Admin | `GET /my`, `GET /my/:receiptNumber`, `GET /my/:receiptNumber/pdf` (Student); `GET /children/:studentId`, `GET /children/:studentId/:receiptNumber`, `GET /children/:studentId/:receiptNumber/pdf` (Parent); admin equivalents under `/students/:studentId/...` |
| Notices | `/api/notices` | Public / Admin | `GET /`, `GET /:noticeId` (public, published only); `GET /admin/all`, `GET /admin/:noticeId`, `POST /`, `PATCH /:noticeId`, `DELETE /:noticeId` (Admin) |
| Activities | `/api/activities` | Public / Admin / Coordinator | `GET /published` (public); `GET /`, `GET /:id`, `POST /`, `PATCH /:id`, `PATCH /:id/cancel`, `DELETE /:id` (Admin, Activity Coordinator) |
| Statistics | `/api/statistics` | Public / Admin | `GET /public`; `GET /` (Admin) |
| AI | `/api/ai` | Admin | `POST /chat`, `POST /notices/publish`, `POST /conversations`, `GET /conversations`, `GET /conversations/:id`, `DELETE /conversations/:id` |
| Uploads | `/api/uploads` | Authenticated | `POST /image` (multipart field `image`; JPG/PNG/WEBP, max 5 MB); `POST /generate-activity` (activity image generation) |
| Notifications | `/api/notifications` | Authenticated (own records) | `GET /`, `GET /unread-count`, `PATCH /read-all`, `PATCH /:id/read`, `DELETE /:id` (no create/update endpoint is exposed) |

### Exams and Results Endpoints

The exam module has role-specific sub-routes under `/api/exams`:

| Role | Routes |
| --- | --- |
| **Admin** | `/types`, `/`, `/reference`, `/:examId`, `/:examId/configuration`, `/:examId/results`, `/:examId/results/:classId/:sectionId`, `/:examId/results/:classId/:sectionId/transition`, `/:examId/audit-logs`, `/marks`, `/marks-overview/:examId`, `/marks/correct`, `/grading`, `/grading/:academicYearId`, `/edit-requests`, `/edit-requests/:requestId` |
| **Teacher** | `GET /teacher/exams`, `GET /teacher/marks-entry`, `POST /teacher/marks`, `POST /teacher/edit-requests`, `GET /teacher/edit-requests` |
| **Student** | `GET /my-results` (published only), `GET /:examId/marksheet` |
| **Parent** | `GET /child-results` (linked children, published only), `GET /:examId/marksheet` |
| **Shared** | `GET /result-years` |

---

## In-App Notifications

Notifications are stored in the MongoDB `notifications` collection and delivered through polling. The backend event helper is best-effort: notification failures are logged and do not roll back the main business action.

> **At a glance:** polling delivery · MongoDB storage · best-effort event writes · user-scoped API · duplicate-safe inserts.

### Supported Types

| Type | Status in current codebase |
| --- | --- |
| `NOTICE` | Emitted for notice publishing events |
| `ACTIVITY` | Emitted for activity publication and cancellation |
| `HOMEWORK` | Emitted for homework creation and description/due date updates |
| `ATTENDANCE` | Emitted for absent submissions and `PRESENT` / `ABSENT` corrections |
| `LEAVE` | Emitted for leave submission and review decisions |
| `PAYMENT` | Emitted for manual payments and successful online payments |
| `EXAM` | Emitted for published results and marks edit-request events |
| `SYSTEM` | Valid stored type with icon configuration; **no current event emitter** |

The supported stored types are `NOTICE`, `ACTIVITY`, `HOMEWORK`, `ATTENDANCE`, `LEAVE`, `PAYMENT`, `EXAM`, and `SYSTEM`.

### Event Triggers and Recipient Resolution

| Event | Recipients | Notification link |
| --- | --- | --- |
| Notice created as published, or updated from non-published to published | Active `STUDENT`, `TEACHER`, and `PARENT` accounts | `/notices` |
| Activity published | Active `STUDENT`, `TEACHER`, and `PARENT` accounts | `/activities` |
| Activity cancelled | Only users who received the original publication notification for that activity | `/activities` |
| Homework created, or updated when description/due date changes (published) | Active students in the class/section and their linked active parents | Student/parent homework pages |
| Attendance submitted with `ABSENT` | Affected student (if account active) and linked active parents | Student/parent attendance pages |
| Attendance corrected between `PRESENT` and `ABSENT` | Affected student and linked active parents | Student/parent attendance pages |
| Leave submitted by teacher or parent | Active `ADMIN` users | `/dashboard/leaves` |
| Leave approved or rejected | The applicant (teacher or parent) | Teacher/parent leave page |
| Manual payment recorded by admin, or online payment succeeds | Student and linked active parents | Student payments page / parent dashboard |
| Results published for a class/section | Students in the result summary (fallback: active students in the class/section) and their linked active parents | Student/parent results pages |
| Marks edit request created by teacher | Active `ADMIN` users | `/dashboard/results/edit-requests` |
| Marks edit request approved/rejected | The requesting teacher | `/teacher-dashboard/results/edit-requests` |

**Recipient resolution details**

- Students and teachers are considered active when their profile `accountStatus` is `ACTIVE` with a non-empty `userId`.
- Parents, admins, coordinators, and other user accounts are checked against the Better Auth `user` collection and excluded when `banned: true`.
- Parent recipients are resolved through `parent_students` links; only active `PARENT` accounts linked to the relevant student receive child-related notifications.
- Recipients are deduplicated before insertion, so multiple links to the same parent do not create duplicate notifications.

### Polling and UI Behavior

- The notification bell (`NotificationBell`) polls `/api/notifications/unread-count` every **45 seconds**, but only while the browser tab is visible.
- Returning to the tab (`visibilitychange`) triggers an immediate unread-count refresh.
- Header and public Navbar bells share one module-level unread store and one polling timer, so multiple mounted bells do not create duplicate timers.
- The bell badge shows the unread count and caps display at `99+`; background refresh errors are silent and keep the last count.
- Opening the dropdown fetches page 1 with 10 items. **Load more** fetches subsequent pages.
- Clicking a notification link marks it read (when unread) and navigates to its safe internal link.
- Per-item actions: **mark as read** and **delete**. Header action: **mark all read**. Actions update the UI optimistically and roll back on failure, with Sonner toast feedback.
- The notification popover handles loading skeletons, empty state, error/retry state, outside-click close, and Escape close.

### Duplicate Prevention

- A partial unique MongoDB index on `(userId, dedupeKey)` prevents the same event key from being delivered twice to the same user while still allowing the same event to fan out to different users. Notifications without a `dedupeKey` are not constrained by this index.
- Batch inserts deduplicate keys in memory and use unordered inserts; duplicate-key errors are counted/skipped rather than failing the invoking request.
- Event keys encode the domain event, for example `notice:<id>:published`, `activity:<id>:published`, `homework:<id>:published`, `payment:<id>:success`, `exam:<examId>:result:<classId>:<sectionId>:published`, and edit-request created/reviewed keys.
- Homework update notifications include a short signature of description and due date so identical updates do not resend.
- Attendance correction keys include the correction version/timestamp, previous status, and new status.

### Security and Ownership

- All `/api/notifications` routes require `verifyAuth`.
- List, unread-count, mark-read, mark-all-read, and delete operations are scoped to `req.user.id`; clients cannot read, mark, or delete another user's notifications.
- Notification IDs must be valid 24-character ObjectId strings; missing/foreign notifications return `404`.
- Inputs are sanitized and length-limited. Links must be safe internal paths starting with `/` and cannot be protocol-relative, external, contain backslashes, or contain control characters.
- Link sanitization is applied again in the dropdown item before rendering an anchor.
- Metadata is size-limited and strips `__proto__`, `constructor`, and `prototype` keys.

---

## Environment Variables

All examples below use placeholders. Never commit real secrets, API keys, passwords, or database credentials.

### Backend — `api/.env`

```env
# Server
PORT=5000

# Database
MONGODB_URI=mongodb://127.0.0.1:27017
DB_NAME=school_diary

# Better Auth
BETTER_AUTH_SECRET=replace-with-a-long-random-secret
BETTER_AUTH_URL=http://localhost:5000

# Frontend/callback base URLs
CLIENT_URL=http://localhost:3000
API_BASE_URL=http://localhost:5000

# Receipt PDF branding (optional)
SCHOOL_NAME=School Diary
SCHOOL_ADDRESS=Your school address

# SSLCommerz online payments (required for student online payments)
SSLCOMMERZ_STORE_ID=your-sslcommerz-store-id
SSLCOMMERZ_STORE_PASSWORD=your-sslcommerz-store-password
SSLCOMMERZ_STORE_IS_LIVE=false

# Image uploads and activity image generation
IMGBB_API_KEY=your-imgbb-api-key
POLLINATIONS_API_KEY=your-pollinations-api-key

# Admin AI assistant (set AI_AGENTS_ENABLED=true to enable tools)
AI_AGENTS_ENABLED=false
AI_PROVIDER=openrouter
OPENROUTER_API_KEY=your-openrouter-api-key
```

| Variable | Required for core API? | Used by | Notes |
| --- | --- | --- | --- |
| `PORT` | Optional | `api/src/index.js` | API port; defaults to `5000`. |
| `MONGODB_URI` | Yes | `api/src/config/db.js` | MongoDB connection string. |
| `DB_NAME` | Yes | `api/src/config/db.js` | MongoDB database name. |
| `BETTER_AUTH_SECRET` | Yes | `api/src/config/auth.js` | Better Auth signing/encryption secret. Use a long random value. |
| `BETTER_AUTH_URL` | Yes | `api/src/config/auth.js` | Public base URL of the API/Better Auth server. |
| `CLIENT_URL` | Optional in code, required for deployed payments | `api/src/config/sslcommerz.js`, `payment.controller.js` | Frontend base URL used for payment result redirects; defaults to `http://localhost:3000`. |
| `API_BASE_URL` | Optional in code, required for deployed payments | `api/src/config/sslcommerz.js`, `payment.service.js` | API base URL used for SSLCommerz callback URLs; defaults to `http://localhost:5000`. |
| `SCHOOL_NAME` | Optional | `api/src/modules/payments/receipt.pdf.service.js` | School name printed on PDF receipts; has a default fallback. |
| `SCHOOL_ADDRESS` | Optional | `api/src/modules/payments/receipt.pdf.service.js` | School address printed on PDF receipts; defaults to empty. |
| `SSLCOMMERZ_STORE_ID` | Required for online payments | `api/src/config/sslcommerz.js` | SSLCommerz store ID. |
| `SSLCOMMERZ_STORE_PASSWORD` | Required for online payments | `api/src/config/sslcommerz.js` | SSLCommerz store password. |
| `SSLCOMMERZ_STORE_IS_LIVE` | Optional | `api/src/config/sslcommerz.js` | Only the exact string `true` enables live mode; otherwise sandbox endpoints are used. |
| `IMGBB_API_KEY` | Required for image uploads | `api/src/modules/uploads/upload.service.js` | ImgBB key for manual uploads and storing generated images. |
| `POLLINATIONS_API_KEY` | Required for AI activity images | `api/src/modules/uploads/upload.service.js` | Pollinations key for activity image generation. |
| `AI_AGENTS_ENABLED` | Required for admin assistant | `api/src/modules/ai/ai.service.js` | Must be `true` to enable the AI tool-calling assistant. |
| `AI_PROVIDER` | Required for admin assistant | `api/src/modules/ai/ai.service.js` | Must be `openrouter` in the current implementation. |
| `OPENROUTER_API_KEY` | Required for admin assistant | `api/src/modules/ai/ai.service.js` | OpenRouter API key. |

### Frontend — `web/.env.local`

```env
NEXT_PUBLIC_API_URL=http://localhost:5000
```

| Variable | Required? | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | Yes | Base URL of the Express API, used by pages, `auth-client.js`, `notification-api.js`, and `uploadImage.js`. Use no trailing slash. |

---

## Screenshots

No product screenshots are currently stored in the repository. The files under `web/public/images/` are logo assets and a public hero illustration, not application screenshots.

Add screenshots later under a dedicated documentation folder (suggested: `docs/screenshots/`) and replace the placeholders below with actual images. No image paths are linked here yet to avoid broken links.

| Preview | Screen | Suggested content |
| --- | --- | --- |
| _Screenshot placeholder_ | **Public home page** | Hero, public statistics, upcoming activities, and feature sections |
| _Screenshot placeholder_ | **Public notice board and notice details** | Published notices, filters, and the notice detail view |
| _Screenshot placeholder_ | **Login page** | Email/password sign-in and administrator-only account guidance |
| _Screenshot placeholder_ | **Admin dashboard** | Statistics, recent students, and navigation |
| _Screenshot placeholder_ | **Admin exams and results** | Exam configuration, marks review, or result workflow/audit trail |
| _Screenshot placeholder_ | **Admin AI assistant** | Chat interface and notice-draft publish confirmation |
| _Screenshot placeholder_ | **Teacher dashboard and attendance** | Today's schedule, quick actions, and class attendance |
| _Screenshot placeholder_ | **Teacher marks entry** | Assigned exam selection and marks entry/edit-request flow |
| _Screenshot placeholder_ | **Student dashboard, payments, attendance, and diary** | Routine/notices/activities on the dashboard, plus payments, attendance, diary, and results pages |
| _Screenshot placeholder_ | **Student results and marksheet** | Published results filters and PDF marksheet download |
| _Screenshot placeholder_ | **Parent dashboard and child results** | Child selector, profile overview, and linked-child data |
| _Screenshot placeholder_ | **Activity coordinator activities** | Activity listing and create/manage screens |
| _Screenshot placeholder_ | **Public activities and about/contact pages** | Published activities, About content, and Contact form |

---

## Security and Limitations

### Security Measures

| Measure | Implementation |
| --- | --- |
| **Session-based authentication** | Better Auth manages email/password authentication and sessions; protected API routes validate the session through `verifyAuth`. |
| **No public self-registration** | `disableSignUp: true` and the role field is not client-writable (`input: false`). |
| **Server-side RBAC** | Role guards run on API routes, and services enforce ownership/relationship rules (parent-child links, student self-access, teacher assignments, scoped receipts, published-only results, and notification ownership). |
| **Published-result gating** | Students and parents only receive results and marksheets whose result summary status is `PUBLISHED`; teachers cannot change result workflow status. |
| **Payment verification** | Online payments use SSLCommerz; callbacks validate the transaction and verify transaction ID, amount, currency, and validation ID before finalizing. Manual payments are admin-only. |
| **Upload restrictions** | `/api/uploads/image` accepts only JPG, PNG, and WEBP, enforces a 5 MB limit, and uses memory storage before uploading to ImgBB. |
| **Notification hardening** | Notification queries are user-scoped, links are restricted to safe internal paths, inputs/metadata are sanitized and size-limited, and duplicates are prevented with a unique index. |
| **Secret handling** | `.env` and `.env.*` files are git-ignored in both apps; environment examples use placeholders only. |
| **Password change and account status** | Users can change passwords through Better Auth; student/teacher account status is managed by admins and used for active-recipient resolution. |

### Known Limitations

| Area | Verified limitation or gap |
| --- | --- |
| **Production CORS and trusted origins** | `api/src/index.js` hardcodes `origin: "http://localhost:3000"` and `api/src/config/auth.js` hardcodes `trustedOrigins: ["http://localhost:3000"]`. Update both for any deployed frontend domain. Setting `CLIENT_URL` alone does not update CORS or Better Auth trusted origins. |
| **Initial admin and password reset** | There is no first-admin provisioning script or default credential; the login page's **Forgot Password?** link points to `/forgot-password`, which has no page. Password changes work only for signed-in users. |
| **Generic User Management** | `/dashboard/users` is a *coming soon* item. Account creation is limited to the student, teacher, parent, and coordinator flows; coordinator accounts can be created but not listed/edited/deleted in the UI. |
| **Coordinator feature gaps** | The coordinator dashboard cards are static `0`s; there is no participant management, activity attendance, coordinator notices feature, or coordinator-targeted notification emitter. Coordinator activity creation has no image upload (the UI shows *coming soon*), while the admin activity UI has manual and AI image support. |
| **Teacher My Classes and admin homework** | Assignments drive teacher APIs, but the dedicated classes page has no implementation. There is no admin homework management page or admin-only homework API. |
| **Frontend route guards** | Role-specific layouts/menus exist, and the API rejects unauthorized requests, but a user navigating directly to a role dashboard route is not redirected by a frontend guard because Next.js middleware is not used for route guarding. |
| **Online payments configuration** | Student online payments require SSLCommerz credentials, publicly reachable callback URLs (`API_BASE_URL`, `CLIENT_URL`), and correct production origins. Without them, the student payment page cannot complete gateway checkout. Parent receipt APIs exist, but the current parent UI does not expose a payments/receipts page. |
| **Contact form delivery** | It validates and opens a prefilled `mailto:` draft only; no backend endpoint, storage, or email delivery exists. |
| **AI and image services** | AI assistant requires `AI_AGENTS_ENABLED=true`, `AI_PROVIDER=openrouter`, and `OPENROUTER_API_KEY`; manual image uploads require `IMGBB_API_KEY`; AI activity images also require `POLLINATIONS_API_KEY`. Activity image generation is only exposed in the admin UI, not the coordinator UI. |
| **Notification delivery** | Notifications are polling-based, not real-time. Unread count refreshes every 45 seconds while visible. There is no WebSocket/SSE push, email/push notification delivery, or notification preferences screen. Event notification writes are best-effort and failures are logged without failing the main action. `SYSTEM` notifications have no emitter. |
| **Automated tests and CI** | The repository includes utility scripts in `api/scripts/` (including smoke-test and migration scripts), but neither `package.json` defines a `test` script and no CI workflow is present. |
| **API hardening** | No dedicated API rate-limiting or security-header middleware was found in `api/src` (no Helmet/rate-limit configuration). |
| **Notice media controls** | The public notice detail page can render image/attachment fields if returned by the API, but the admin notice create flow exposes title, description, category, priority, expiry date, and draft/published status only. |
| **Exam-type management** | Exam types are seeded at startup and selectable when creating an exam, but no page calls the `/api/exams/types` create/update/delete endpoints. |
| **Public diagnostic route** | `GET /api/homework/test` is unauthenticated and returns a static JSON message confirming the homework router is registered. |
| **Activity screen parity** | Admin has image upload and AI generation; the coordinator activity flow exposes text/date/venue fields only. |

---

## Future Improvements

These are potential next steps and are **not implemented** unless described above as available.

| Area | Potential next step |
| --- | --- |
| **User management** | Add a generic User Management area with user listing, status controls, role management, and safe account deactivation. |
| **Account lifecycle** | Add an explicit first-admin bootstrap/seeding path and a complete forgot-password/reset-password flow. |
| **Deployment configuration** | Move CORS origins, Better Auth trusted origins, and frontend/backend callback URLs to environment configuration, and add deployment documentation for production. |
| **Coordinator workflows** | Add coordinator participant registration/rosters, activity attendance, coordinator notices, live dashboard statistics, and image upload in coordinator activity forms. |
| **Teacher and admin academic tools** | Implement the teacher **My Classes** page and, if desired, an admin homework oversight/moderation module. |
| **Parent payments** | Add parent-facing payment and receipt screens that use the existing receipt APIs. |
| **Notifications** | Add a full notification center page with filtering/pagination, preferences, and optional email/push delivery; consider SSE or WebSocket delivery for real-time updates. |
| **Homework submission** | Add assignment submission and grading for student homework. |
| **Notice publishing** | Add admin UI support for notice images/attachments and richer notice publishing controls. |
| **Security hardening** | Add rate limiting, security headers, request validation/schema tooling, and explicit frontend route guards. |
| **Testing and CI** | Replace utility smoke scripts with or supplement them with an automated test suite and CI workflow. |
| **Accessibility and E2E** | Improve accessibility and add end-to-end tests across public, admin, teacher, student, parent, and coordinator flows. |

---

## License and Author

| Field | Details |
| --- | --- |
| **License** | No `LICENSE` file or license declaration was found in the repository. Add a license before distributing the project and replace this placeholder: `[Add license name and license text or LICENSE file]`. |
| **Author / Maintainer** | `[Add author/maintainer name and preferred contact details]` |
| **Repository** | [github.com/raihankabir1952/School_Diary](https://github.com/raihankabir1952/School_Diary) |
