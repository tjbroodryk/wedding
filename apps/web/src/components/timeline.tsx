import type { Timing } from "@wedding/db";

type Props = {
  date: string;
  arrivalTime: string | null;
  events: readonly Timing[];
};

/** The running order, starting with when to arrive. */
export function Timeline({ date, arrivalTime, events }: Props) {
  return (
    <>
      <p>{date}</p>
      {arrivalTime && (
        <p className="mt-3 text-2xl font-semibold text-burgundy sm:text-3xl">
          Please arrive by {arrivalTime}
        </p>
      )}
      {events.length === 0 ? (
        <p className="mt-3">Timings to follow</p>
      ) : (
        <ol className="mx-auto mt-5 grid w-fit gap-4 md:mt-4 md:gap-1 border-l-2 border-gold pl-6 text-left">
          {events.map(({ time, event }, index) => (
            <li
              key={index}
              className="relative flex gap-3 before:absolute before:-left-[1.95rem] before:top-2.5 before:size-3 before:rounded-full before:bg-burgundy"
            >
              {time && <span className="font-semibold tabular-nums text-burgundy">{time}</span>}
              <span>{event}</span>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}
