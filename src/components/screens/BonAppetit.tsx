"use client";

import { DM_Sans, Fraunces } from "next/font/google";
import type { ReactNode } from "react";
import { SiteImage } from "./SiteImage";

/**
 * Monitor, second tab: Bon Appétit, a shop website for a home bakery.
 * Shown in the bakery's own look (forest green, cream, rose; Fraunces + DM Sans) with CSS device mockups.
 * The videos are frame-exact captures of the real site (scripts/capture-bonappetit, see CLAUDE.md):
 *   /video/ba-desk-intro.mp4     the opening on a laptop: the cake turns with the scroll, blurs, the shop rises
 *   /video/ba-phone-intro.mp4    the same opening on a phone, on through the first sections
 *   /video/ba-desk-sections.mp4  cards rising in turn and the tilted ticker drifting
 * Screenshots are /images/ba-*.webp.
 */

// Loaded only when this page is shown (not preloaded for the whole room)
const display = Fraunces({ subsets: ["latin"], axes: ["SOFT", "opsz"], display: "swap", preload: false });
const sans = DM_Sans({ subsets: ["latin"], display: "swap", preload: false });

/** Muted, looping, plays by itself (also on iPhones: muted + playsInline). */
function Clip({ name, label }: { name: string; label: string }) {
  return (
    <video
      className="mk-media"
      src={`/video/${name}.mp4`}
      poster={`/video/${name}-poster.jpg`}
      autoPlay
      muted
      loop
      playsInline
      preload="auto"
      aria-label={label}
    />
  );
}

function Img({ name, alt }: { name: string; alt: string }) {
  return <SiteImage src={`/images/${name}.webp`} alt={alt} className="mk-media" />;
}

function Laptop({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`mk-laptop ${className}`}>
      <div className="mk-laptop-lid">
        <div className="mk-laptop-screen">{children}</div>
      </div>
      <div className="mk-laptop-base" />
    </div>
  );
}

function Phone({ children, className = "", style }: { children: ReactNode; className?: string; style?: React.CSSProperties }) {
  return (
    <div className={`mk-phone ${className}`} style={style}>
      <div className="mk-phone-screen">
        {children}
        <span aria-hidden className="mk-phone-island" />
      </div>
    </div>
  );
}

function Browser({ children, url = "Bon Appétit", className = "", style }: { children: ReactNode; url?: string; className?: string; style?: React.CSSProperties }) {
  return (
    <div className={`mk-browser ${className}`} style={style}>
      <div className="mk-browser-bar" aria-hidden>
        <i />
        <i />
        <i />
        <span>{url}</span>
      </div>
      <div className="mk-browser-screen">{children}</div>
    </div>
  );
}

function Label({ children }: { children: ReactNode }) {
  return <p className="text-[0.8rem] font-semibold uppercase tracking-[0.16em] text-[#c98f88]">{children}</p>;
}

export function BonAppetitScreen() {
  return (
    <div className={`ba ${sans.className} @container`}>
      {/* ---------- Hero: the opening, on a laptop and a phone ---------- */}
      <section className="ba-hero relative overflow-hidden bg-[#173b35] px-14 pb-24 pt-16 text-[#fbf6ec]">
        <div className="grid items-center gap-12 @4xl:grid-cols-[0.8fr_1.2fr]">
          <div>
            <Label>web · product</Label>
            <SiteImage src="/images/ba-logo.webp" alt="Bon Appétit" className="mt-6 block w-24" />
            <h2 className={`${display.className} mt-6 text-[3.4rem] font-black leading-[1.02] tracking-[-0.02em]`}>
              A cake shop that opens with a cake.
            </h2>
            <p className="mt-6 max-w-[26rem] text-[1.08rem] leading-relaxed text-[#fbf6ec]/80">
              The website for Bon Appétit, a home bakery: cakes by occasion, priced by the pound, brownies, custom cakes, and
              orders that arrive on WhatsApp already typed out.
            </p>
            <ul className="mt-8 flex flex-wrap gap-2 text-[0.82rem] font-semibold">
              {["Next.js 16", "Postgres + Drizzle", "Motion", "Tailwind 4"].map((t) => (
                <li key={t} className="rounded-full border border-[#fbf6ec]/25 px-3.5 py-1.5">
                  {t}
                </li>
              ))}
            </ul>
          </div>
          <div className="relative pb-6 pr-16">
            <Laptop>
              <Clip name="ba-desk-intro" label="The site's opening on a laptop: the cake turns with the scroll, then the shop rises over it" />
            </Laptop>
            <Phone className="absolute -bottom-6 right-0 w-[29%] rotate-[4deg]">
              <Clip name="ba-phone-intro" label="The same opening on a phone, then the first sections" />
            </Phone>
          </div>
        </div>
      </section>

      {/* ---------- The opening, explained ---------- */}
      <section className="bg-[#fbf6ec] px-14 py-20 text-[#173b35]">
        <div className="grid items-center gap-14 @4xl:grid-cols-[1fr_1fr]">
          <div className="order-2 @4xl:order-1">
            <Browser>
              <Clip name="ba-desk-sections" label="Scrolling the home page: occasion cards rise in turn and a tilted ticker drifts by" />
            </Browser>
          </div>
          <div className="order-1 @4xl:order-2">
            <Label>motion</Label>
            <h3 className={`${display.className} mt-3 text-[2.5rem] font-black leading-[1.05]`}>Scroll turns the cake.</h3>
            <p className="mt-5 text-[1.05rem] leading-relaxed text-[#173b35]/80">
              The opening is a turntable video cut into frames that follow the scroll, forwards and back. When the first
              heading arrives the cake softens, blurs and dims, and the shop slides up over it, so the screen is never
              empty.
            </p>
            <p className="mt-4 text-[1.05rem] leading-relaxed text-[#173b35]/80">
              Further down, cards rise one after another, headings slide up word by word and a tilted ticker drifts by. All
              of it is plain CSS, so it stays smooth on phones.
            </p>
          </div>
        </div>
      </section>

      {/* ---------- Ordering on a phone: three screens in a fan ---------- */}
      <section className="overflow-hidden bg-[#f4e2de] px-14 pb-24 pt-20 text-[#173b35]">
        <div className="mx-auto max-w-[44rem] text-center">
          <Label>ordering</Label>
          <h3 className={`${display.className} mt-3 text-[2.5rem] font-black leading-[1.05]`}>No checkout. Just WhatsApp.</h3>
          <p className="mt-5 text-[1.05rem] leading-relaxed text-[#173b35]/80">
            Pick a design, a size and a flavour, then one tap opens WhatsApp with the whole order written out. Instagram
            copies it and opens a DM. Pickup only, from tomorrow.
          </p>
        </div>
        <div className="mt-16 flex items-end justify-center gap-10">
          <Phone className="w-[22%] -rotate-[6deg] translate-y-6">
            <Img name="ba-phone-cakes" alt="Phone: the cake menu" />
          </Phone>
          <Phone className="w-[25%]">
            <Img name="ba-phone-product" alt="Phone: a cake's page with sizes and the WhatsApp button" />
          </Phone>
          <Phone className="w-[22%] rotate-[6deg] translate-y-6">
            <Img name="ba-phone-custom" alt="Phone: the custom cake request" />
          </Phone>
        </div>
      </section>

      {/* ---------- Desktop pages, overlapping ---------- */}
      <section className="bg-[#fbf6ec] px-14 py-20 text-[#173b35]">
        <div className="grid items-center gap-12 @4xl:grid-cols-[0.75fr_1.25fr]">
          <div>
            <Label>the shop</Label>
            <h3 className={`${display.className} mt-3 text-[2.5rem] font-black leading-[1.05]`}>Every cake, any flavour.</h3>
            <p className="mt-5 text-[1.05rem] leading-relaxed text-[#173b35]/80">
              Cakes are shown by occasion and priced by the pound; every design comes in any of the bakery&apos;s flavours.
              Custom cakes start from a description and up to three past cakes as inspiration, and the request is summed up
              as you go.
            </p>
          </div>
          <div className="relative h-[32rem]">
            <Browser className="absolute left-0 top-0 w-[78%] -rotate-[2deg]">
              <Img name="ba-desk-product" alt="A cake's page: photo, price, how to order and sizes" />
            </Browser>
            <Browser className="absolute bottom-0 right-0 w-[78%] rotate-[2deg]">
              <Img name="ba-desk-custom" alt="The custom cake request page with a live summary" />
            </Browser>
          </div>
        </div>
      </section>

      {/* ---------- Baker panel ---------- */}
      <section className="bg-[#173b35] px-14 pb-24 pt-20 text-[#fbf6ec]">
        <div className="grid items-center gap-12 @4xl:grid-cols-[1.25fr_0.75fr]">
          <div className="relative order-2 h-[32rem] @4xl:order-1">
            <Browser url="Bon Appétit · baker panel" className="absolute left-0 top-0 w-[78%]">
              <Img name="ba-admin-products" alt="Baker panel: the product list with on-sale switches" />
            </Browser>
            <Browser url="Bon Appétit · baker panel" className="absolute bottom-0 right-0 w-[70%] rotate-[2deg]">
              <Img name="ba-admin-product" alt="Baker panel: editing a cake's details, sizes and occasions" />
            </Browser>
          </div>
          <div className="order-1 @4xl:order-2">
            <Label>baker panel</Label>
            <h3 className={`${display.className} mt-3 text-[2.5rem] font-black leading-[1.05]`}>The bakery runs it.</h3>
            <p className="mt-5 text-[1.05rem] leading-relaxed text-[#fbf6ec]/80">
              A private panel for the baker: products with photos, sizes and prices, which occasions they appear under,
              sold-out sizes, the flavour list, and the shop&apos;s WhatsApp and pickup settings. A switch hides a product
              without deleting it.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
