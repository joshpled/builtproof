"use client";

import { useEffect, useRef, useState } from "react";
import { Eraser } from "lucide-react";
import { useDict } from "@/lib/i18n/client";

/**
 * Touch + mouse signature canvas. Calls onChange with a PNG data URL while
 * drawing, or null when cleared/empty. Works on iPhone/iPad (pointer events,
 * touch-action: none to stop the page scrolling under the finger).
 */
export function SignaturePad({
  onChange,
  height = 200,
}: {
  onChange: (dataUrl: string | null) => void;
  height?: number;
}) {
  const d = useDict();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const dirty = useRef(false);
  const last = useRef<{ x: number; y: number } | null>(null);
  const [empty, setEmpty] = useState(true);

  // Size the backing store to the displayed size for crisp lines.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ratio = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * ratio;
    canvas.height = rect.height * ratio;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.scale(ratio, ratio);
      ctx.lineWidth = 2.2;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#1c1917";
    }
  }, []);

  function pos(e: React.PointerEvent<HTMLCanvasElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  function start(e: React.PointerEvent<HTMLCanvasElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawing.current = true;
    last.current = pos(e);
  }

  function move(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawing.current) return;
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx || !last.current) return;
    const p = pos(e);
    ctx.beginPath();
    ctx.moveTo(last.current.x, last.current.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    last.current = p;
    dirty.current = true;
    if (empty) setEmpty(false);
  }

  function end() {
    if (!drawing.current) return;
    drawing.current = false;
    last.current = null;
    if (dirty.current && canvasRef.current) {
      onChange(canvasRef.current.toDataURL("image/png"));
    }
  }

  function clear() {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (canvas && ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
    dirty.current = false;
    setEmpty(true);
    onChange(null);
  }

  return (
    <div>
      {/* Fixed light "paper": the captured strokes are dark ink (#1c1917) and get
          embedded in the light PDF, so the pad can't follow the dark theme. */}
      <div className="relative rounded-(--radius) border border-border bg-white">
        <canvas
          ref={canvasRef}
          style={{ height, touchAction: "none", width: "100%", display: "block" }}
          onPointerDown={start}
          onPointerMove={move}
          onPointerUp={end}
          onPointerLeave={end}
        />
        {empty && (
          <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm text-zinc-500">
            {d.sign.signHere}
          </span>
        )}
        <div className="pointer-events-none absolute bottom-2 left-3 right-3 border-b border-dashed border-border" />
      </div>
      <button
        type="button"
        onClick={clear}
        className="mt-2 inline-flex items-center gap-1 text-xs text-muted hover:text-ink"
      >
        <Eraser size={14} /> {d.sign.clear}
      </button>
    </div>
  );
}
