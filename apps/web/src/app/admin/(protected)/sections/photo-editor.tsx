"use client";

import Image from "next/image";
import { type KeyboardEvent, type MouseEvent, useState, useTransition } from "react";
import type { EditablePhoto, PhotoSection } from "@/photos";
import type { FormState } from "../actions";
import { deletePhoto, editPhoto, reorderPhotos, uploadPhoto } from "./actions";
import { shrinkPhoto } from "./shrink-photo";

type Props = { section: PhotoSection; photos: readonly EditablePhoto[] };
type Run = (work: () => Promise<FormState>) => void;

/** Adds, orders and crops a section's photos. Every change saves straight away. */
export function PhotoEditor({ section, photos }: Props) {
  const [busy, startWork] = useTransition();
  const [progress, setProgress] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run: Run = (work) => {
    setError(null);
    startWork(async () => {
      try {
        setError((await work()).error);
      } catch {
        setError("That didn't save. Please try again.");
      }
      setProgress(null);
    });
  };

  function upload(files: File[]) {
    run(async () => {
      for (const [index, file] of files.entries()) {
        setProgress(`Uploading ${index + 1} of ${files.length}`);
        const photo = await shrinkPhoto(file);
        if (!photo) {
          return { error: `${file.name} couldn't be opened. Save it as a JPEG and try again.` };
        }
        const form = new FormData();
        form.set("section", section);
        form.set("photo", photo);
        const result = await uploadPhoto(form);
        if (result.error) return result;
      }
      return { error: null };
    });
  }

  function move(from: number, to: number) {
    const ids = photos.map(({ id }) => id);
    ids.splice(to, 0, ...ids.splice(from, 1));
    run(() => reorderPhotos(ids));
  }

  return (
    <div className="grid content-start gap-5 text-sm">
      <div>
        <p className="font-medium">Photos</p>
        <p>
          {photos.length === 0
            ? "The painting shows until you add one."
            : "Changes save straight away. Click a photo on the part that should stay in view."}
        </p>
      </div>
      {photos.length > 0 && (
        <ol className="grid gap-6">
          {photos.map((photo, index) => (
            <li key={photo.id}>
              <PhotoRow
                photo={photo}
                section={section}
                label={`photo ${index + 1}`}
                busy={busy}
                run={run}
                onEarlier={index > 0 ? () => move(index, index - 1) : undefined}
                onLater={index < photos.length - 1 ? () => move(index, index + 1) : undefined}
              />
            </li>
          ))}
        </ol>
      )}
      <div className="flex flex-wrap items-center gap-4">
        <label
          className={`button cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-offset-2 ${busy ? "opacity-50" : ""}`}
        >
          Add photos
          <input
            type="file"
            accept="image/*"
            multiple
            disabled={busy}
            className="sr-only"
            onChange={({ currentTarget }) => {
              const files = [...(currentTarget.files ?? [])];
              // Lets the same file be picked again after a mistake.
              currentTarget.value = "";
              if (files.length > 0) upload(files);
            }}
          />
        </label>
        <span role="status">{progress}</span>
      </div>
      {error && (
        <p role="alert" className="font-medium text-burgundy">
          {error}
        </p>
      )}
    </div>
  );
}

type RowProps = {
  photo: EditablePhoto;
  section: PhotoSection;
  label: string;
  busy: boolean;
  run: Run;
  onEarlier?: () => void;
  onLater?: () => void;
};

function PhotoRow({ photo, section, label, busy, run, onEarlier, onLater }: RowProps) {
  const [focus, setFocus] = useState({ x: photo.focusX, y: photo.focusY });
  const objectPosition = `${focus.x}% ${focus.y}%`;

  function keepInView(x: number, y: number) {
    const next = { x: toPercent(x), y: toPercent(y) };
    setFocus(next);
    run(() => editPhoto(photo.id, { focusX: next.x, focusY: next.y }));
  }

  function pick(event: MouseEvent<HTMLButtonElement>) {
    // Pressing Enter also counts as a click, but doesn't say where.
    if (event.detail === 0) return;
    const box = event.currentTarget.getBoundingClientRect();
    keepInView(
      ((event.clientX - box.left) / box.width) * 100,
      ((event.clientY - box.top) / box.height) * 100,
    );
  }

  function nudge(event: KeyboardEvent) {
    const step = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, -5], ArrowDown: [0, 5] }[
      event.key
    ];
    if (!step) return;
    event.preventDefault();
    keepInView(focus.x + step[0]!, focus.y + step[1]!);
  }

  return (
    <div className="grid justify-items-start gap-3">
      <div className="flex flex-wrap items-end gap-4">
        <button
          type="button"
          aria-label={`Choose the part of ${label} to keep in view. Use the arrow keys to move it.`}
          onClick={pick}
          onKeyDown={nudge}
          className="relative cursor-crosshair"
        >
          <Image
            src={photo.url}
            alt=""
            width={640}
            height={480}
            className="h-40 w-auto max-w-full"
          />
          <span
            aria-hidden
            className="absolute size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-3 border-white shadow-[0_0_0_2px_var(--color-burgundy)]"
            style={{ left: `${focus.x}%`, top: `${focus.y}%` }}
          />
        </button>
        <Preview
          name="Computer"
          url={photo.url}
          position={objectPosition}
          shape={section === "venue" ? "aspect-square" : "aspect-[4/3]"}
        />
        <Preview
          name="Phone"
          url={photo.url}
          position={objectPosition}
          shape={section === "venue" ? "aspect-[8/7]" : "aspect-[2/1]"}
        />
      </div>
      <label className="grid w-full max-w-xl gap-1 font-medium">
        Description, for guests who can&apos;t see it
        <input
          defaultValue={photo.alt}
          maxLength={300}
          className="field"
          onBlur={({ currentTarget: { value } }) => {
            if (value.trim() !== photo.alt) run(() => editPhoto(photo.id, { alt: value }));
          }}
        />
      </label>
      <div className="flex gap-5 font-medium">
        <TextButton
          label={`Move ${label} earlier`}
          disabled={busy || !onEarlier}
          onClick={onEarlier}
        >
          Earlier
        </TextButton>
        <TextButton label={`Move ${label} later`} disabled={busy || !onLater} onClick={onLater}>
          Later
        </TextButton>
        <TextButton
          label={`Delete ${label}`}
          disabled={busy}
          onClick={() => {
            if (confirm("Delete this photo from the site and the bucket?")) {
              run(() => deletePhoto(photo.id));
            }
          }}
        >
          Delete
        </TextButton>
      </div>
    </div>
  );
}

type PreviewProps = { name: string; url: string; position: string; shape: string };

function Preview({ name, url, position, shape }: PreviewProps) {
  return (
    <figure>
      <div className={`relative h-24 ${shape}`}>
        <Image
          src={url}
          alt=""
          fill
          sizes="640px"
          className="object-cover"
          style={{ objectPosition: position }}
        />
      </div>
      <figcaption className="mt-1">{name}</figcaption>
    </figure>
  );
}

type TextButtonProps = {
  label: string;
  disabled: boolean;
  onClick?: () => void;
  children: string;
};

function TextButton({ label, disabled, onClick, children }: TextButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="cursor-pointer underline disabled:cursor-default disabled:no-underline disabled:opacity-50"
    >
      {children}
    </button>
  );
}

function toPercent(value: number): number {
  return Math.round(Math.min(100, Math.max(0, value)));
}
