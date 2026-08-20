"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { FlipbookPage } from "@/lib/flipbook";
import { MAX_FILE_BYTES, MAX_PAGES } from "@/lib/flipbook";

function SortableThumb({
  page,
  index,
  onDelete,
  busy,
}: {
  page: FlipbookPage;
  index: number;
  onDelete: (id: string) => void;
  busy: boolean;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: page.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 10 : undefined,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`group relative aspect-[3/4] overflow-hidden rounded-md border border-neutral-200 bg-neutral-50 ${
        isDragging ? "shadow-lg ring-2 ring-neutral-400" : ""
      }`}
    >
      <button
        type="button"
        className="absolute inset-0 cursor-grab active:cursor-grabbing"
        aria-label={`Drag page ${index + 1}`}
        disabled={busy}
        {...attributes}
        {...listeners}
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={page.url}
        alt={`Page ${index + 1}`}
        className="pointer-events-none h-full w-full object-contain"
        draggable={false}
      />
      <span className="pointer-events-none absolute left-1 top-1 rounded bg-black/50 px-1.5 py-0.5 text-[10px] text-white">
        {index + 1}
      </span>
      <button
        type="button"
        onClick={() => onDelete(page.id)}
        disabled={busy}
        className="absolute right-1 top-1 rounded bg-black/60 px-1.5 py-0.5 text-[10px] text-white opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100"
      >
        Remove
      </button>
    </div>
  );
}

export function EditFlipbook() {
  const [pages, setPages] = useState<FlipbookPage[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const load = useCallback(async () => {
    const res = await fetch("/api/flipbook", { cache: "no-store" });
    const data = await res.json();
    setPages(data.pages ?? []);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      load().finally(() => setLoading(false));
    }, 0);
    return () => clearTimeout(timer);
  }, [load]);

  const uploadFiles = async (files: FileList | File[]) => {
    const list = Array.from(files).filter((f) =>
      ["image/jpeg", "image/png"].includes(f.type),
    );
    if (!list.length) {
      setError("Only PNG and JPEG files are supported");
      return;
    }

    setError(null);
    setBusy(true);
    try {
      let currentCount = pages.length;
      for (const file of list) {
        if (currentCount >= MAX_PAGES) {
          setError(`Maximum ${MAX_PAGES} images reached`);
          break;
        }
        if (file.size > MAX_FILE_BYTES) {
          setError(`"${file.name}" exceeds 10 MB`);
          continue;
        }

        const form = new FormData();
        form.append("file", file);
        const res = await fetch("/api/flipbook/upload", {
          method: "POST",
          body: form,
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error ?? "Upload failed");
          break;
        }
        setPages((prev) => [...prev, data.page as FlipbookPage]);
        currentCount += 1;
      }
    } finally {
      setBusy(false);
    }
  };

  const onDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = pages.findIndex((p) => p.id === active.id);
    const newIndex = pages.findIndex((p) => p.id === over.id);
    const next = arrayMove(pages, oldIndex, newIndex);
    setPages(next);

    setBusy(true);
    try {
      const res = await fetch("/api/flipbook/order", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: next.map((p) => p.id) }),
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error ?? "Could not save order");
        await load();
      }
    } finally {
      setBusy(false);
    }
  };

  const onDelete = async (id: string) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/flipbook/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error ?? "Delete failed");
        return;
      }
      setPages((prev) => prev.filter((p) => p.id !== id));
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center text-sm text-neutral-500">
        Loading editor…
      </div>
    );
  }

  return (
    <div className="mx-auto min-h-[100dvh] max-w-5xl px-4 py-8">
      <header className="mb-6">
        <h1 className="text-lg font-medium text-neutral-900">Flipbook editor</h1>
        <p className="mt-1 text-sm text-neutral-500">
          {pages.length} / {MAX_PAGES} pages · PNG/JPEG up to 10 MB each · auto-deletes
          after 6 months
        </p>
        <p className="mt-2 text-sm text-neutral-600">
          Public view:{" "}
          <Link href="/" className="underline underline-offset-2">
            home page
          </Link>
        </p>
      </header>

      <label
        className={`mb-6 flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed px-6 py-10 transition-colors ${
          dragOver
            ? "border-neutral-800 bg-neutral-50"
            : "border-neutral-300 hover:border-neutral-500"
        } ${busy ? "pointer-events-none opacity-60" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          if (e.dataTransfer.files.length) void uploadFiles(e.dataTransfer.files);
        }}
      >
        <span className="text-sm text-neutral-700">
          Drop images here or click to upload
        </span>
        <input
          type="file"
          accept="image/png,image/jpeg"
          multiple
          className="sr-only"
          disabled={busy || pages.length >= MAX_PAGES}
          onChange={(e) => {
            if (e.target.files?.length) void uploadFiles(e.target.files);
            e.target.value = "";
          }}
        />
      </label>

      {error && (
        <p className="mb-4 text-sm text-red-600" role="alert">
          {error}
        </p>
      )}

      {pages.length === 0 ? (
        <p className="text-sm text-neutral-500">No pages yet. Upload to get started.</p>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={onDragEnd}
        >
          <SortableContext items={pages.map((p) => p.id)} strategy={rectSortingStrategy}>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {pages.map((page, index) => (
                <SortableThumb
                  key={page.id}
                  page={page}
                  index={index}
                  onDelete={onDelete}
                  busy={busy}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}
    </div>
  );
}
