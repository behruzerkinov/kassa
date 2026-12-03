"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/use-t";

export function LockScreen() {
  const { settings } = useStore();
  const t = useT();
  const [locked, setLocked] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!settings.lockMinutes) {
      setLocked(false);
      return;
    }

    let last = Date.now();
    const wake = () => {
      last = Date.now();
    };
    const events = ["pointerdown", "keydown", "wheel"] as const;
    events.forEach((event) => window.addEventListener(event, wake, { passive: true }));

    const timer = setInterval(() => {
      if (Date.now() - last >= settings.lockMinutes * 60_000) setLocked(true);
    }, 4_000);

    return () => {
      clearInterval(timer);
      events.forEach((event) => window.removeEventListener(event, wake));
    };
  }, [settings.lockMinutes]);

  useEffect(() => {
    if (!locked) return;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, [locked]);

  if (!locked) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-canvas/95 backdrop-blur">
      <p className="text-[12px] text-ink-3">{settings.storeName}</p>
      <p className="tnum text-[30px] font-medium tracking-[-0.02em]">
        {new Date(now).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
      </p>
      <p className="text-[12px] text-ink-2">{t("lock.hint")}</p>
      <Button variant="primary" size="lg" className="mt-1" onClick={() => setLocked(false)}>
        {t("lock.unlock")}
      </Button>
    </div>
  );
}
