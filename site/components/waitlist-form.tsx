"use client";

import { useActionState } from "react";
import { joinWaitlist, type WaitlistState } from "@/app/actions";

const INITIAL: WaitlistState = { status: "idle" };

/** The page's one form. Once it works, the answer comes back set the way Undertitle sets a line: on a glass strip. */
export function WaitlistForm() {
  const [state, action, pending] = useActionState(joinWaitlist, INITIAL);

  if (state.status === "joined") {
    return (
      <div className="waitlist">
        <p className="strip-look done" role="status">
          You&apos;re on the list.
        </p>
        <p className="note">One email, on the day it ships.</p>
      </div>
    );
  }

  const error = state.status === "error" ? state.message : null;

  return (
    <form className="waitlist" action={action} noValidate>
      <div className="field" data-invalid={error ? "" : undefined}>
        <label className="sr-only" htmlFor="waitlist-email">
          Email address
        </label>
        <input
          id="waitlist-email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="you@example.com"
          required
          defaultValue={state.status === "error" ? state.email : ""}
          aria-invalid={error ? true : undefined}
          aria-describedby="waitlist-note"
        />
        {/* Honeypot: off screen and out of the tab order, so only bots fill it. */}
        <div className="trap" aria-hidden="true">
          <label htmlFor="waitlist-company">Company</label>
          <input id="waitlist-company" name="company" type="text" tabIndex={-1} autoComplete="off" />
        </div>
        <button className="btn dark" type="submit" disabled={pending}>
          {pending ? "Joining…" : "Join the waitlist"}
        </button>
      </div>
      <p className={error ? "note bad" : "note"} id="waitlist-note" role={error ? "alert" : undefined}>
        {error ?? "Just your email, used once: on the day Undertitle ships."}
      </p>
    </form>
  );
}
