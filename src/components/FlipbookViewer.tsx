"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PageFlip } from "page-flip";
import type { FlipbookPage } from "@/lib/flipbook";
import { EMPTY_MESSAGE } from "@/lib/flipbook";
import { ProgressBar } from "./ProgressBar";

type FlipbookResponse = {
  pages: FlipbookPage[];
  expired: boolean;
  empty: boolean;
  message: string | null;
};

const IDLE_MS = 3000;

function spreadCount(pageCount: number): number {
  return Math.max(1, Math.ceil(pageCount / 2));
}

function spreadIndexFromPageIndex(pageIndex: number): number {
  return Math.floor(pageIndex / 2) + 1;
}

export function FlipbookViewer() {
  const containerRef = useRef<HTMLDivElement>(null);
  const bookRef = useRef<PageFlip | null>(null);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<FlipbookResponse | null>(null);
  const [currentSpread, setCurrentSpread] = useState(1);
  const [totalSpreads, setTotalSpreads] = useState(1);
  const [barVisible, setBarVisible] = useState(true);
  const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const bumpActivity = useCallback(() => {
    setBarVisible(true);
    if (idleTimer.current) clearTimeout(idleTimer.current);
    idleTimer.current = setTimeout(() => setBarVisible(false), IDLE_MS);
  }, []);

  useEffect(() => {
    const raf = requestAnimationFrame(bumpActivity);
    const onMove = () => bumpActivity();
    const onTouch = () => bumpActivity();
    window.addEventListener("mousemove", onMove, { passive: true });
    window.addEventListener("touchstart", onTouch, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("touchstart", onTouch);
      if (idleTimer.current) clearTimeout(idleTimer.current);
    };
  }, [bumpActivity]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/flipbook", { cache: "no-store" });
        const data = (await res.json()) as FlipbookResponse;
        if (!cancelled) setStatus(data);
      } catch {
        if (!cancelled) {
          setStatus({
            pages: [],
            expired: false,
            empty: true,
            message: EMPTY_MESSAGE,
          });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!status?.pages.length || !containerRef.current) return;

    const pages = status.pages;
    const total = spreadCount(pages.length);
    setTotalSpreads(total);
    setCurrentSpread(1);

    const mount = () => {
      bookRef.current?.destroy();
      const el = containerRef.current;
      if (!el) return;

      const w = window.innerWidth;
      const h = window.innerHeight;
      const usePortrait = w < 768;
      const pageWidth = usePortrait ? w : w / 2;
      const pageHeight = h;

      const book = new PageFlip(el, {
        width: Math.max(200, pageWidth),
        height: Math.max(300, pageHeight),
        size: "stretch",
        minWidth: 200,
        maxWidth: 4000,
        minHeight: 300,
        maxHeight: 4000,
        drawShadow: true,
        flippingTime: 700,
        usePortrait,
        mobileScrollSupport: true,
        showCover: false,
      });

      const pageNodes = el.querySelectorAll<HTMLElement>(".page");
      book.loadFromHTML(pageNodes);
      book.on("flip", (e: { data: number }) => {
        setCurrentSpread(spreadIndexFromPageIndex(e.data));
        bumpActivity();
      });

      bookRef.current = book;
    };

    const raf = requestAnimationFrame(mount);

    const onResize = () => {
      bookRef.current?.destroy();
      requestAnimationFrame(mount);
    };
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      bookRef.current?.destroy();
      bookRef.current = null;
    };
  }, [status, bumpActivity]);

  if (loading) {
    return (
      <div className="flex h-[100dvh] w-full items-center justify-center bg-white text-sm text-neutral-500">
        Loading…
      </div>
    );
  }

  if (!status?.pages.length) {
    return (
      <div className="flex h-[100dvh] w-full items-center justify-center bg-white px-6 text-center text-sm text-neutral-600">
        {status?.message ?? EMPTY_MESSAGE}
      </div>
    );
  }

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-white">
      <div ref={containerRef} className="h-full w-full">
        {status.pages.map((page) => (
          <div key={page.id} className="page" data-density="soft">
            <div className="flex h-full w-full items-center justify-center bg-white p-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={page.url}
                alt=""
                className="max-h-full max-w-full object-contain"
                draggable={false}
              />
            </div>
          </div>
        ))}
        {status.pages.length % 2 === 1 && (
          <div className="page" data-density="soft">
            <div className="h-full w-full bg-white" />
          </div>
        )}
      </div>
      <ProgressBar
        current={currentSpread}
        total={totalSpreads}
        visible={barVisible}
      />
    </div>
  );
}
