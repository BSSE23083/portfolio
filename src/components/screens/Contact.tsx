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

/* iOS-style filled glyphs (24 x 24) for the round action buttons, like the Contacts app */
const GLYPHS: Record<string, ReactNode> = {
  message: <path d="M12 3.5c-5 0-9 3.3-9 7.5 0 2.3 1.2 4.4 3.2 5.8-.2 1.3-.8 2.6-1.8 3.6 1.9 0 3.6-.7 4.8-1.7.9.2 1.8.3 2.8.3 5 0 9-3.4 9-7.5S17 3.5 12 3.5Z" />,
  call: <path d="M7 2.8c.6-.2 1.2.1 1.5.6l1.6 3.2c.3.6.2 1.3-.3 1.7L8.3 9.5a12.3 12.3 0 0 0 6.2 6.2l1.2-1.5c.4-.5 1.1-.6 1.7-.3l3.2 1.6c.5.3.8.9.6 1.5l-.6 2.2c-.2.8-.9 1.3-1.7 1.3C10.6 20.5 3.5 13.4 3.5 5.1c0-.8.5-1.5 1.3-1.7Z" />,
  mail: (
    <>
      <path d="M3 7.2V17a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V7.2l-8.2 5.6a1.4 1.4 0 0 1-1.6 0Z" />
      <path d="M4 5h16c.4 0 .8.1 1 .4l-9 6.1-9-6.1c.2-.3.6-.4 1-.4Z" />
    </>
  ),
  instagram: <path fillRule="evenodd" d="M8 3h8a5 5 0 0 1 5 5v8a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5V8a5 5 0 0 1 5-5Zm4 4.6a4.4 4.4 0 1 0 0 8.8 4.4 4.4 0 0 0 0-8.8Zm0 2a2.4 2.4 0 1 1 0 4.8 2.4 2.4 0 0 1 0-4.8Zm5.1-3.6a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2Z" />,
};

function Glyph({ name }: { name: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden fill="currentColor">
      {GLYPHS[name]}
    </svg>
  );
}

const phone = CONTACT.find((c) => c.label === "Phone");
const email = CONTACT.find((c) => c.label === "Email");
const instagram = CONTACT.find((c) => c.label === "Instagram");

/** The round buttons under the name, as in the iOS Contacts app. */
const ACTIONS = [
  phone && { glyph: "message", label: "message", href: `sms:${phone.href.replace("tel:", "")}` },
  phone && { glyph: "call", label: "call", href: phone.href },
  email && { glyph: "mail", label: "mail", href: email.href },
  instagram && { glyph: "instagram", label: "instagram", href: instagram.href },
].filter(Boolean) as { glyph: string; label: string; href: string }[];

/** The details below, one rounded group each, with the iOS field names. */
const FIELDS = [
  phone && { label: "mobile", value: phone.value, href: phone.href },
  email && { label: "email", value: email.value, href: email.href },
  instagram && { label: "instagram", value: `instagram.com/${instagram.value}`, href: instagram.href },
].filter(Boolean) as { label: string; value: string; href: string }[];

/**
 * The phone's screen (Contact): Abdul's card in the iOS Contacts app, light mode, as on an iPhone 14 (notch, status
 * bar, back button, grey initials picture, round action buttons, grouped fields, home bar). Sizes are in iPhone points
 * (`--pt` = 1/390 of the screen's width), so it matches a real iPhone at any size. Shown exactly over the 3D phone.
 */
export function PhoneContact({ onClose }: { onClose: () => void }) {
  return (
    <div className="ios">
      <div aria-hidden className="ios-notch" />
      <div aria-hidden className="ios-status">
        <span className="ios-time">9:41</span>
        <span className="ios-status-icons">
          <svg viewBox="0 0 18 12" fill="currentColor">
            <rect x="0" y="8" width="3" height="4" rx="1" />
            <rect x="5" y="5.5" width="3" height="6.5" rx="1" />
            <rect x="10" y="3" width="3" height="9" rx="1" />
            <rect x="15" y="0" width="3" height="12" rx="1" />
          </svg>
          <svg viewBox="0 0 16 12" fill="currentColor">
            <path d="M8 2.2a9.4 9.4 0 0 1 6.6 2.7l1.2-1.3A11.2 11.2 0 0 0 8 .4 11.2 11.2 0 0 0 .2 3.6l1.2 1.3A9.4 9.4 0 0 1 8 2.2Zm0 3.6a5.8 5.8 0 0 1 4.1 1.7l1.2-1.3A7.6 7.6 0 0 0 8 4a7.6 7.6 0 0 0-5.3 2.2l1.2 1.3A5.8 5.8 0 0 1 8 5.8Zm0 3.5L10.4 7a3.4 3.4 0 0 0-4.8 0Z" />
          </svg>
          <svg viewBox="0 0 27 12">
            <rect x="0.5" y="0.5" width="23" height="11" rx="3.4" fill="none" stroke="currentColor" strokeOpacity="0.4" />
            <rect x="2" y="2" width="20" height="8" rx="2" fill="currentColor" />
            <path d="M25 4v4c.8-.3 1.4-1.1 1.4-2S25.8 4.3 25 4Z" fill="currentColor" fillOpacity="0.4" />
          </svg>
        </span>
      </div>

      <div className="ios-nav">
        <button type="button" onClick={onClose} className="ios-back">
          <svg viewBox="0 0 12 21" aria-hidden fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M10 2 2 10.5 10 19" />
          </svg>
          Desk
        </button>
      </div>

      <div data-scroll className="ios-body">
        <div className="ios-avatar" aria-hidden>
          AS
        </div>
        <h2 className="ios-name">Abdul Samad Sohail</h2>
        <p className="ios-subtitle">{ABOUT.title}</p>

        <div className="ios-actions">
          {ACTIONS.map((a) => (
            <a key={a.label} href={a.href} {...external(a.href)}>
              <Glyph name={a.glyph} />
              <span>{a.label}</span>
            </a>
          ))}
        </div>

        {FIELDS.map((f) => (
          <a key={f.label} href={f.href} {...external(f.href)} className="ios-field">
            <span>{f.label}</span>
            <strong>{f.value}</strong>
          </a>
        ))}
      </div>
      <div aria-hidden className="ios-home" />
    </div>
  );
}
