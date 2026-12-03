# Project memory

## Product intent & audience

- "Task Management Application" — an internship project deliverable emphasizing completeness, clean/modular well-commented code, and the ability to explain how it works.
- Core features: token-based auth (register/login/logout) with strict per-user task ownership; full task CRUD (title, description, status: pending/in_progress/completed; priority: low/medium/high; due date); status/priority filtering plus search; real-time updates over WebSockets; responsive desktop/mobile UI.
- Users expect production-worthy, fully functional output with run/test instructions.

## Brand personality & voice

- Professional, clear, educational tone suited to an intern presenting their work.

## Visual design & UX direction

- Modern, clean dashboard: stat chips (total, pending, in progress, overdue), search box, status and priority filter pills, responsive card grid (1 col mobile → 3 cols desktop).
- Task cards show status cycle button (circle icon), three-dot menu for edit/delete; overdue tasks get a red badge.
- Combined login/register auth screen; create/edit via modal form; "Live" header indicator for WebSocket connection state.
- Built with Tailwind classes and lucide-react icons per project conventions.

## Decisions, constraints & rationale

- Architecture: React 18 + TypeScript + Vite frontend; Supabase as the backend — Postgres for data, Supabase Auth for email/password sessions (auto token refresh), Supabase Realtime (WebSocket-based) for live updates. No separate backend to write or host.
- Single `tasks` table: `id`, `user_id`, `title`, `description`, `status`, `priority`, `due_date`, `created_at`, `updated_at` (auto-maintained); `user_id` set by the database.
- Row Level Security with four owner-scoped policies enforces per-user task ownership server-side (secure even against forged requests).
- Realtime channel per signed-in user, filtered to their own tasks; broadcasts insert/update/delete to all tabs/devices.
- One-click status cycling (pending → in progress → completed) on each card.
- Friendly auth error handling (duplicate accounts, wrong password, short password).
- Realtime is verified against a live database migration; production build verified passing.
- Reference for this turn's structure: `src/lib` (supabase client, task data layer, types), `src/context` (AuthContext, TaskContext), `src/pages` (AuthPage, DashboardPage), `src/components` (TaskCard, TaskFormModal).

## Open questions & assumptions

- UI flows were verified via build + DB policy checks only; manual click-through testing in preview is still recommended.
- Local run instructions assume `npm install && npm run dev`; no separate backend setup needed (Supabase hosted).
- No email confirmation/password-reset flows implemented; not requested.
- Testing real-time cross-tab requires signing into the same account in two tabs.