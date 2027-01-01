"use client";

import { useState } from "react";
import { studio } from "@/content/studio";

const draft = `mailto:${studio.email}?subject=${encodeURIComponent("I have an app idea")}&body=${encodeURIComponent("My idea, in one line:\n\n")}`;

/** Starts an email to us. On a computer that can open Gmail in the browser, so there it gets a tab of its own. */
export function Write() {
  return (
    <a className="go" href={draft} rel="noopener" onClick={(e) => (e.currentTarget.target = matchMedia("(pointer: fine)").matches ? "_blank" : "")}>
      Email us your idea
    </a>
  );
}

/** The address itself, for computers without an email app. */
export function Address() {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(studio.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }
  return (
    <span className="address">
      {studio.email} <button onClick={copy}>{copied ? "Copied" : "Copy"}</button>
    </span>
  );
}
