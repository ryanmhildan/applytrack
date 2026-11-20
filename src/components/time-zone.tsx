"use client";

import { useActionState, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { detectTimeZone, updateTimeZone } from "@/actions/account";
import { useI18n } from "@/i18n/client";

const browserZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
const noSubscribe = () => () => {};

/** The current minute, ticking; null on the server so the markup matches. */
const currentMinute = () => Math.floor(Date.now() / 60_000) * 60_000;
const everyMinute = (onChange: () => void) => {
  const timer = setInterval(onChange, 5_000);
  return () => clearInterval(timer);
};

/** The browser's zone after hydration, null on the server. */
function useBrowserZone() {
  return useSyncExternalStore(noSubscribe, browserZone, () => null);
}

/**
 * Saves the browser's time zone once, for accounts that have none yet, then
 * re-renders the page so times show in that zone. Renders nothing.
 */
export function TimeZoneSync() {
  const router = useRouter();
  useEffect(() => {
    let cancelled = false;
    detectTimeZone(browserZone()).then((saved) => {
      if (saved && !cancelled) router.refresh();
    });
    return () => {
      cancelled = true;
    };
  }, [router]);
  return null;
}

export type ZoneOption = { zone: string; label: string };

export function TimeZoneForm({
  current,
  auto,
  indonesia,
  others,
}: {
  current: string;
  /** No zone saved yet: the current one is a fallback until the browser reports. */
  auto: boolean;
  indonesia: ZoneOption[];
  others: ZoneOption[];
}) {
  const [state, action, pending] = useActionState(updateTimeZone, undefined);
  const { t, intl } = useI18n();
  // Uncontrolled, so a choice made before hydration is never reset; `zone` only drives the preview.
  const [zone, setZone] = useState(current);
  const select = useRef<HTMLSelectElement>(null);
  const device = useBrowserZone();
  const known = (z: string | null) => z !== null && [...indonesia, ...others].some((o) => o.zone === z);

  // A live clock in the chosen zone, so it's easy to tell the choice is right.
  const now = useSyncExternalStore(everyMinute, currentMinute, () => null);
  const clock = now !== null && new Intl.DateTimeFormat(intl, { timeZone: zone, weekday: "long", hour: "2-digit", minute: "2-digit" }).format(now);

  return (
    <form action={action} className="space-y-4">
      <div>
        <label htmlFor="timeZone" className="label">{t.settings.timeZoneLabel}</label>
        <select
          id="timeZone"
          name="timeZone"
          ref={select}
          defaultValue={current}
          onChange={(e) => setZone(e.target.value)}
          className="input max-w-md"
          aria-describedby="timeZone-hint"
        >
          <optgroup label={t.settings.timeZoneIndonesia}>
            {indonesia.map((o) => (
              <option key={o.zone} value={o.zone}>{o.label}</option>
            ))}
          </optgroup>
          <optgroup label={t.settings.timeZoneOther}>
            {others.map((o) => (
              <option key={o.zone} value={o.zone}>{o.label}</option>
            ))}
          </optgroup>
        </select>
        {state?.errors?.timeZone?.[0] && <p className="field-error">{state.errors.timeZone[0]}</p>}
        <p id="timeZone-hint" className="mt-1 text-xs text-ink-muted" aria-live="polite">
          {clock ? t.settings.timeZoneNow(clock) : " "}
          {auto && <> {t.settings.timeZoneAuto}</>}
        </p>
        {device && device !== zone && known(device) && (
          <button type="button" onClick={() => {
              if (select.current) select.current.value = device;
              setZone(device);
            }} className="mt-2 text-sm font-medium text-accent-ink hover:underline">
            {t.settings.timeZoneDevice(device.replaceAll("_", " "))}
          </button>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button disabled={pending} className="btn-primary">{pending ? t.common.saving : t.common.save}</button>
        {state?.ok && state.message && <p role="status" className="text-sm text-success">{state.message}</p>}
      </div>
    </form>
  );
}
