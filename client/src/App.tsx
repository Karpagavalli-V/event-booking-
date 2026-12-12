import { RegisterForm } from './components/RegisterForm';

export function App() {
  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center px-4 py-12">
      <section className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900/80 p-8 shadow-xl">
        <span className="inline-flex items-center rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
          Phase 1 · User Registration
        </span>

        <h1 className="mt-4 text-2xl font-bold tracking-tight text-white">
          Event Ticket Booking System
        </h1>

        <p className="mt-2 text-sm leading-relaxed text-slate-300">
          Create your account to get started.
        </p>

        <RegisterForm />
      </section>
    </main>
  );
}

export default App;
