"use client";

import { useEffect, useState } from "react";
import { useNearViewportAfterLoad } from "@/lib/useNearViewportAfterLoad";
import { usePlayWhenVisible } from "@/lib/usePlayWhenVisible";
import { ACTION_VIDEOS } from "./content";

/**
 * One muted loop. It mounts only near the viewport (these files are 3 to
 * 12MB) and plays only while on screen. Reduced-motion visitors get its first
 * frame, still.
 */
function LoopClip({ src, label }: { src: string; label: string }) {
  const [boxRef, near] = useNearViewportAfterLoad();
  const playRef = usePlayWhenVisible("0px");
  const [still, setStill] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setStill(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  return (
    <div ref={boxRef} className="relative aspect-square w-full overflow-hidden rounded-card bg-black">
      {near && (
        <video
          key={still ? "still" : "loop"}
          ref={(v) => {
            // iOS wants the attribute, not only React's property, to play inline untapped.
            v?.setAttribute("muted", "");
            playRef(still ? null : v);
          }}
          src={`${src}#t=0.1`}
          aria-label={label}
          muted
          loop
          playsInline
          preload="metadata"
          className="absolute inset-0 h-full w-full object-cover"
        />
      )}
    </div>
  );
}

/** The other product videos, in a row: scrolls sideways on phones, four across from lg. */
export default function ActionVideos() {
  return (
    <ul
      aria-label="More product videos"
      tabIndex={0}
      className="no-scrollbar -mx-[clamp(20px,6vw,90px)] flex snap-x gap-4 overflow-x-auto px-content scroll-px-[clamp(20px,6vw,90px)] lg:mx-0 lg:grid lg:grid-cols-4 lg:px-0"
    >
      {ACTION_VIDEOS.map((video) => (
        <li key={video.src} className="w-[70vw] max-w-[320px] shrink-0 snap-start lg:w-auto lg:max-w-none">
          <LoopClip src={video.src} label={video.alt} />
        </li>
      ))}
    </ul>
  );
}
