"use client";
import { useEffect, useState } from "react";

export default function RestTimerBar() {
  const [open, setOpen] = useState(true);
  const [left, setLeft] = useState(0);
  useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => { setLeft(left - 1); if (left === 1 && "vibrate" in navigator) navigator.vibrate([200, 100, 200]); }, 1000);
    return () => clearTimeout(t);
  }, [left]);
  const mm = String(Math.floor(left / 60)).padStart(2, "0"), ss = String(left % 60).padStart(2, "0");
  return (
    <div className="border-t border-line bg-card">
      <button onClick={() => setOpen(!open)} className="flex w-full items-center justify-between px-4 py-1.5 text-xs text-zinc-400" aria-expanded={open}>
        <span>Rest timer</span><span className={`num ${left > 0 ? "text-lime" : ""}`}>{left > 0 ? `${mm}:${ss}` : open ? "Hide" : "Show"}</span>
      </button>
      {open && (
        <div className="flex gap-2 px-4 pb-2">
          {[60, 90].map((s) => <button key={s} onClick={() => setLeft(s)} className="btn num flex-1 py-1.5">{s}s</button>)}
          <button onClick={() => setLeft(0)} className="btn px-4 py-1.5" disabled={left === 0}>Stop</button>
        </div>
      )}
    </div>
  );
}
