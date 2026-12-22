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
    return startSignalField(canvas, {
      photo,
      name,
      // CSS uses this to swap the canvas for a plain photo.
      onUnavailable: () => {
        document.documentElement.dataset.field = "off";
      },
    });
  }, [photo, name]);

  return <canvas ref={canvasRef} className="field" aria-hidden="true" />;
}
