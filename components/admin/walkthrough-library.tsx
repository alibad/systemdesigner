"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowUpRight, Loader2 } from "lucide-react";
import {
  API,
  liveHref,
  type Lang,
  type Tour,
  type Walkthroughs,
} from "@/lib/walkthroughs/manifest";
import { keepRenewing } from "@/lib/walkthroughs/renew";

const LANGS: { value: Lang; label: string }[] = [
  { value: "en", label: "English" },
  { value: "ar", label: "العربية" },
];

export const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500";

const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

/** The films and live tours Hangar publishes. `getToken` returns the signed-in admin's ID token. */
export function WalkthroughLibrary({
  getToken,
}: {
  getToken: () => Promise<string>;
}) {
  const [data, setData] = useState<Walkthroughs | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [lang, setLang] = useState<Lang>("en");
  const [picked, setPicked] = useState(0);
  const token = useRef(getToken);
  useEffect(() => {
    token.current = getToken;
  });

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch(API, {
          headers: { Authorization: `Bearer ${await token.current()}` },
        });
        const body = (await res.json().catch(() => ({}))) as {
          walkthroughs?: Walkthroughs | null;
          error?: string;
        };
        if (!res.ok)
          throw new Error(
            body.error ??
              `The walkthroughs could not be loaded (${res.status}).`,
          );
        const next = body.walkthroughs ?? null;
        setError(null);
        // Keep the same object while nothing new was published, so a film that
        // is playing is not interrupted by the renewal.
        setData((now) =>
          now && now.publishedAt === next?.publishedAt ? now : next,
        );
      } catch (e) {
        setError((e as Error).message);
      }
    };
    void load();
    return keepRenewing(load);
  }, []);

  const tour =
    data?.tours.find((entry) => entry.tour === picked) ?? data?.tours[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <p className="max-w-2xl text-sm text-neutral-600 dark:text-neutral-400">
          {data && !data.start
            ? "Watch a short film of System Designer. Hangar plays the live tour, with sample data, on the recording computer."
            : "Watch a short film of System Designer, or start the live tour and try the app yourself while the guide plays."}
        </p>
        <Choice
          label="Language"
          value={lang}
          onChange={setLang}
          options={LANGS}
        />
      </div>

      {error && <Message tone="error">{error}</Message>}
      {data === undefined && !error && (
        <div
          role="status"
          className="flex items-center gap-2 py-10 text-sm text-neutral-600 dark:text-neutral-400"
        >
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />{" "}
          Finding the walkthroughs
        </div>
      )}
      {data === null && (
        <Message>
          No walkthrough has been published yet. Films appear here once they are
          published from Hangar.
        </Message>
      )}

      {data && tour && (
        <>
          <ul
            className={`grid gap-3 ${data.tours.length % 3 === 1 ? "sm:grid-cols-2 lg:grid-cols-4" : "sm:grid-cols-3"}`}
            aria-label="Tours"
          >
            {data.tours.map((entry) => (
              <li key={entry.tour}>
                <TourCard
                  tour={entry}
                  lang={lang}
                  active={entry.tour === tour.tour}
                  onPick={() => setPicked(entry.tour)}
                />
              </li>
            ))}
          </ul>

          <section className="rounded-xl border bg-white dark:bg-neutral-900 p-4 sm:p-5">
            <h2
              className="mb-4 text-base font-semibold text-neutral-900 dark:text-neutral-100"
              lang={lang}
              dir="auto"
            >
              {tour.title[lang]}
            </h2>
            <FilmPlayer
              key={`${tour.tour}-${lang}`}
              tour={tour}
              lang={lang}
              start={data.start}
            />
          </section>

          <p className="text-xs text-neutral-600 dark:text-neutral-400">
            Published {new Date(data.publishedAt).toLocaleString()} ·{" "}
            {data.motion
              ? "recorded in the running app"
              : "cut from app screens"}
          </p>
        </>
      )}
    </div>
  );
}

export function Message({
  tone = "info",
  children,
}: {
  tone?: "info" | "error";
  children: ReactNode;
}) {
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={`rounded-lg border p-4 text-sm ${tone === "error" ? "border-red-300 bg-red-50 text-red-900 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200" : "border-neutral-200 bg-white text-neutral-700 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300"}`}
    >
      {children}
    </p>
  );
}

/** A short, fixed choice. Every option stays visible, so there is no menu to open. */
export function Choice<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string; icon?: ReactNode }[];
  onChange: (value: T) => void;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex rounded-lg p-1 bg-neutral-200/70 dark:bg-neutral-800"
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className={`inline-flex min-h-9 items-center gap-1.5 rounded-md px-3 text-sm transition-colors ${FOCUS} ${
            option.value === value
              ? "bg-white font-medium text-neutral-900 shadow-sm dark:bg-neutral-600 dark:text-white"
              : "text-neutral-600 hover:text-neutral-900 dark:text-neutral-300 dark:hover:text-white"
          }`}
        >
          {option.icon}
          {option.label}
        </button>
      ))}
    </div>
  );
}

function TourCard({
  tour,
  lang,
  active,
  onPick,
}: {
  tour: Tour;
  lang: Lang;
  active: boolean;
  onPick: () => void;
}) {
  const film = tour.films[lang];
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onPick}
      className={`flex h-full w-full items-center gap-3 p-3 text-start transition-colors sm:flex-col sm:items-stretch rounded-xl border bg-white dark:bg-neutral-900 ${FOCUS} ${
        active
          ? "border-indigo-600 dark:border-indigo-400"
          : "border-neutral-200 hover:border-neutral-300 dark:border-neutral-800 dark:hover:border-neutral-700"
      }`}
    >
      {tour.poster && (
        // A plain img: the optimiser cannot fetch a file that needs this browser's cookie.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={tour.poster}
          alt=""
          className="aspect-[1360/820] w-28 shrink-0 rounded-lg object-cover object-top bg-neutral-100 dark:bg-neutral-800 sm:w-full"
        />
      )}
      <span className="min-w-0 sm:px-1 sm:pb-1">
        <span
          className="flex items-center gap-2 text-xs text-neutral-600 dark:text-neutral-400"
          lang={lang}
        >
          <span className="truncate">{tour.role[lang]}</span>
          {film && <span className="tabular-nums">{clock(film.seconds)}</span>}
        </span>
        <span
          className="mt-0.5 block text-sm font-medium text-neutral-900 dark:text-neutral-100"
          lang={lang}
          dir="auto"
        >
          {tour.title[lang]}
        </span>
      </span>
    </button>
  );
}

function FilmPlayer({
  tour,
  lang,
  start,
}: {
  tour: Tour;
  lang: Lang;
  start: string | null;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);
  const [chapter, setChapter] = useState(0);
  const film = tour.films[lang];

  const jump = (index: number) => {
    const node = video.current;
    if (!node || !film) return;
    node.currentTime = film.starts[index] ?? 0;
    void node.play().catch(() => {});
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_16rem]">
      {film ? (
        <div>
          <video
            ref={video}
            src={film.src}
            poster={tour.poster ?? undefined}
            controls
            playsInline
            preload="metadata"
            onError={() => setFailed(true)}
            onTimeUpdate={(event) => {
              const now = event.currentTarget.currentTime + 0.05;
              setChapter(
                Math.max(
                  0,
                  film.starts.filter((start) => start <= now).length - 1,
                ),
              );
            }}
            className="aspect-[1360/820] w-full rounded-lg bg-black"
          >
            <track
              kind="captions"
              src={film.captions}
              srcLang={lang}
              label={LANGS.find((entry) => entry.value === lang)?.label}
              default
            />
          </video>
          {failed && (
            <div className="mt-3">
              <Message tone="error">
                The film could not be played. Reload the page to sign in again,
                then press play.
              </Message>
            </div>
          )}
        </div>
      ) : (
        <Message>This film has not been recorded in this language yet.</Message>
      )}
      <div className="space-y-5">
        {start && (
          <LiveTour
            href={liveHref(start, tour.tour, lang)}
            pause={() => video.current?.pause()}
          />
        )}
        {film && (
          <div>
            <h3 className="mb-2 text-sm font-semibold text-neutral-900 dark:text-neutral-100">
              Chapters
            </h3>
            <ol className="space-y-1">
              {tour.chapters.map((name, index) => (
                <li key={index}>
                  <button
                    type="button"
                    onClick={() => jump(index)}
                    aria-current={chapter === index ? "true" : undefined}
                    className={`flex w-full items-baseline gap-3 rounded-lg px-3 py-2 text-start text-sm transition-colors ${FOCUS} ${
                      chapter === index
                        ? "bg-indigo-100 font-medium text-indigo-900 dark:bg-indigo-900/40 dark:text-indigo-100"
                        : "text-neutral-700 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800"
                    }`}
                  >
                    <span className="text-xs tabular-nums text-neutral-600 dark:text-neutral-400">
                      {clock(film.starts[index] ?? 0)}
                    </span>
                    <span lang={lang} dir="auto">
                      {name[lang]}
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>
    </div>
  );
}

/** Beside the film, so nobody has to look for it. */
function LiveTour({ href, pause }: { href: string; pause: () => void }) {
  return (
    <div className="rounded-lg bg-indigo-50 p-4 dark:bg-indigo-950/40">
      <a
        href={href}
        target="_blank"
        rel="noopener"
        // The guide talks too, so the film should not talk over it.
        onClick={pause}
        className={`flex min-h-11 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 ${FOCUS}`}
      >
        Start the live tour{" "}
        <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
      </a>
      <p className="mt-3 text-sm text-neutral-700 dark:text-neutral-300">
        Opens System Designer in a new tab with the guide playing. Click
        anything to take over.
      </p>
    </div>
  );
}
