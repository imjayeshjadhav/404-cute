"use client";

import Link from "next/link";
import { useId, useState, type FormEvent } from "react";

interface Ranked {
  id: string;
  href: string;
  label: string;
  blurb: string;
  score: number;
}

interface SortResponse {
  confident: boolean;
  explanation: string;
  ranking: Ranked[];
}

type State =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "done"; data: SortResponse; query: string };

/**
 * "Ask at the counter": describe what you were looking for and Jayesh sorts
 * it with the same rules as the gali (via /api/sort). Handles an empty or
 * too-short question, a slow server, a busy server and being offline.
 */
export function AskAtCounter({ initialHint }: { initialHint: string }) {
  const id = useId();
  const [value, setValue] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [state, setState] = useState<State>({ kind: "idle" });

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const q = value.trim();
    if (q.length < 2) {
      setFieldError("Write at least a word, like “seeds” or “prices”.");
      return;
    }
    setFieldError(null);
    setState({ kind: "loading" });
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 8000);
    try {
      const res = await fetch(`/api/sort?q=${encodeURIComponent(q)}`, { signal: controller.signal });
      if (res.status === 429) throw new Error("busy");
      if (!res.ok) throw new Error(String(res.status));
      setState({ kind: "done", data: (await res.json()) as SortResponse, query: q });
    } catch (error) {
      const busy = error instanceof Error && error.message === "busy";
      setState({
        kind: "error",
        message: busy
          ? "The counter is busy right now. Wait a moment and ask again, or use the gali above."
          : "The pneumatic tube jammed. Try again, or use the links at the top of the page.",
      });
    } finally {
      window.clearTimeout(timer);
    }
  }

  const top = state.kind === "done" ? state.data.ranking.filter((r) => r.score > 0).slice(0, 3) : [];

  return (
    <section aria-labelledby={`${id}-title`} className="paper ruled rounded-3xl p-6 sm:p-10">
      <div className="grid gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <div>
          <h2 id={`${id}-title`} className="text-3xl text-soil-deep sm:text-4xl">
            Ask at the counter
          </h2>
          <p className="mt-3 text-pencil">Looking for something in particular? Write a few words and Jayesh will sniff out the right house.</p>
          <p className="font-hand mt-4 text-lg text-ink">{initialHint}</p>
        </div>

        <div>
          <form onSubmit={onSubmit} noValidate className="flex flex-col gap-3 sm:flex-row sm:items-start">
            <div className="flex-1">
              <label htmlFor={`${id}-q`} className="block font-bold">
                What were you looking for?
              </label>
              <input
                id={`${id}-q`}
                name="q"
                type="text"
                autoComplete="off"
                maxLength={120}
                value={value}
                onChange={(e) => setValue(e.target.value)}
                aria-invalid={fieldError ? true : undefined}
                aria-describedby={fieldError ? `${id}-err` : `${id}-help`}
                placeholder="e.g. tomato seeds"
                className="font-hand mt-2 min-h-12 w-full rounded-xl border-2 border-soil-deep/70 bg-[#fffdf3] px-4 text-xl text-graphite placeholder:text-pencil/70 focus-visible:border-airmail"
              />
              {fieldError ? (
                <p id={`${id}-err`} className="mt-2 font-bold text-ink-deep">
                  {fieldError}
                </p>
              ) : (
                <p id={`${id}-help`} className="mt-2 text-sm text-pencil">
                  Spelling doesn&rsquo;t matter much. Jayesh reads by nose.
                </p>
              )}
            </div>
            <button type="submit" className="btn btn-ink sm:mt-8" disabled={state.kind === "loading"}>
              {state.kind === "loading" ? "Sniffing..." : "Ask Jayesh"}
            </button>
          </form>

          <div aria-live="polite" className="mt-6">
            {state.kind === "error" && <p className="font-bold text-ink-deep">{state.message}</p>}
            {state.kind === "done" && (
              <div className="anim-rise">
                <p className="font-hand text-xl text-graphite">
                  {state.data.confident ? state.data.explanation : `Hmm, “${state.query}” doesn't ring a bell. These are my closest guesses:`}
                </p>
                <ul className="mt-3 space-y-2">
                  {(top.length ? top : state.data.ranking.slice(0, 2)).map((r, i) => (
                    <li key={r.id}>
                      <Link
                        href={r.href}
                        className="group flex items-center justify-between gap-4 rounded-xl border-2 border-soil-deep/20 bg-cream px-4 py-3 transition-colors hover:border-ink hover:bg-white"
                      >
                        <span>
                          <span className="block font-bold text-airmail group-hover:text-ink-deep">
                            {r.label}
                            {i === 0 && state.data.confident ? " (best match)" : ""}
                          </span>
                          <span className="block text-sm text-pencil">{r.blurb}</span>
                        </span>
                        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" className="shrink-0 text-ink transition-transform group-hover:translate-x-1">
                          <path d="M4 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
