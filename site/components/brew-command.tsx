"use client";

import { useEffect, useRef, useState } from "react";
import { CheckIcon, CopyIcon } from "@/components/icons";
import { SITE } from "@/lib/site";

/** The install line, copied in one click. The copy icon turns into a check for a moment, then back. */
export function BrewCommand() {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const command = useRef<HTMLSpanElement>(null);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(SITE.brew);
    } catch {
      // No clipboard access (an embedded frame, an old browser): select the line so a keyboard copy takes it.
      const range = document.createRange();
      if (command.current) range.selectNodeContents(command.current);
      getSelection()?.removeAllRanges();
      getSelection()?.addRange(range);
      return;
    }
    setCopied(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="brew">
      <code>
        <span aria-hidden="true">$ </span>
        <span ref={command}>{SITE.brew}</span>
      </code>
      <button type="button" onClick={copy} aria-label="Copy the install command" data-copied={copied || undefined}>
        <CopyIcon />
        <CheckIcon />
      </button>
      <span className="sr-only" aria-live="polite">
        {copied ? "Copied" : ""}
      </span>
    </div>
  );
}
