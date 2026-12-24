"use client";

import Image from "next/image";
import { useRef, useTransition } from "react";
import { deleteGuestPhoto, uploadGuestPhoto } from "../actions";
import { shrinkPhoto } from "../shrink-photo";

type Props = {
  rowId: string;
  name: string;
  url: string | null;
  onError: (error: string | null) => void;
};

/** Adds a guest's photo, or shows it small and opens it to replace or remove. Saves straight away. */
export function GuestPhoto({ rowId, name, url, onError }: Props) {
  const picker = useRef<HTMLInputElement>(null);
  const viewer = useRef<HTMLDialogElement>(null);
  const [busy, startWork] = useTransition();

  function run(work: () => Promise<{ error: string | null }>) {
    viewer.current?.close();
    onError(null);
    startWork(async () => {
      try {
        const { error } = await work();
        if (error) onError(`${name}'s photo: ${error}`);
      } catch {
        onError(`${name}'s photo didn't save. Please try again.`);
      }
    });
  }

  function upload(file: File) {
    run(async () => {
      const photo = await shrinkPhoto(file);
      if (!photo) {
        return { error: `${file.name} couldn't be opened. Save it as a JPEG and try again.` };
      }
      const form = new FormData();
      form.set("photo", photo);
      return uploadGuestPhoto(rowId, form);
    });
  }

  const pick = () => picker.current?.click();
  return (
    <>
      {url ? (
        <button
          type="button"
          disabled={busy}
          aria-label={`${name}'s photo`}
          onClick={() => viewer.current?.showModal()}
          className="block disabled:opacity-40"
        >
          <Image
            src={url}
            alt=""
            width={48}
            height={48}
            className="size-7 rounded-full object-cover"
          />
        </button>
      ) : (
        <button
          type="button"
          disabled={busy}
          aria-label={`Add a photo of ${name}`}
          onClick={pick}
          className="underline disabled:no-underline"
        >
          {busy ? "Saving" : "Add"}
        </button>
      )}
      <input
        ref={picker}
        type="file"
        accept="image/*"
        hidden
        onChange={({ currentTarget }) => {
          const file = currentTarget.files?.[0];
          // Lets the same file be picked again after a mistake.
          currentTarget.value = "";
          if (file) upload(file);
        }}
      />
      {url && (
        <dialog
          ref={viewer}
          aria-label={`${name}'s photo`}
          // A click on the dialog itself, not its contents, is on the space around it.
          onClick={({ target, currentTarget }) => target === currentTarget && currentTarget.close()}
          className="m-auto bg-paper text-base text-ink backdrop:bg-ink/50"
        >
          <div className="grid gap-4 p-5">
            <p className="text-xl font-bold">{name}</p>
            <Image
              src={url}
              alt={`Photo of ${name}`}
              width={1080}
              height={1080}
              className="h-auto max-h-[60dvh] w-auto max-w-full object-contain"
            />
            <div className="flex flex-wrap items-center gap-5">
              <button type="button" className="button" onClick={pick}>
                Replace
              </button>
              <button
                type="button"
                className="underline"
                onClick={() => {
                  if (confirm(`Delete ${name}'s photo?`)) run(() => deleteGuestPhoto(rowId));
                }}
              >
                Delete
              </button>
              <button
                type="button"
                className="ml-auto underline"
                onClick={() => viewer.current?.close()}
              >
                Close
              </button>
            </div>
          </div>
        </dialog>
      )}
    </>
  );
}
