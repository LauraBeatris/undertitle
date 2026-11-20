"use server";

import { headers } from "next/headers";
import { Resend, type ErrorResponse } from "resend";
import { createLimiter } from "@/lib/rate-limit";

export type WaitlistState =
  | { status: "idle" }
  | { status: "joined" }
  | { status: "error"; message: string; email: string };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TRY_AGAIN = "That didn't go through. Try again in a moment.";
const TOO_MANY = "Too many tries from here. Give it a few minutes.";
const BUSY = "The list is busy right now. Try again in a little while.";

// Each signup can cost a Resend contact and an email, so the form is throttled on the server:
// a few tries per visitor, and a ceiling on tries overall in case they come from many places.
// Both are checked before the address is looked up, so a refusal says nothing about who is on the list.
const allowVisitor = createLimiter(5, 10 * 60 * 1000);
const allowAnyone = createLimiter(200, 60 * 60 * 1000);

/** The caller's address as the host reports it. Vercel sets this header itself, so a client can't forge it there. */
async function visitor(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

/** The browser's first language, narrowed to the ones the welcome note is written in. */
async function locale(): Promise<"pt" | "en"> {
  const first = (await headers()).get("accept-language")?.split(",")[0]?.trim().toLowerCase() ?? "";
  return first.startsWith("pt") ? "pt" : "en";
}

function failed(step: string, error: ErrorResponse, email: string): WaitlistState {
  console.error(`[waitlist] could not ${step}:`, error.name, error.message);
  return { status: "error", message: TRY_AGAIN, email };
}

/**
 * Adds an email to the waitlist, which lives in Resend as contacts in one segment, and starts the welcome note.
 * The answer is the same whether the address is new or already on the list, so the form can't be used to look people up.
 */
export async function joinWaitlist(_prev: WaitlistState, formData: FormData): Promise<WaitlistState> {
  // Honeypot: people never see this field, bots fill it. Answer as if it worked.
  if (formData.get("company")) return { status: "joined" };

  const raw = formData.get("email");
  const email = typeof raw === "string" ? raw.trim().toLowerCase() : "";
  if (email.length > 320 || !EMAIL.test(email)) {
    return { status: "error", message: "That doesn't look like an email address.", email };
  }

  const apiKey = process.env.RESEND_API_KEY;
  const segmentId = process.env.RESEND_WAITLIST_SEGMENT_ID;

  if (!apiKey || !segmentId) {
    if (process.env.NODE_ENV !== "production") {
      console.info(`[waitlist] not configured, so ${email} was not saved. See .env.example.`);
      return { status: "joined" };
    }
    console.error("[waitlist] RESEND_API_KEY or RESEND_WAITLIST_SEGMENT_ID is not set.");
    return { status: "error", message: "The waitlist isn't open yet. Try again soon.", email };
  }

  if (!allowVisitor(await visitor())) return { status: "error", message: TOO_MANY, email };
  if (!allowAnyone("all")) return { status: "error", message: BUSY, email };

  const resend = new Resend(apiKey);

  // Resend keeps one contact per address, shared by every list in the account, so look before writing.
  const memberships = await resend.contacts.segments.list({ email, limit: 100 });

  if (memberships.data) {
    // Already on the list: give the same answer and don't send the note again.
    if (memberships.data.data.some((segment) => segment.id === segmentId)) return { status: "joined" };
    // Known from another list. Only add the segment: creating the contact again would undo an earlier unsubscribe.
    const added = await resend.contacts.segments.add({ email, segmentId });
    if (added.error) return failed("add to segment", added.error, email);
  } else if (memberships.error.name === "not_found") {
    const created = await resend.contacts.create({ email, segments: [{ id: segmentId }] });
    if (created.error) return failed("create contact", created.error, email);
  } else {
    return failed("look up contact", memberships.error, email);
  }

  // The welcome note is the "Undertitle waitlist welcome" automation in Resend, which this event starts.
  // It saves the language on the contact and sends the note in English or Portuguese. The copy lives in
  // the Resend templates "undertitle-waitlist-welcome-en" and "-pt", so it changes there, without a deploy.
  const started = await resend.events.send({ event: "waitlist.joined", email, payload: { locale: await locale() } });
  // They are on the list either way; a missed welcome isn't worth failing the signup for.
  if (started.error) console.error("[waitlist] could not start welcome:", started.error.name, started.error.message);

  return { status: "joined" };
}
