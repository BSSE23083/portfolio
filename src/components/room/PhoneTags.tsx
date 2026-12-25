"use client";

import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { OBJECTS, TOUR, type ObjectId } from "@/config/objects";
import { useRoom } from "../store";

/**
 * Phones (calm room): a small name tag on top of every clickable thing, since phones cannot hover and nothing hops.
 *
 * <TagTracker /> (inside the 3D canvas) finds the top of each object on screen and places its tag just above it,
 * directly (no React re-render). On a phone the desk is small, so where two tags would cover each other, the later
 * one moves up just enough to clear it. <PhoneTags /> is the layer that holds the tags.
 */

const TAGGED: ObjectId[] = TOUR;
/** Space between an object's top and its tag, and between two tags that had to be moved apart (px). */
const ABOVE_OBJECT = 3;
const GAP = 2;
const EDGE = 4;

const tags = new Map<ObjectId, HTMLElement>();

/** The tags. Shown at the desk only. */
export function PhoneTags({ visible }: { visible: boolean }) {
  const setFocus = useRoom((s) => s.setFocus);
  return (
    <div aria-hidden={!visible} inert={!visible} className={`phone-tags ${visible ? "is-visible" : ""}`}>
      {TAGGED.map((id) => (
        <button
          key={id}
          ref={(el) => {
            if (el) tags.set(id, el);
            else tags.delete(id);
          }}
          type="button"
          className="room-tag"
          onClick={() => setFocus(id, "click")}
        >
          {OBJECTS[id].tag ?? OBJECTS[id].section}
        </button>
      ))}
    </div>
  );
}

type Spot = { id: ObjectId; left: number; top: number; w: number; h: number };

/** Inside the canvas: on every drawn frame, puts each tag on top of its object. */
export function TagTracker() {
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const shared = useRef({ box: new THREE.Box3(), point: new THREE.Vector3() });

  useFrame(() => {
    const { box, point } = shared.current;
    const spots: Spot[] = [];
    for (const id of TAGGED) {
      const group = scene.getObjectByName(`interactive-${id}`);
      const tag = tags.get(id);
      if (!group || !tag) continue;
      // The top middle of the object.
      box.setFromObject(group);
      box.getCenter(point);
      point.y = box.max.y;
      point.project(camera);
      const x = ((point.x + 1) / 2) * size.width;
      const y = ((1 - point.y) / 2) * size.height;
      const w = tag.offsetWidth;
      const h = tag.offsetHeight;
      const left = Math.min(Math.max(x - w / 2, EDGE), size.width - EDGE - w);
      spots.push({ id, left, top: y - h - ABOVE_OBJECT, w, h });
    }

    // Lowest tags first; a tag that would cover one already placed moves up until it is clear.
    spots.sort((a, b) => b.top - a.top);
    const done: Spot[] = [];
    for (const s of spots) {
      let moved = true;
      while (moved) {
        moved = false;
        for (const o of done) {
          const overlapX = s.left < o.left + o.w + GAP && o.left < s.left + s.w + GAP;
          const overlapY = s.top < o.top + o.h + GAP && o.top < s.top + s.h + GAP;
          if (overlapX && overlapY) {
            s.top = o.top - s.h - GAP;
            moved = true;
          }
        }
      }
      done.push(s);
      tags.get(s.id)!.style.transform = `translate(${s.left}px, ${s.top}px)`;
    }
  });
  return null;
}
