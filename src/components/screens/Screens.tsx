import type { ReactNode } from "react";
import type { ScreenId } from "@/config/objects";
import sizes from "@/content/image-sizes.json";
import { BonAppetitScreen } from "./BonAppetit";
import { ContactCard } from "./Contact";
import { PictureRing } from "./PictureRing";
import { SiteImage } from "./SiteImage";

/**
 * The content of each pop-up screen, laid out like Abdul's Figma file.
 * Images live in public/images (made from content/images-everythingelse by scripts/prepare-assets.py).
 */

type ImageName = keyof typeof sizes;

function Shot({ name, alt, className = "" }: { name: ImageName; alt: string; className?: string }) {
  const [width, height] = sizes[name];
  // eslint-disable-next-line @next/next/no-img-element
  return <SiteImage src={`/images/${name}.webp`} alt={alt} width={width} height={height} className={`block h-auto w-full ${className}`} />;
}

/* ---------- Monitor: user interface ---------- */

const RISHTAY_SCREENS: [ImageName, string][] = [
  ["rishtay-signup", "Sign up"],
  ["rishtay-email", "Enter email"],
  ["rishtay-email-code", "Email code"],
  ["rishtay-welcome", "Welcome and house rules"],
  ["rishtay-about-you", "Tell us about yourself"],
  ["rishtay-interests", "Pick your interests"],
  ["rishtay-photo-empty", "Add a profile picture"],
  ["rishtay-photo", "Profile picture added"],
  ["rishtay-privacy", "Privacy settings"],
  ["rishtay-ready", "Ready to search"],
  ["rishtay-home", "Home: suggested profiles"],
  ["rishtay-profile", "Profile and compatibility"],
];

function WorkScreen() {
  return (
    // Laid out by its own width (container queries), not the browser's: on the monitor it keeps its desktop layout.
    <div className="@container">
    <div className="pad mx-auto max-w-6xl">
      <div className="grid items-center gap-10 @3xl:grid-cols-[1fr_1.15fr]">
        <div>
          <p className="text-dim text-small">user interface</p>
          <h2 className="h-screen-title mt-1">Rishtay</h2>
          <Shot name="rishtay-logo" alt="Rishtay logo" className="mt-8 !w-36" />
          <div className="mt-8">
            <p className="text-dim text-small mb-3">button states</p>
            <div className="flex flex-wrap items-center gap-3">
              <Shot name="rishtay-button-default" alt="Button, default state" className="!w-32" />
              <Shot name="rishtay-button-pressed" alt="Button, pressed state" className="!w-36" />
              <Shot name="rishtay-button-disabled" alt="Button, disabled state" className="!w-36" />
            </div>
          </div>
        </div>
        <Shot name="rishtay-mockup" alt="Rishtay app shown on a phone" />
      </div>

      <h3 className="h-section mt-14">Screens</h3>
      <div className="grid grid-cols-2 gap-x-5 gap-y-8 @[40rem]:grid-cols-3 @5xl:grid-cols-4 @7xl:grid-cols-6">
        {RISHTAY_SCREENS.map(([name, alt]) => (
          <Shot key={name} name={name} alt={`Rishtay screen: ${alt}`} />
        ))}
      </div>
    </div>
    </div>
  );
}

/* ---------- VR headset: games ---------- */

function GamesScreen() {
  return (
    <div className="pad grid min-h-full place-items-center text-center">
      <div>
        <p className="text-dim text-small">game design</p>
        <h2 className="h-screen-title mt-3">Currently working on my FYP HEHE</h2>
      </div>
    </div>
  );
}

/* ---------- Sketchbook: mixed media (layout follows the Figma frame) ---------- */

function MixedMediaPage() {
  // Spacing on this page: 6rem between blocks, 4rem between a text and the object it describes.
  return (
    <div className="paper-dark pb-40 pt-20 md:pt-16">
      {/* Title in red script with a scribbled underline */}
      <div className="mx-auto w-[min(72%,30rem)]">
        <h2>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <SiteImage src="/title-mixed-media.png" alt="Mixed Media" className="block w-full" />
        </h2>
        <svg viewBox="0 0 300 22" className="-mt-[4%] block w-full" aria-hidden fill="none" stroke="#b8402f" strokeWidth="1.3" strokeLinecap="round">
          <path d="M12 9 C 80 3, 200 2, 290 7 C 200 8, 90 10, 20 15 C 100 11, 210 11, 284 13 C 190 15, 100 17, 40 19" />
        </svg>
      </div>

      <div className="mt-14 flex flex-col gap-16 md:mt-24 md:gap-24">
        {/* Pencil: text on the left; the studies sketchbook flush against the right edge (its image is cut there) */}
        <div className="grid items-center gap-10 pl-[6%] md:gap-16 md:grid-cols-[1fr_36%]">
          <p className="paper-text mx-auto max-w-[40rem] pr-[6%] md:pr-0">
            My pencil sketches are where I explore the fundamentals of light, shadow, and anatomy. It&apos;s my space for slow,
            intentional observation mapping out the wireframes of the physical world before they ever transition into a
            digital canvas.
          </p>
          <div className="ml-auto w-[70%] md:w-full">
            <Shot name="art-pencil-studies" alt="Sketchbook with pencil studies of a skull, an ear and an eye" />
          </div>
        </div>

        {/* Second sketchbook: centered, same height as the first (48.5% wide = the first one's 36% at this image's shape) */}
        <div className="mx-[6%] md:mx-auto md:w-[48.5%]">
          <Shot name="art-pencil-portraits" alt="Sketchbook with pencil portraits" />
        </div>

        {/* Oil: the white page sits at the far left of the screen, the ocean painting beside it */}
        <div className="grid items-center gap-10 pr-[6%] md:gap-16 md:grid-cols-[44%_1fr]">
          <div className="paper-note mx-[6%] md:-ml-[5%] md:mr-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <SiteImage src="/images/texture-tape.webp" alt="" className="tape -right-[10%] -top-[4%] rotate-[14deg]" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <SiteImage src="/images/texture-tape.webp" alt="" className="tape -bottom-[5%] -right-[8%] rotate-[24deg]" />
            <p className="paper-text">
              If sketching is the logic, oil painting is the atmosphere. I&apos;m drawn to the slow, meditative process of
              layering pigments and building texture over time. It allows me to step away from the pixel-perfect world and
              engage with the organic complexity of color and rendering in its most physical, vibrant form.
            </p>
          </div>
          <div className="mx-auto w-[66%] md:w-[55%]">
            <Shot name="art-oil-ocean" alt="Oil painting of the ocean, taped to the page" />
          </div>
        </div>

        {/* Painted bag and dragons */}
        <div className="mx-auto w-[88%] md:w-[56%]">
          <Shot name="art-oil-dragons" alt="Oil paintings of dragons, taped to the page" />
        </div>

        {/* Pen: centered text, then the big notebook */}
        <div className="flex flex-col items-center gap-10 px-[6%] md:gap-16">
          <p className="paper-text max-w-[54rem] text-center">
            These are my pen sketches born at random moments, in the margins of notebooks or on the backs of receipts. Using
            pen and ink forces a certain level of confidence there is no undo button. I love the raw, unedited energy of
            capturing a face or a scene in a few rapid strokes, wherever inspiration happens to strike.
          </p>
          <div className="w-full md:w-[72%]">
            <Shot name="art-pen" alt="Sketchbook with pen sketches of hands, a car and a camera" />
          </div>
        </div>
      </div>
    </div>
  );
}

const ILLUSTRATIONS: [ImageName, string][] = [
  ["illustration-venom", "Venom illustration"],
  ["illustration-mehran", "Mehran dashboard illustration"],
  ["illustration-civic", "Honda Civic illustration"],
  ["illustration-r34", "Skyline R34 illustration"],
  ["illustration-portrait", "Vector portrait illustration"],
  ["illustration-danny-zee", "Danny Zee poster illustration"],
];

function IllustrationsPage() {
  return (
    <div className="pad mx-auto max-w-5xl">
      <h2 className="h-screen-title text-center">Illustrations</h2>
      <div className="mt-10 grid grid-cols-2 gap-5 md:grid-cols-3">
        {ILLUSTRATIONS.map(([name, alt]) => (
          // eslint-disable-next-line @next/next/no-img-element
          <SiteImage key={name} src={`/images/${name}.webp`} alt={alt} className="block aspect-[3/4] w-full object-cover" />
        ))}
      </div>
    </div>
  );
}

/* ---------- Camera: generative AI (a spinning ring of pictures) ---------- */

const GENAI: ImageName[] = [
  "genai-door-garden",
  "genai-trolley-model",
  "genai-cove-1",
  "genai-doors",
  "genai-library",
  "genai-trolley",
  "genai-maison-bed",
  "genai-living-room",
  "genai-desk",
  "genai-arch-dining",
  "genai-cove-2",
  "genai-axis-table",
  "genai-round-tables",
];

function GenAiScreen() {
  return <PictureRing images={GENAI} alt="AI-generated furniture and interior visual" />;
}

/* ---------- Books: three separate pages ---------- */

const LOGOS: [ImageName, string][] = [
  ["logo-abdul", "Abdul's personal logo"],
  ["logo-slice", "Slice logo"],
  ["logo-bonappetit", "Bonappetit logo"],
  ["logo-fleur", "Fleur logo"],
  ["logo-sunny-villa", "Sunny Villa logo"],
];

function LogofolioPage() {
  return (
    <div className="pad page-head mx-auto max-w-5xl">
      <p className="text-small text-center tracking-[0.2em] text-[#8d877a]">design</p>
      <h2 className="h-screen-title mt-2 text-center">Logofolio</h2>
      <div className="logo-grid mt-20">
        {LOGOS.map(([name, alt]) => (
          <div key={name} className="logo-cell">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <SiteImage src={`/images/${name}.webp`} alt={alt} />
          </div>
        ))}
      </div>
    </div>
  );
}

function PackagingPage() {
  return (
    <div className="pad page-head">
      <p className="text-small text-center tracking-[0.2em] text-[#8d877a]">packaging</p>
      <h2 className="h-screen-title mt-2 text-center">Fleur</h2>
      <div className="mx-auto mt-10 max-w-[46rem]">
        <Shot name="fleur-packaging" alt="Fleur packaging design: logo, patterns, boxes and mockups" />
      </div>
    </div>
  );
}

const GOURMET: [ImageName, string][] = [
  ["gourmet-claudia-bed", "Claudia bed set"],
  ["gourmet-axis", "Axis center table set"],
  ["gourmet-aura", "Aura dining table"],
  ["gourmet-claudia-chair", "Claudia chair"],
  ["gourmet-luna-chair", "Luna chair"],
  ["gourmet-cove-dining", "Cove dining"],
  ["gourmet-14-august", "14 August, Independence Day"],
  ["gourmet-doors", "Doors"],
  ["gourmet-nexa-chair", "Nexa chair"],
];

/** Social: full-width bands, in the same order as the Figma frame. */
function SocialPage() {
  return (
    <div>
      {/* Title (grey, on the Media Club band's yellow, like the other book pages) and the ITU Media Club band, in one
          block so no seam shows between them */}
      <div className="bg-[#e4e3c0]">
      <div className="pad page-head pb-0 text-center md:pb-0">
        <p className="text-small tracking-[0.2em] text-[#8d877a]">post design</p>
        <h2 className="h-screen-title mt-2 text-[#4a4a42]">Social</h2>
      </div>

      {/* ITU Media Club: the text is centered in the open space beside the laptop (which runs off the right edge) */}
      <div className="grid items-center gap-10 py-14 text-[#2a2a22] md:grid-cols-[1fr_42%] md:gap-0 md:pb-16 md:pt-10">
        <p className="text-body mx-auto max-w-[30rem] px-[7%] md:px-[3rem]">
          As the Social Media Head at ITU <strong>Media Club</strong>, I architect the club&apos;s digital identity. I use
          Figma for structured layouts and Photoshop for high-fidelity asset manipulation, transforming campus events into
          cohesive, high-engagement visual campaigns.
        </p>
        <div className="ml-[14%] md:ml-0">
          <Shot name="imc-laptop-trimmed" alt="ITU Media Club design file open on a laptop" />
        </div>
      </div>
      </div>
      <Shot name="imc-mockup" alt="ITU Media Club posts shown on a phone" />
      <div className="bg-[linear-gradient(#e4e3c0,#b3a78a)] px-[10%] py-16">
        <Shot name="imc-team" alt="ITU Media Club team and event covers" />
      </div>

      {/* Gourmet Furnishers */}
      <Shot name="genai-arch-dining" alt="Dining table under an arch, made for Gourmet Furnishers" />
      <div className="bg-[linear-gradient(#7a3a24,#2c120b)] px-[8%] pb-20 pt-12 text-[#f1e9d8]">
        <p className="text-body mx-auto max-w-[50rem] text-center">
          For <strong>Gourmet Furnishers</strong>, I developed social media content that translated their furniture collections
          into cohesive, visually engaging posts. Using Figma and Photoshop, I structured layouts, refined product visuals,
          and maintained a consistent visual direction across their social media presence.
        </p>
        <div className="mx-auto mt-12 grid max-w-[48rem] grid-cols-3 gap-3 md:gap-6">
          {GOURMET.map(([name, alt]) => (
            // eslint-disable-next-line @next/next/no-img-element
            <SiteImage key={name} src={`/images/${name}.webp`} alt={`Gourmet Furnishers social post: ${alt}`} className="block aspect-[4/5] w-full object-cover" />
          ))}
        </div>
      </div>
    </div>
  );
}

/* ---------- Phone: contact ---------- */

/** One page of a screen. A screen with several pages shows page buttons under the title bar. */
type Page = { label: string; tone?: "cream" | "dark"; render: () => ReactNode };

/** `frameless` screens open edge to edge on black, with a back button and floating page buttons. */
export const SCREENS: Record<ScreenId, { frameless?: boolean; pages: Page[] }> = {
  work: {
    pages: [
      { label: "Rishtay", render: () => <WorkScreen /> },
      { label: "Bon Appetit", render: () => <BonAppetitScreen /> },
    ],
  },
  games: { pages: [{ label: "Games", render: () => <GamesScreen /> }] },
  art: {
    frameless: true,
    pages: [
      { label: "mixed media", tone: "dark", render: () => <MixedMediaPage /> },
      { label: "illustrations", tone: "dark", render: () => <IllustrationsPage /> },
    ],
  },
  genai: { frameless: true, pages: [{ label: "Generative AI", tone: "dark", render: () => <GenAiScreen /> }] },
  brand: {
    frameless: true,
    pages: [
      { label: "logofolio", tone: "dark", render: () => <LogofolioPage /> },
      { label: "packaging", tone: "dark", render: () => <PackagingPage /> },
      { label: "social", tone: "dark", render: () => <SocialPage /> },
    ],
  },
  about: { pages: [] }, // has its own layout: About.tsx
  contact: {
    pages: [
      {
        label: "Contact",
        render: () => (
          <div className="pad">
            <h2 className="h-screen-title mb-4">Contact</h2>
            <ContactCard />
          </div>
        ),
      },
    ],
  },
};
