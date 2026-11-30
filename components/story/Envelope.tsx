"use client";

import { useId, useState, type FormEvent } from "react";
import { CLUE_ORDER, CLUE_TEXT, GREENHOUSE_PATH, checkAddress, isDone, type AddressCheck, type ClueId, type Journey } from "@/lib/journey-model";
import { completeTask } from "@/lib/journey";
import { addressHint } from "@/lib/story";

const FIELDS: Record<ClueId, { label: string; placeholder: string }> = {
  lane: { label: "Lane", placeholder: "which gali?" },
  house: { label: "House number", placeholder: "No. ?" },
  pin: { label: "PIN", placeholder: "404 …" },
};

/**
 * The finale's first half: the visitor writes the Old Greenhouse's new address
 * on the envelope, from the three lines they found. Forgiving about how it is
 * written, strict about what it says. A right address is a full page load of
 * that address: a real 404, laid out as a brand-new gali with the greenhouse in it.
 */
export function Envelope({ journey: j }: { journey: Journey }) {
  const id = useId();
  const [values, setValues] = useState<Record<ClueId, string>>({ lane: "", house: "", pin: "" });
  const [check, setCheck] = useState<AddressCheck | null>(null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const result = checkAddress(values.lane, values.house, values.pin);
    setCheck(result);
    if (!result.ok) {
      const first = CLUE_ORDER.find((c) => !result[c]);
      if (first) document.getElementById(`${id}-${first}`)?.focus();
      return;
    }
    completeTask("addressed");
    // A real navigation on purpose: the server answers this address with a real 404 and its own gali.
    window.location.assign(GREENHOUSE_PATH);
  };

  return (
    <form id="envelope" tabIndex={-1} className="envelope" onSubmit={submit} noValidate aria-labelledby={`${id}-title`} data-envelope>
      <p id={`${id}-title`} className="font-hand text-2xl text-wine">
        To: The Old Greenhouse
      </p>
      <p className="text-sm text-pencil">Write its new address from the three lines you found. The staff each know one line.</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,0.8fr)_minmax(0,1fr)]">
        {CLUE_ORDER.map((c) => {
          const wrong = check !== null && !check[c];
          return (
            <div key={c}>
              <label htmlFor={`${id}-${c}`} className="block text-sm font-bold">
                {FIELDS[c].label}
              </label>
              <input
                id={`${id}-${c}`}
                className="envelope-input"
                value={values[c]}
                placeholder={FIELDS[c].placeholder}
                autoComplete="off"
                spellCheck={false}
                maxLength={40}
                aria-invalid={wrong || undefined}
                aria-describedby={`${id}-${c}-note`}
                onChange={(e) => setValues((v) => ({ ...v, [c]: e.target.value }))}
                data-field={c}
              />
              <p id={`${id}-${c}-note`} className={`mt-1 text-sm ${wrong ? "font-bold text-ink-deep" : "text-pencil"}`}>
                {wrong ? addressHint(c, j) : isDone(j, c) ? `Your note: ${CLUE_TEXT[c]}` : "Not found yet."}
              </p>
            </div>
          );
        })}
      </div>
      <button type="submit" className="btn btn-ink mt-4" data-post-letter>
        Address the envelope and walk there
      </button>
      <p className="sr-only" aria-live="polite">
        {check && !check.ok ? `Not quite: ${CLUE_ORDER.filter((c) => !check[c]).map((c) => FIELDS[c].label).join(", ")} needs another look.` : ""}
      </p>
    </form>
  );
}
