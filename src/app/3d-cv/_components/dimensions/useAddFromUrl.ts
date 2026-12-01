'use client';

import { useEffect, useRef } from 'react';

/**
 * Opens the "add" form with one field already filled when the page is opened with ?add=<text>,
 * for example the Readiness report sends you to the Skills page with ?add=Customer%20Support.
 * It reads the address after the page has mounted (not with useSearchParams, which needs a
 * Suspense boundary and left a hidden second copy of the page behind), and only once.
 */
export function useAddFromUrl(field: string, open: (entry: null, presets?: Record<string, string>) => void) {
  const done = useRef(false);
  useEffect(() => {
    if (done.current) return;
    done.current = true;
    const value = new URLSearchParams(window.location.search).get('add')?.trim();
    if (!value) return;
    // Not cancelled on cleanup: the guard above stops a second run, and a cancelled timer would never open the form.
    window.setTimeout(() => open(null, { [field]: value.slice(0, 80) }), 0);
  }, [field, open]);
}
