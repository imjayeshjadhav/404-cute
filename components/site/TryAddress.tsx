"use client";

import { useId, useState, type FormEvent } from "react";

const SUGGESTIONS = ["/letters/to-the-old-greenhouse", "/rates/for-a-very-heavy-worm", "/staff/the-mole-who-left"];

/**
 * Lets a visitor invent an address that doesn't exist and post a letter
 * to it. It uses a real navigation, so the result is a real 404.
 */
export function TryAddress() {
  const id = useId();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  function go(path: string) {
    const cleaned = path
      .trim()
      .replace(/^https?:\/\/[^/]+/i, "")
      .replace(/\s+/g, "-");
    if (cleaned.replace(/\//g, "").length < 2) {
      setError("Write an address with at least two letters in it.");
      return;
    }
    setError(null);
    const href = cleaned.startsWith("/") ? cleaned : `/${cleaned}`;
    // Full navigation, so the visitor sees exactly what a stranger would.
    window.location.assign(href);
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    go(value);
  }

  return (
    <form onSubmit={onSubmit} noValidate className="w-full">
      <label htmlFor={`${id}-addr`} className="block font-bold text-cream">
        Write an address that doesn&rsquo;t exist
      </label>
      <div className="mt-2 flex flex-col gap-3 sm:flex-row">
        <div className="flex min-h-12 flex-1 items-center rounded-xl border-2 border-soil-deep bg-cream px-3 focus-within:outline-3 focus-within:outline-solid focus-within:outline-offset-3 focus-within:outline-pink">
          <span className="font-hand shrink-0 text-xl text-pencil" aria-hidden="true">
            <span className="hidden sm:inline">underburrow.post</span>/
          </span>
          <input
            id={`${id}-addr`}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="my-missing-page"
            autoComplete="off"
            maxLength={80}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${id}-err` : undefined}
            className="font-hand min-w-0 flex-1 bg-transparent py-2 text-xl text-graphite outline-none placeholder:text-pencil/60"
          />
        </div>
        <button type="submit" className="btn btn-paper shrink-0 whitespace-nowrap">
          Post the letter
        </button>
      </div>
      {error && (
        <p id={`${id}-err`} className="mt-2 font-bold text-cream underline decoration-pink decoration-wavy underline-offset-4">
          {error}
        </p>
      )}
      <p className="mt-4 text-sm text-cream">
        Or try one of these:{" "}
        {SUGGESTIONS.map((s, i) => (
          <span key={s}>
            <a href={s} className="font-hand break-all text-lg text-cream underline decoration-pink decoration-2 underline-offset-4 hover:text-pink">
              {s}
            </a>
            {i < SUGGESTIONS.length - 1 ? ", " : ""}
          </span>
        ))}
      </p>
    </form>
  );
}
