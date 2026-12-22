"use client";

import { useEffect, useRef } from "react";
import { startSignalField } from "@/lib/signal-field";

/** Decorative particle canvas fixed behind the page. */
export default function SignalField({
  photo,
  name,
}: {
  photo: string;
  name: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const page = document.documentElement.dataset;
    const start = () => {
      delete page.field;
      return startSignalField(canvas, {
        photo,
        name,
        // CSS uses this to swap the canvas for a plain photo.
        onUnavailable: () => {
          page.field = "off";
        },
      });
    };

    let stop = start();
    // Browsers can drop the graphics context, e.g. after sleep, and give it back later.
    const restart = () => {
      stop();
      stop = start();
    };
    canvas.addEventListener("webglcontextrestored", restart);
    return () => {
      canvas.removeEventListener("webglcontextrestored", restart);
      stop();
    };
  }, [photo, name]);

  return <canvas ref={canvasRef} className="field" aria-hidden="true" />;
}
