"use client";

import { useEffect, useState } from "react";

/**
 * Only offers "Go back" when the visitor came from another page on this
 * site. From a fresh tab, there is nothing to go back to, so it stays hidden
 * and the Home link does the job.
 */
export function BackButton() {
  const [canGoBack, setCanGoBack] = useState(false);

  useEffect(() => {
    try {
      const ref = document.referrer ? new URL(document.referrer) : null;
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setCanGoBack(Boolean(ref && ref.origin === window.location.origin && window.history.length > 1));
    } catch {
      setCanGoBack(false);
    }
  }, []);

  if (!canGoBack) return null;
  return (
    <button type="button" className="btn btn-paper" onClick={() => window.history.back()}>
      Go back a page
    </button>
  );
}
