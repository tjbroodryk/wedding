type Props = {
  date: string;
  arrivalTime: string | null;
  events: readonly { time: string | null; event: string }[];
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
        <ol className="mx-auto mt-6 grid w-fit gap-4 border-l-2 border-gold pl-6 text-left">
          {events.map(({ time, event }, index) => (
            <li
              key={index}
              className="relative before:absolute before:-left-[1.95rem] before:top-2.5 before:size-3 before:rounded-full before:bg-burgundy"
            >
              {time && <span className="mr-3 font-semibold text-burgundy">{time}</span>}
              {event}
            </li>
          ))}
        </ol>
      )}
    </>
  );
}
