import type { ComponentProps } from "react";

/** A link that leaves the site. It opens in a new tab, so the night is still here when you come back. */
export function Out({ children, ...link }: ComponentProps<"a">) {
  return (
    <a {...link} target="_blank" rel="noopener">
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}
