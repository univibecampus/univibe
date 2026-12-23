# UniVibe

Campus community web application built for student onboarding and verified authentication, combining a React/TypeScript frontend, serverless OTP verification, and relational database tooling.

## Live Deployment
- Preview: [univibe-jade.vercel.app](https://univibe-jade.vercel.app/)
- Primary Domain: [univibe.club](https://univibe.club/)

## Why I Built This
Campus groups and student communities often struggle with low-trust signups and scattered onboarding flows. UniVibe focuses on a clean authentication experience (`/auth`) backed by server-side verification and structured persistence instead of client-only mock state.

## Architecture Overview
```text
Client (React + TypeScript + Tailwind CSS)
  ├── /auth onboarding & verification UI
  ├── Serverless API (/api/verify-otp.ts)
  └── Data Layer (Supabase + Drizzle ORM migrations)
