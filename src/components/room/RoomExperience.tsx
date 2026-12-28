"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import { CAMERA, flight } from "@/config/scene.config";
import { DEVICE_SCREENS, OBJECTS, deviceCorners, deviceFill, TOUR, type ObjectId } from "@/config/objects";
import imageSizes from "@/content/image-sizes.json";
import { useRoom } from "../store";
import { VirtualScreen } from "./VirtualScreen";
import { BakedLighting } from "./BakedLighting";
import { createWheelSteps } from "../wheelSteps";
import { About } from "../screens/About";
import { PhoneContact } from "../screens/Contact";
import { SCREENS } from "../screens/Screens";
import { Window } from "../screens/Window";
import { PaceFrames } from "./PaceFrames";
import { DETAIL, FX } from "./detail";
import { installDesktopShading } from "./desktopShading";
import { installSteadyShadows } from "./steadyShadows";
import { FpsMeter } from "./FpsMeter";
import { Scene } from "./Scene";

/** Phones never draw the room at less than this many device pixels per CSS pixel (below it, it looks blurry). */
const PHONE_SHARPEST_FLOOR = 1.75;

/** Objects listed in the on-screen "Explore" menu (also the keyboard / screen reader route into the room). */
const MENU: ObjectId[] = TOUR; // same order as the scroll tour

/**
 * The home page: only the 3D room.
 *  - Click an object (or a navbar button): the camera flies to it and its section appears as soon as it arrives (no
 *    opening animation). The monitor, laptop and phone show their section on their own screen, seen square on.
 *  - Scroll: steps the camera through the tour (monitor, VR headset, sketchbook, camera) without opening screens.
 */
/** Was the visitor's last input a key press (true) or a pointer (mouse, touch, pen)? */
const lastInput = { keyboard: false };
if (typeof window !== "undefined") {
  window.addEventListener("keydown", () => (lastInput.keyboard = true), true);
  window.addEventListener("pointerdown", () => (lastInput.keyboard = false), true);
}

export default function RoomExperience() {
  const [ready, setReady] = useState(false);
  const [lite, setLite] = useState(false);
  const [touched, setTouched] = useState(false);
  const [shown, setShown] = useState<ObjectId | null>(null); // keeps a screen's content while it slides away
  const [showSketch, setShowSketch] = useState(false);
  const [paused, setPaused] = useState(false);
  // Render resolution, in device pixels per CSS pixel. Phones have very dense screens (about 3), so anything much
  // lower looks blurry there: the still frame is drawn at up to 2.5 (Abdul, 2026-12-28) and never go below PHONE_SHARPEST_FLOOR. A phone that is still too
  // slow there switches to a steady 30 frames per second, which looks smoother than an uneven higher rate.
  const [dpr, setDpr] = useState(1.5);
  const [phone, setPhone] = useState(false);
  const [probed, setProbed] = useState(false); // the device has been checked: the 3D canvas can be created
  const [slow, setSlow] = useState(false); // a slow phone at its sharpest floor: a steady 30 frames per second
  const [settled, setSettled] = useState(false); // the first seconds (loading, first frames) say nothing about speed
  const [still, setStill] = useState(false); // true when the device cannot run the 3D room
  const [page, setPage] = useState(0); // which page of a multi-page screen (the books) is showing
  const [showFps, setShowFps] = useState(false); // ?fps=1: a small speed readout (for testing on a phone)
  const [visit, setVisit] = useState(0); // goes up with every visit, so a section always opens fresh (top of the page)
  const [aspect, setAspect] = useState(1.6); // width / height of the view (sets how much of it a device's screen fills)
  const screenOpenRef = useRef(false);
  const sheet = useRef<HTMLDivElement>(null);
  const showTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const focus = useRoom((s) => s.focus);
  const focusSource = useRoom((s) => s.focusSource);
  const screenOpen = useRoom((s) => s.screenOpen);
  const setScreenOpen = useRoom((s) => s.setScreenOpen);
  const setFocus = useRoom((s) => s.setFocus);
  const setHovered = useRoom((s) => s.setHovered);
  const toggleTheme = useRoom((s) => s.toggleTheme);
  const theme = useRoom((s) => s.theme);
  const setCalm = useRoom((s) => s.setCalm);
  const calm = useRoom((s) => s.calm);

  // A smaller shadow picture on phones and touch devices. ?quality=low or ?quality=high forces it.
  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    // No WebGL (or ?still=1 to preview): show a still picture of the room instead. Every screen still opens.
    const probe = document.createElement("canvas");
    if (query.has("still") || !(probe.getContext("webgl2") || probe.getContext("webgl"))) {
      setStill(true);
      setReady(true);
    }
    const isPhone = window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 768;
    setPhone(isPhone);
    // Desktop gets the detailed room (smoother round things, richer surfaces). ?detail=0 / ?detail=1 forces it.
    const detailParam = query.get("detail");
    DETAIL.on = detailParam ? detailParam === "1" : !isPhone;
    // Desktop effects (key and screen lights, bloom, color grade). ?fx=0 turns them off.
    // Surface noise is off: Abdul wanted plain surfaces, only the desk keeps its wood grain (2026-12-27). ?fxon=noise
    // brings it back for comparison.
    FX.on = DETAIL.on && query.get("fx") !== "0";
    const fxOff = (query.get("fxoff") ?? "").split(",");
    (["grade", "lights", "bloom"] as const).forEach((part) => (FX[part] = FX.on && !fxOff.includes(part)));
    FX.noise = FX.on && (query.get("fxon") ?? "").split(",").includes("noise");
    if (FX.on) installDesktopShading();
    setShowFps(query.get("fps") === "1");
    setProbed(true);
    // Phones: the room holds still and is drawn only when something changes. ?calm=0 / ?calm=1 forces it.
    const calmParam = query.get("calm");
    const calmRoom = calmParam ? calmParam === "1" : isPhone;
    setCalm(calmRoom);
    // Calm rooms draw moving frames at a lower resolution: their shadows must not depend on it.
    if (calmRoom && query.get("steady") !== "0") installSteadyShadows();
    // ?dpr=2.5 forces a starting resolution (for testing a phone's sharpness on a computer).
    setDpr(Number(query.get("dpr")) || Math.min(window.devicePixelRatio || 1, isPhone ? 2.5 : 1.5));
    const param = query.get("quality");
    if (param) setLite(param === "low");
    else setLite(window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 768);
  }, [setCalm]);

  useEffect(() => {
    const measure = () => setAspect(window.innerWidth / window.innerHeight);
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const timer = setTimeout(() => setSettled(true), 4000);
    return () => clearTimeout(timer);
  }, [ready]);

  // Once the room is showing, quietly download every portfolio image in the background (a few at a time, low priority),
  // so screens open with their pictures already there. Skipped when the visitor has turned on data saver.
  useEffect(() => {
    if (!ready) return;
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (connection?.saveData) return;
    const urls = [...Object.keys(imageSizes).map((name) => `/images/${name}.webp`), "/title-mixed-media.png"];
    let cancelled = false;
    let index = 0;
    const next = () => {
      if (cancelled || index >= urls.length) return;
      const img = new Image();
      img.decoding = "async";
      (img as HTMLImageElement & { fetchPriority?: string }).fetchPriority = "low";
      img.onload = img.onerror = () => next();
      img.src = urls[index++];
    };
    const start = setTimeout(() => [0, 1, 2].forEach(next), 1500); // after the room's first frames
    return () => {
      cancelled = true;
      clearTimeout(start);
    };
  }, [ready]);

  /** Puts a section's content into the (closed) screen. */
  const show = useCallback((id: ObjectId) => {
    clearTimeout(showTimer.current);
    setShown(id);
    setPage(0);
    setVisit((v) => v + 1);
  }, []);

  // After a click: the camera flies in and the object's section appears the moment it arrives (no opening animation).
  useEffect(() => {
    setScreenOpen(false);
    if (!focus) return;
    setTouched(true);
    const delay = flight(useRoom.getState().calm).duration + 0.05;
    const opensAt = performance.now() + delay * 1000;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const prepare = () => {
      // If another screen is still closing, let it disappear first: its content must not change while it can be seen.
      if (sheet.current && getComputedStyle(sheet.current).visibility === "visible") {
        showTimer.current = setTimeout(prepare, 30);
        return;
      }
      show(focus);
      if (focusSource !== "click" || !OBJECTS[focus].screen) return;
      timer = setTimeout(() => setScreenOpen(true), Math.max(50, opensAt - performance.now()));
    };
    prepare();
    return () => {
      clearTimeout(showTimer.current);
      clearTimeout(timer);
    };
  }, [focus, focusSource, setScreenOpen, show]);

  useEffect(() => {
    screenOpenRef.current = screenOpen;
    // Keyboard and screen reader users: when a section opens, focus moves into it (the button that opened it hides).
    // Only after keyboard use, so mouse and touch visitors never see a focus ring they did not ask for.
    if (screenOpen && lastInput.keyboard) {
      const timer = setTimeout(() => {
        const active = document.activeElement;
        if (active && active !== document.body && !active.closest("[inert]")) return; // focus is somewhere useful
        const target = document.querySelector<HTMLElement>(
          ".sheet.is-open button, [role=dialog]:not([inert]):not([aria-hidden=true]) button:not([disabled])",
        );
        target?.focus({ preventScroll: true });
      }, 700);
      return () => clearTimeout(timer);
    }
  }, [screenOpen]);

  // A section shown on a device's own screen (monitor, laptop, phone), seen square on, on every screen size.
  const device = shown ? OBJECTS[shown].device : undefined;
  const onDevice = device !== undefined;

  // Once a screen fully covers the room, stop drawing the 3D scene behind it (keeps scrolling smooth).
  const covers = screenOpen && shown !== "character" && !onDevice;
  useEffect(() => {
    if (!covers) {
      setPaused(false);
      return;
    }
    // Wait until the camera has arrived (so returning to the desk starts from the object), then stop drawing.
    const timer = setTimeout(() => setPaused(true), (flight(useRoom.getState().calm).duration + 0.2) * 1000);
    return () => clearTimeout(timer);
  }, [covers]);

  // Scroll / swipe = guided tour through the desk.
  const step = useCallback(
    (direction: 1 | -1) => {
      const { focus: current, focusSource: source } = useRoom.getState();
      // On the way to a clicked object: its screen is about to open, so scrolling must not lead somewhere else.
      if (current && source === "click") return;
      const index = current ? TOUR.indexOf(current) + 1 : 0; // 0 = overview
      let next = index + direction;
      if (next > TOUR.length) next = 0; // past the last stop: back to the desk
      if (next < 0) return; // already at the desk
      setFocus(next === 0 ? null : TOUR[next - 1], "scroll");
    },
    [setFocus],
  );

  useEffect(() => {
    const wheel = createWheelSteps();
    let touchY: number | null = null;
    let touchX = 0;
    // Scrolling or swiping inside a window, or on the open phone menu, must not move the tour behind it.
    const insideWindow = (target: EventTarget | null) =>
      target instanceof Element && target.closest("[data-scroll], #phone-menu, .phone-menu-backdrop.is-open");

    const onWheel = (e: WheelEvent) => {
      const direction = wheel.step(e, screenOpenRef.current || Boolean(insideWindow(e.target)));
      if (direction) step(direction);
    };
    const onTouchStart = (e: TouchEvent) => {
      touchY = screenOpenRef.current || insideWindow(e.target) || e.touches.length > 1 ? null : e.touches[0].clientY;
      touchX = e.touches[0].clientX;
    };
    /** Mostly up / down: a sideways drag (turning the view) or a diagonal one is not a tour swipe. */
    const upright = (dy: number, x: number) => Math.abs(dy) > Math.abs(x - touchX) * 1.2;
    // The tour moves as soon as the swipe is long enough, not when the finger lifts (that read as lag).
    const onTouchMove = (e: TouchEvent) => {
      if (touchY === null) return;
      const dy = touchY - e.touches[0].clientY;
      if (e.touches.length > 1) touchY = null; // a pinch is not a swipe
      else if (Math.abs(dy) > 45 && upright(dy, e.touches[0].clientX)) {
        step(dy > 0 ? 1 : -1);
        touchY = null; // one step per swipe
      }
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (touchY === null) return;
      const dy = touchY - e.changedTouches[0].clientY;
      if (Math.abs(dy) > 60 && upright(dy, e.changedTouches[0].clientX)) step(dy > 0 ? 1 : -1);
      touchY = null;
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFocus(null);
      if (process.env.NODE_ENV === "development" && e.key.toLowerCase() === "s" && !e.ctrlKey && !e.metaKey) {
        setShowSketch((v) => !v);
      }
      // Development only: "P" saves the current view as public/room-still.jpg (the fallback picture).
      if (process.env.NODE_ENV === "development" && e.key.toLowerCase() === "p" && !e.ctrlKey && !e.metaKey) {
        window.dispatchEvent(new Event("capture-still")); // handled by <DevStillCapture /> in Scene.tsx
      }
    };
    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("keydown", onKey);
    };
  }, [step, setFocus]);

  const close = () => setFocus(null);
  /** Opens the section the scroll tour has stopped at. */
  const openStop = () => {
    if (!focus) return;
    if (shown !== focus) show(focus);
    clearTimeout(showTimer.current);
    setScreenOpen(true);
  };
  const shownInfo = shown ? OBJECTS[shown] : null;
  const shownScreen = shownInfo?.screen ? SCREENS[shownInfo.screen] : null;
  const shownPage = shownScreen ? shownScreen.pages[Math.min(page, shownScreen.pages.length - 1)] : null;
  const isAbout = shown === "character";
  const touring = focus !== null && focusSource === "scroll";
  const frameless = Boolean(shownScreen?.frameless);
  // While loading, the cursor is the hourglass everywhere (also over the navbar)
  useEffect(() => {
    document.documentElement.classList.toggle("is-loading", !ready);
  }, [ready]);
  // Between the click and the screen opening: outlines grow out of the object and the cursor is the hourglass.
  const flying = focus !== null && focusSource === "click" && Boolean(OBJECTS[focus].screen);

  return (
    // overflow-clip (not hidden): this layer can never be scrolled, not even when a button inside it gets focus.
    <div className={`fixed inset-0 overflow-clip ${flying && !screenOpen ? "is-flying" : ""}`}>
      {!probed ? null : still ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src="/room-still.jpg" alt="Abdul at his desk under a warm lamp" className="absolute inset-0 h-full w-full object-cover object-[62%_center]" />
      ) : (
      <Canvas
        shadows
        dpr={dpr}
        frameloop={paused ? "never" : "demand"} // PaceFrames asks for each frame
        camera={{ fov: CAMERA.fov, near: 0.1, far: 30, position: CAMERA.overview.position }}
        // Phones: no edge smoothing. On iPhones it is one of the most expensive settings, at their sharpness jagged
        // edges hardly show, and without it the lower resolution while moving is cheap to switch to and from.
        gl={{ antialias: !phone, stencil: true, alpha: false, powerPreference: "high-performance" }}
        style={{ touchAction: "none" }}
        onCreated={() => setReady(true)}
        onPointerMissed={() => setHovered(null)}
        aria-label="3D model of Abdul's desk. Use the navigation or the Explore menu to visit each object."
        role="img"
      >
        <Suspense fallback={null}>
          {/* If the frame rate stays low, lower the resolution a step at a time. Phones stop at a sharp floor. */}
          {/* (Not in calm mode: a room that holds still on purpose would read as a slow one.) */}
          {settled && !calm && (
            <PerformanceMonitor
              bounds={() => [45, 200]}
              flipflops={3}
              onDecline={() => {
                if (!phone) setDpr((now) => (now > 1.25 ? 1.25 : Math.min(now, 1)));
                else if (dpr > PHONE_SHARPEST_FLOOR) setDpr(PHONE_SHARPEST_FLOOR);
                else setSlow(true);
              }}
            />
          )}
          {!paused && <PaceFrames shortest={slow ? 33 : phone ? 15 : 10.5} shadowEvery={phone ? 3 : 2} />}
          {calm && <BakedLighting />}
          <Scene lite={lite} />
          {showFps && <FpsMeter />}
        </Suspense>
      </Canvas>
      )}

      {showSketch && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src="/dev/room-sketch.jpg" alt="" className="pointer-events-none absolute inset-0 h-full w-full object-contain opacity-40 mix-blend-difference" />
      )}

      {/* Home text with a dark gradient behind it (overview only) */}
      <div className={`pointer-events-none absolute inset-0 transition-opacity duration-700 ${focus ? "opacity-0" : "opacity-100"}`}>
        {/* Phones: dark fade at the bottom behind the text. Wide screens: dark fade from the left. */}
        <div className="absolute inset-0 bg-[linear-gradient(0deg,rgba(6,7,12,0.94)_0%,rgba(6,7,12,0.72)_20%,rgba(6,7,12,0)_40%)] md:bg-[linear-gradient(105deg,rgba(6,7,12,0.92)_0%,rgba(6,7,12,0.72)_26%,rgba(6,7,12,0)_58%)]" />
        {/* Phones: a soft fade at the top keeps the "Portfolio" title readable over the lamp cord and curtain rod */}
        <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[rgba(6,7,12,0.85)] to-transparent md:hidden" />
        {/* Phones: at the bottom, clear of the home bar. Wide screens: left, just below the middle. */}
        <div className="absolute left-6 right-20 bottom-[calc(2.25rem+env(safe-area-inset-bottom))] md:right-auto md:bottom-auto md:left-16 md:top-[54%] md:-translate-y-1/2">
          <h1 className="font-heading text-[clamp(3.25rem,6.6vw,6rem)] leading-none text-[var(--cream)]">Hello</h1>
          <p className="mt-1 text-[clamp(1.2rem,2.1vw,1.9rem)] leading-tight text-[var(--cream)] md:mt-2">I&apos;m Abdul Samad</p>
          {/* Phones only: the hint sits with the greeting instead of floating on the room */}
          <p className={`text-small mt-5 flex items-center gap-2 text-[var(--cream)] transition-opacity duration-700 md:hidden ${touched || !ready ? "opacity-0" : "opacity-60"}`}>
            <span aria-hidden className="inline-block h-1.5 w-1.5 rounded-full bg-[var(--red)]" />
            Tap the desk · swipe for a tour
          </p>
        </div>
      </div>

      {/* Loading: a small retro window with a row of blocks running through it */}
      <div
        aria-hidden={ready}
        className={`pointer-events-none absolute inset-0 z-50 grid place-items-center bg-[var(--night)] transition-opacity duration-700 ${ready ? "opacity-0" : "opacity-100"}`}
      >
        {/* The blocks stop once loaded: an endless animation on a hidden full-screen layer still costs phones work */}
        <div className={`loader ${ready ? "" : "is-running"}`} role="status" inert>
          <Window file="loading.exe">
            <p className="loader-text">setting up the desk</p>
            <div aria-hidden className="loader-bar">
              {Array.from({ length: 10 }, (_, i) => (
                <i key={i} style={{ "--i": i } as React.CSSProperties} />
              ))}
            </div>
          </Window>
        </div>
      </div>

      {/* First-load hint */}
      <div className={`pointer-events-none absolute inset-x-0 bottom-8 hidden justify-center transition-opacity duration-700 md:flex ${focus || touched || !ready ? "opacity-0" : "opacity-100"}`}>
        <p className="room-chip">{phone ? "Tap around my desk to explore · swipe for a tour" : "Click around my desk to explore · scroll for a tour"}</p>
      </div>

      {/* While touring by scroll: name of the stop and a button to open its screen */}
      {touring && focus && !screenOpen && (
        <div className="absolute inset-x-0 bottom-[calc(1.75rem+env(safe-area-inset-bottom))] z-10 flex justify-center gap-2 md:bottom-8">
          <button onClick={close} className="room-chip">
            ← desk
          </button>
          <button onClick={openStop} className="room-chip">
            <span className="font-heading text-xs">{OBJECTS[focus].section}</span> · open
          </button>
        </div>
      )}

      {/* While a screen is open, clicking anywhere outside it closes it and flies back to the desk.
          (This layer sits under the windows; Escape does the same from the keyboard.) */}
      {screenOpen && <div aria-hidden className="absolute inset-0 z-[15]" onClick={close} />}

      {/* About: his windows beside him, one per scroll */}
      <About open={screenOpen && isAbout} onClose={close} />

      {/* Monitor, laptop, phone: the section sits exactly on the device's screen (the camera looks at it square on) */}
      <div
        className={`device-layer ${screenOpen && onDevice ? "is-open" : ""}`}
        role="dialog"
        aria-label={shownInfo?.section}
        aria-hidden={!(screenOpen && onDevice)}
        inert={!(screenOpen && onDevice)}
      >
        {onDevice && device && (
          <div
            className={`device-screen is-${device}`}
            style={
              {
                "--ratio": DEVICE_SCREENS[device].width / DEVICE_SCREENS[device].height,
                "--fill": deviceFill(device, aspect),
                borderRadius: deviceCorners(device),
              } as React.CSSProperties
            }
          >
            {device === "phone" ? (
              <PhoneContact key={visit} onClose={close} />
            ) : (
              <VirtualScreen ratio={DEVICE_SCREENS[device].width / DEVICE_SCREENS[device].height}>
                <Window
                  key={visit}
                  file={shownInfo?.file ?? ""}
                  onClose={close}
                  flush
                  tone={shownPage?.tone}
                  // Several projects (monitor): browser-style tabs in the title bar
                  tabs={shownScreen && shownScreen.pages.length > 1 ? shownScreen.pages.map((p) => p.label) : undefined}
                  barTabs
                  activeTab={page}
                  onTab={setPage}
                >
                  {shownPage?.render()}
                </Window>
              </VirtualScreen>
            )}
          </div>
        )}
        {/* (The phone's screen has its own "desk" link) */}
        {onDevice && device !== "phone" && (
          <button onClick={close} className="float-button float-back device-back">
            ← desk
          </button>
        )}
      </div>

      {/* Every other screen: appears full size when the camera arrives */}
      <div
        ref={sheet}
        className={`sheet ${frameless ? "is-full" : ""} ${screenOpen && !onDevice && !isAbout ? "is-open" : ""}`}
        role="dialog"
        aria-label={shownInfo?.section}
        aria-hidden={!(screenOpen && !onDevice && !isAbout)}
        // The empty margin beside a cream window belongs to this layer: a click there counts as "outside".
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
      >
        {frameless && shownScreen ? (
          <>
            {/* No window frame: the work on a black screen, a back button, and page buttons floating at the bottom */}
            <div key={`${visit}-${page}`} data-scroll className="fullscreen">
              {shownPage?.render()}
            </div>
            <button onClick={close} className="float-button float-back">
              ← back
            </button>
            {shownScreen.pages.length > 1 && (
              <div className="float-pages" role="tablist" aria-label="Pages">
                {shownScreen.pages.map((p, i) => (
                  <button key={p.label} role="tab" aria-selected={i === page} onClick={() => setPage(i)} className={`float-button ${i === page ? "is-active" : ""}`}>
                    {p.label}
                  </button>
                ))}
              </div>
            )}
          </>
        ) : (
          <Window key={visit} file={shownInfo?.file ?? ""} onClose={close} flush tone={shownPage?.tone}>
            {shownPage && !onDevice && shownPage.render()}
          </Window>
        )}
      </div>

      {/* Phones: a back button big enough to tap on About and the cream windows (the others have their own) */}
      {screenOpen && (isAbout || (!onDevice && !frameless)) && (
        // About: a round arrow, so his speech bubble keeps its place at the top
        <button onClick={close} aria-label="Back to the desk" className={`float-button float-back phone-back md:hidden ${isAbout ? "is-round" : ""}`}>
          {isAbout ? "←" : "← desk"}
        </button>
      )}

      {/* Explore menu: every object, reachable by keyboard and large enough to tap */}
      <nav
        aria-label="Explore the desk"
        inert={screenOpen}
        className={`absolute right-5 top-1/2 z-10 hidden -translate-y-1/2 flex-col gap-2 transition-opacity md:flex ${screenOpen ? "pointer-events-none opacity-0" : ""}`}
      >
        {MENU.map((id) => (
          <button
            key={id}
            onClick={() => (touring && focus === id ? openStop() : setFocus(id))}
            onFocus={() => setHovered(id)}
            onBlur={() => setHovered(null)}
            onMouseEnter={() => setHovered(id)}
            onMouseLeave={() => setHovered(null)}
            aria-pressed={focus === id}
            aria-label={`${OBJECTS[id].label}: ${OBJECTS[id].section}`}
            className={`room-menu-item ${focus === id ? "is-active" : ""}`}
          >
            <span className="room-menu-dot" />
            <span className="room-menu-text">{OBJECTS[id].section}</span>
          </button>
        ))}
      </nav>

      {/* Day / night: one icon button, bottom right of the home screen (same as pulling the lamp cord) */}
      <button
        onClick={toggleTheme}
        inert={focus !== null || !ready}
        aria-label={theme === "dark" ? "Switch to day" : "Switch to night"}
        title={theme === "dark" ? "Day mode" : "Night mode"}
        className={`icon-button absolute bottom-[calc(2.25rem+env(safe-area-inset-bottom))] right-6 z-10 transition-opacity duration-500 md:bottom-8 md:right-6 ${
          focus || !ready ? "pointer-events-none opacity-0" : "opacity-100"
        }`}
      >
        {theme === "dark" ? (
          // Sun: tap for day
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <circle cx="12" cy="12" r="4.2" fill="currentColor" stroke="none" />
            <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" />
          </svg>
        ) : (
          // Moon: tap for night
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden fill="currentColor">
            <path d="M20.2 14.6A8.5 8.5 0 0 1 9.4 3.8a8.5 8.5 0 1 0 10.8 10.8Z" />
          </svg>
        )}
      </button>
    </div>
  );
}
