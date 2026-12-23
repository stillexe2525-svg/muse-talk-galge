import type { ReactNode } from "react";

function icon(children: ReactNode, solid = false) {
  return (
    <svg className={solid ? "solid" : ""} viewBox="0 0 24 24" aria-hidden="true">
      {children}
    </svg>
  );
}

export const ICONS = {
  log: icon(<path d="M20 11.5a7.5 7.5 0 0 1-11 6.6L4 19.5l1.4-4.6A7.5 7.5 0 1 1 20 11.5ZM9 10h7M9 13.5h4.5" />),
  memory: icon(<path d="M12 20s-7.5-4.5-7.5-10.2A4.3 4.3 0 0 1 12 7.1a4.3 4.3 0 0 1 7.5 2.7C19.5 15.5 12 20 12 20Z" />),
  settings: icon(<path d="M4 8h9M17 8h3M4 16h3M11 16h9M15 5.8v4.4M9 13.8v4.4" />),
  close: icon(<path d="M7 7l10 10M17 7 7 17" />),
  mic: icon(<path d="M12 4a2.8 2.8 0 0 1 2.8 2.8v4.4a2.8 2.8 0 0 1-5.6 0V6.8A2.8 2.8 0 0 1 12 4ZM6 11.5a6 6 0 0 0 12 0M12 17.5V20" />),
  send: icon(<path d="M12 19V6M6.5 11 12 5.5 17.5 11" />),
  stop: icon(<rect x="5.5" y="5.5" width="13" height="13" rx="3" />, true),
  play: icon(<path d="M8 6.2v11.6a.8.8 0 0 0 1.2.7l9.2-5.8a.8.8 0 0 0 0-1.4L9.2 5.5a.8.8 0 0 0-1.2.7Z" />, true),
};
