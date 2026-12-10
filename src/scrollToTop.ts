import type { MouseEvent } from "react";

/** Scroll to the very top of the page (above the sticky header) without leaving a #hash in the URL. */
export function scrollToTop(event: MouseEvent<HTMLAnchorElement>) {
  event.preventDefault();
  window.scrollTo({ top: 0, behavior: "smooth" });
  if (location.hash) history.replaceState(null, "", location.pathname + location.search);
}
