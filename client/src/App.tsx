import { clientEnv } from './config/env';

export function App() {
  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center px-4 py-12">
      <section className="w-full max-w-2xl rounded-2xl border border-slate-800 bg-slate-900/80 p-8 shadow-xl">
        <span className="inline-flex items-center rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
          Phase 0 · Project Foundation
        </span>

        <h1 className="mt-4 text-3xl font-bold tracking-tight text-white">
          Event Ticket Booking System
        </h1>

        <p className="mt-3 text-sm leading-relaxed text-slate-300">
          Core monorepo foundation initialized with React, TypeScript (strict mode), Vite,
          Tailwind CSS, Express, and Mongoose.
        </p>

        <dl className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-4">
            <dt className="text-xs font-medium uppercase tracking-wider text-slate-400">
              API Base URL
            </dt>
            <dd className="mt-1 font-mono text-sm text-slate-200">{clientEnv.apiBaseUrl}</dd>
          </div>

          <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-4">
            <dt className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Next Milestone
            </dt>
            <dd className="mt-1 text-sm font-medium text-slate-200">
              User Registration (Awaiting Approval)
            </dd>
          </div>
        </dl>
      </section>
    </main>
  );
}

export default App;
