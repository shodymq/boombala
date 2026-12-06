"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Locale } from "@/types/birthdays-v4";
import { BIRTHDAYS_UI } from "@/data/birthdays-ui";
import { flushSync } from "react-dom";
import { ArrowRight, CaretLeft, CaretRight, Play, X } from "@phosphor-icons/react";
import type { BirthdayRoom } from "@/types";
import { useLeadForm } from "@/components/lead/LeadFormProvider";
import { useSelectedPackage } from "@/components/lead/SelectedPackage";
import { buttonClass } from "@/components/ui/buttonStyles";
import { Sheet } from "@/components/ui/Sheet";
import { trackBirthday } from "@/lib/funnel";
import { rememberScroll } from "@/lib/scroll-restore";

/** Cover grid + a native <dialog> viewer. Nothing is loaded for a room until its dialog is opened. */
export function RoomsGallery({ rooms, locale }: { rooms: BirthdayRoom[]; locale: Locale }) {
  const ui = BIRTHDAYS_UI[locale];
  const dialogRef = useRef<HTMLDialogElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const pendingLead = useRef<string | null>(null);
  const restoreScroll = useRef<(() => void) | null>(null);
  const { open: openLead } = useLeadForm();
  const { selected: selectedPackage, setRoom: rememberRoom } = useSelectedPackage();
  const [roomId, setRoomId] = useState<string | null>(null);
  const [index, setIndex] = useState(0);
  const [videoOn, setVideoOn] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const videoBox = useRef<HTMLDivElement>(null);

  const room = rooms.find((r) => r.id === roomId) ?? null;

  const openRoom = (id: string) => {
    returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    restoreScroll.current = rememberScroll();
    setRoomId(id);
    setIndex(0);
    setVideoOn(false);
    setVideoError(false);
    trackBirthday("birthday_room_open", { room_id: id, package_id: selectedPackage ?? "", cta_source: "room_card" });
  };

  // Open the native dialog after the room is rendered into it.
  useEffect(() => {
    const d = dialogRef.current;
    if (room && d && !d.open) d.showModal();
  }, [room]);

  // Scroll lock follows state, so it is always released.
  useEffect(() => {
    if (!room) return;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [room]);

  // Start the clip from the visitor's click. The player is mounted synchronously and play() is called
  // in the same event handler, so the browser (Safari included) still sees the user activation.
  // Muted start is always allowed; the visitor unmutes in the controls. If play() is rejected the
  // native Play button of the controls remains as the fallback.
  const startVideo = () => {
    flushSync(() => {
      setVideoError(false);
      setVideoOn(true);
    });
    const v = videoRef.current;
    if (v) {
      v.muted = true;
      v.play().catch(() => {});
    }
    window.requestAnimationFrame(() => videoBox.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }));
  };

  // Stop playback and release the network/decoder resources of the current clip.
  const stopVideo = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    v.pause();
    v.removeAttribute("src");
    v.load();
  }, []);

  // Safety net: leaving the room (or unmounting) always stops the clip.
  useEffect(() => stopVideo, [room, stopVideo]);

  const finish = useCallback(() => {
    stopVideo();
    setRoomId(null);
    setVideoOn(false);
    setVideoError(false);
    returnFocus.current?.focus?.({ preventScroll: true });
    restoreScroll.current?.();
    restoreScroll.current = null;
    // The booking form opens only after this dialog is gone (no stacked modals).
    const room = pendingLead.current;
    pendingLead.current = null;
    if (room) window.setTimeout(() => openLead({ room, package: selectedPackage ?? undefined, source: "room-gallery", locale }), 0);
  }, [locale, openLead, selectedPackage, stopVideo]);

  const close = useCallback(() => {
    const d = dialogRef.current;
    if (d?.open) d.close();
    finish();
  }, [finish]);

  // Escape closes the native dialog without going through close().
  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    const onClose = () => {
      if (!d.open) finish();
    };
    d.addEventListener("close", onClose);
    return () => d.removeEventListener("close", onClose);
  }, [finish]);

  const step = (dir: 1 | -1) => {
    if (!room) return;
    setIndex((i) => (i + dir + room.images.length) % room.images.length);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight") step(1);
    else if (e.key === "ArrowLeft") step(-1);
  };

  const askToBook = () => {
    if (!room) return;
    pendingLead.current = room.id;
    rememberRoom(room.id);
    stopVideo();
    trackBirthday("birthday_room_select", { room_id: room.id, package_id: selectedPackage ?? "", cta_source: "room_dialog" });
    close();
  };

  const photo = room?.images[index] ?? room?.images[0];

  return (
    <>
      <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 lg:gap-5">
        {rooms.map((r, i) => (
          <li key={r.id}>
            <button
              type="button"
              onClick={() => openRoom(r.id)}
              aria-haspopup="dialog"
              className="group block w-full text-left"
            >
              <span
                className={`relative block overflow-hidden bg-grape-900 [aspect-ratio:4/3] ${
                  i % 2 === 0
                    ? "rounded-tl-[1.75rem] rounded-br-[1.75rem] lg:rounded-tl-[2.5rem] lg:rounded-br-[2.5rem]"
                    : "rounded-tr-[1.75rem] rounded-bl-[1.75rem] lg:rounded-tr-[2.5rem] lg:rounded-bl-[2.5rem]"
                }`}
              >
                <Image
                  src={r.coverImage.src}
                  alt={r.coverImage.alt}
                  fill
                  sizes="(min-width: 1280px) 290px, (min-width: 1024px) 24vw, (min-width: 640px) 45vw, 50vw"
                  className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                />
              </span>
              <span className="mt-3 block font-display text-lg font-black leading-tight tracking-tight text-grape-800 sm:text-xl">
                {r.name}
              </span>
              <span className="mt-0.5 inline-flex items-center gap-1.5 font-display text-sm font-extrabold text-grape-600 underline decoration-sun-400 decoration-2 underline-offset-4">
                {ui.roomViewLabel}
                <ArrowRight size={14} weight="bold" aria-hidden="true" className="transition-transform group-hover:translate-x-1" />
              </span>
            </button>
          </li>
        ))}
      </ul>

      <Sheet ref={dialogRef} labelledBy="room-dialog-title" onKeyDown={onKeyDown} onBackdrop={close} wide>
        {room && photo ? (
          <>
            <div className="shrink-0 px-4 pt-4 sm:px-6 sm:pt-6">
              <div className="flex items-start justify-between gap-4">
                <h3 id="room-dialog-title" className="font-display text-[1.625rem] font-black leading-tight tracking-tight text-grape-800 sm:text-4xl">
                  {room.name}
                </h3>
                <button
                  type="button"
                  onClick={close}
                  aria-label={ui.roomClose}
                  className="group -mr-2 -mt-2 flex h-11 w-11 shrink-0 items-center justify-center"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-grape-100 text-grape-800 transition-colors group-hover:bg-grape-200">
                    <X size={16} weight="bold" aria-hidden="true" />
                  </span>
                </button>
              </div>
            </div>

            {/* The ONLY scrolling zone of the sheet. Sizes use svh (the small, constant viewport), never dvh, so browser toolbars do not resize it. */}
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4 pt-3 sm:px-6">
              <div
                className="relative mx-auto w-full overflow-hidden rounded-2xl bg-grape-900"
                style={{
                  aspectRatio: `${photo.width} / ${photo.height}`,
                  // Keep the whole photo (no cropping) and never taller than the viewport allows.
                  maxWidth: `calc(55svh * ${photo.width / photo.height})`,
                }}
              >
                <Image
                  key={photo.src}
                  src={photo.src}
                  alt={photo.alt}
                  fill
                  priority
                  sizes="(min-width: 640px) 52rem, 100vw"
                  className="object-cover"
                />
                {room.images.length > 1 ? (
                  <>
                    <button
                      type="button"
                      onClick={() => step(-1)}
                      aria-label={ui.roomPrev}
                      className="absolute left-2 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-paper text-grape-800 shadow-soft transition-transform active:scale-95"
                    >
                      <CaretLeft size={20} weight="bold" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => step(1)}
                      aria-label={ui.roomNext}
                      className="absolute right-2 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-paper text-grape-800 shadow-soft transition-transform active:scale-95"
                    >
                      <CaretRight size={20} weight="bold" aria-hidden="true" />
                    </button>
                    <p className="absolute bottom-2 right-2 rounded-full bg-grape-900/80 px-3 py-1 text-xs font-bold text-white" aria-live="polite">
                      {index + 1} / {room.images.length}
                    </p>
                  </>
                ) : null}
              </div>

              {room.images.length > 1 ? (
                <ul className="mt-2 flex gap-2" aria-label={ui.roomPhotosLabel(room.name)}>
                  {room.images.map((p, i) => (
                    <li key={p.src}>
                      <button
                        type="button"
                        onClick={() => setIndex(i)}
                        aria-label={ui.roomPhotoOf(i + 1, room.images.length)}
                        aria-current={i === index ? "true" : undefined}
                        className={`relative block h-14 w-[5.5rem] overflow-hidden rounded-xl border-2 transition-colors ${
                          i === index ? "border-grape-700" : "border-transparent opacity-80 hover:opacity-100"
                        }`}
                      >
                        <Image src={p.src} alt="" fill sizes="88px" className="object-cover" />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}

              {/* Video: one real clip per room, fetched only after the visitor asks for it. Starts only from that click, never on open. */}
              {room.video ? (
                <div
                  ref={videoBox}
                  className="mx-auto mt-3 w-full"
                  style={{ maxWidth: `calc(55svh * ${photo.width / photo.height})` }}
                >
                  {!videoOn ? (
                    <button
                      type="button"
                      onClick={startVideo}
                      className="flex min-h-[3.25rem] w-full items-center justify-center gap-2.5 rounded-2xl border-2 border-grape-700 bg-grape-50 px-5 py-3 font-display text-base font-extrabold text-grape-800 transition-colors hover:bg-grape-100 active:scale-[0.99]"
                    >
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-sun-400 text-grape-900">
                        <Play size={16} weight="fill" aria-hidden="true" />
                      </span>
                      {ui.roomVideo}
                    </button>
                  ) : videoError ? (
                    <p role="alert" className="rounded-2xl bg-grape-50 px-4 py-4 text-sm leading-snug text-grape-800">
                      {ui.roomVideoError}
                      <button
                        type="button"
                        onClick={startVideo}
                        className="mt-2 block font-display font-extrabold underline decoration-sun-400 decoration-2 underline-offset-4"
                      >
                        {ui.roomVideoRetry}
                      </button>
                    </p>
                  ) : (
                    <video
                      key={room.id}
                      ref={videoRef}
                      src={room.video}
                      poster={photo.src}
                      controls
                      playsInline
                      muted
                      preload="none"
                      aria-label={ui.roomVideoLabel(room.name)}
                      onError={() => setVideoError(true)}
                      className="block aspect-video w-full rounded-2xl bg-grape-900 object-contain"
                    />
                  )}
                </div>
              ) : null}
            </div>

            <div className="shrink-0 border-t border-line bg-paper px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 sm:px-6 sm:pb-6">
              <button type="button" onClick={askToBook} className={buttonClass("primary", "w-full sm:w-auto")}>
                {ui.roomBook}
              </button>
              <p className="mt-2 text-[0.8125rem] leading-snug text-muted">
                {ui.roomNotGuaranteed}
              </p>
            </div>
          </>
        ) : null}
      </Sheet>
    </>
  );
}
