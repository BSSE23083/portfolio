import type { ReactNode } from "react";
import { ABOUT, CONTACT } from "@/content/about";

/* ---------- Icons (24 x 24, drawn with the current text color) ---------- */

const ICONS: Record<string, ReactNode> = {
  Phone: <path d="M6.6 3.5h2.6l1.4 4-2 1.5a11 11 0 0 0 6.4 6.4l1.5-2 4 1.4v2.6a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.6 5.7a2 2 0 0 1 2-2.2Z" />,
  Email: (
    <>
      <rect x="3" y="5.5" width="18" height="13" rx="2.5" />
      <path d="m4 7.5 8 6 8-6" />
    </>
  ),
  Instagram: (
    <>
      <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.2" cy="6.8" r="0.6" fill="currentColor" />
    </>
  ),
};

export function ContactIcon({ label, size = 22 }: { label: string; size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {ICONS[label]}
    </svg>
  );
}

/** Short words for the round buttons under the name. */
const ACTION: Record<string, string> = { Phone: "call", Email: "mail", Instagram: "follow" };

/** Opens outside links in a new tab; phone and mail links open the visitor's own app. */
const external = (href: string) => (href.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {});

/**
 * Contact rows with an icon each (used in the About windows). The icon sits in a small cream tile with the navbar's
 * black outline and red under-shadow.
 */
export function ContactCard() {
  return (
    <ul className="contact-card">
      {CONTACT.map((c) => (
        <li key={c.label}>
          <a href={c.href} {...external(c.href)}>
            <span className="contact-icon">
              <ContactIcon label={c.label} />
            </span>
            <span className="contact-text">
              <span>{c.label}</span>
              <strong>{c.value}</strong>
            </span>
            <span aria-hidden className="contact-arrow">
              →
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}

/**
 * The phone's screen (Contact): drawn like an iPhone 14 contact card, with the notch, the status bar, Abdul's logo as
 * the picture, round quick buttons and the details below. It is shown exactly over the 3D phone's screen.
 */
export function PhoneContact({ onClose }: { onClose: () => void }) {
  return (
    <div className="iphone">
      <div aria-hidden className="iphone-notch" />
      <div aria-hidden className="iphone-status">
        <span>9:41</span>
        <span className="iphone-status-icons">
          <svg viewBox="0 0 18 12" width="17" height="11" fill="currentColor">
            <rect x="0" y="8" width="3" height="4" rx="1" />
            <rect x="5" y="5.5" width="3" height="6.5" rx="1" />
            <rect x="10" y="3" width="3" height="9" rx="1" />
            <rect x="15" y="0" width="3" height="12" rx="1" />
          </svg>
          <svg viewBox="0 0 16 12" width="15" height="11" fill="currentColor">
            <path d="M8 2.2a9.4 9.4 0 0 1 6.6 2.7l1.2-1.3A11.2 11.2 0 0 0 8 .4 11.2 11.2 0 0 0 .2 3.6l1.2 1.3A9.4 9.4 0 0 1 8 2.2Zm0 3.6a5.8 5.8 0 0 1 4.1 1.7l1.2-1.3A7.6 7.6 0 0 0 8 4a7.6 7.6 0 0 0-5.3 2.2l1.2 1.3A5.8 5.8 0 0 1 8 5.8Zm0 3.5L10.4 7a3.4 3.4 0 0 0-4.8 0Z" />
          </svg>
          <svg viewBox="0 0 26 12" width="25" height="11">
            <rect x="0.5" y="0.5" width="22" height="11" rx="3" fill="none" stroke="currentColor" strokeOpacity="0.5" />
            <rect x="2" y="2" width="17" height="8" rx="1.6" fill="currentColor" />
            <rect x="23.5" y="4" width="1.6" height="4" rx="0.8" fill="currentColor" fillOpacity="0.5" />
          </svg>
        </span>
      </div>

      <div data-scroll className="iphone-body">
        <button type="button" onClick={onClose} className="iphone-back">
          ‹ desk
        </button>
        <div className="iphone-avatar">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-cream.png" alt="" />
        </div>
        <h2 className="iphone-name">Abdul Samad</h2>
        <p className="iphone-role">{ABOUT.line}</p>

        <div className="iphone-actions">
          {CONTACT.map((c) => (
            <a key={c.label} href={c.href} {...external(c.href)} aria-label={`${ACTION[c.label] ?? c.label}: ${c.value}`}>
              <span className="iphone-action-icon">
                <ContactIcon label={c.label} size={20} />
              </span>
              <span>{ACTION[c.label] ?? c.label.toLowerCase()}</span>
            </a>
          ))}
        </div>

        <ul className="iphone-rows">
          {CONTACT.map((c) => (
            <li key={c.label}>
              <a href={c.href} {...external(c.href)}>
                <span className="iphone-row-icon">
                  <ContactIcon label={c.label} size={18} />
                </span>
                <span className="iphone-row-text">
                  <span>{c.label.toLowerCase()}</span>
                  <strong>{c.value}</strong>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>
      <div aria-hidden className="iphone-home" />
    </div>
  );
}
