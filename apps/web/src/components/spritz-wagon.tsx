import painting from "@/assets/spritz-wagon.webp";
import { gsap } from "./gsap";
import { puffPetals } from "./petal-button";

// Positions within the painting, in its own pixels.
const { width: WIDTH, height: HEIGHT } = painting;
const AXLE_Y = 478;
const FRONT_AXLE_X = 66;
const REAR_AXLE_X = 724;
const WHEEL_RADIUS = 66;
const HUBCAP_RADIUS = 37;
const EXHAUST = { x: 866, y: 418 };
const HATCH = { x: 510, y: 200 };
const EDGE_GAP = 12;

/** Fred, the three-wheeled bar. He always faces left. Clicking him switches between forward and reverse. */
export function SpritzWagon() {
  return (
    <button
      type="button"
      aria-label="Send the spritz wagon the other way"
      className="spritz-wagon absolute bottom-[2.5svh] left-0 w-[min(68vw,24rem,58svh)]"
    >
      <svg aria-hidden viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="block w-full">
        <defs>
          <clipPath id="hubcap">
            <circle r={HUBCAP_RADIUS} />
          </clipPath>
          <clipPath id="tyres">
            <circle cx={FRONT_AXLE_X} cy={AXLE_Y} r={WHEEL_RADIUS} />
            <circle cx={REAR_AXLE_X} cy={AXLE_Y} r={WHEEL_RADIUS} />
          </clipPath>
        </defs>
        <image className="wagon-body" href={painting.src} width={WIDTH} height={HEIGHT} />
        {/* The same painting again, so the tyres stay on the road while the body bounces. */}
        <image href={painting.src} width={WIDTH} height={HEIGHT} clipPath="url(#tyres)" />
        {[FRONT_AXLE_X, REAR_AXLE_X].map((x) => (
          <g key={x} transform={`translate(${x} ${AXLE_Y})`}>
            <g className="wagon-wheel">
              <image
                href={painting.src}
                x={-x}
                y={-AXLE_Y}
                width={WIDTH}
                height={HEIGHT}
                clipPath="url(#hubcap)"
              />
              {/* Wheel nuts: the hubcap is so round that you couldn't see it turn without them. */}
              {[0, 72, 144, 216, 288].map((angle) => (
                <circle key={angle} cy="-24" r="3.500" fill="#6f6a68" transform={`rotate(${angle})`} />
              ))}
            </g>
          </g>
        ))}
      </svg>
    </button>
  );
}

export type Wagon = ReturnType<typeof driveWagon>;

/** Places on the road, as a share of the way from the left end to the right. */
const LEFT_END = 0;
const MIDDLE = 0.5;
const RIGHT_END = 1;

/**
 * Fred follows the scroll from the right end to the middle, which leaves him room to drive on
 * once he has a reply to deliver. After that, scrolling moves him along the whole road. Each click
 * sends him the other way, reversing or driving forward, and he always faces left. He drives
 * off before the page moves on from the RSVP.
 */
export function driveWagon(road: HTMLElement) {
  const wagon = road.querySelector<HTMLButtonElement>(".spritz-wagon")!;
  const wheels = wagon.querySelectorAll(".wagon-wheel");
  const toPixels = (place: number) =>
    EDGE_GAP + place * (road.clientWidth - wagon.offsetWidth - 2 * EDGE_GAP);

  /** The place where he is just past the left edge of the screen. */
  const outOfSight = () => {
    const roadLength = toPixels(RIGHT_END) - toPixels(LEFT_END);
    return -(wagon.offsetWidth + 2 * EDGE_GAP) / roadLength;
  };

  let goal = RIGHT_END;
  let x = toPixels(goal);
  let reversing = false;
  /** Waiting for a reply to be posted through the hatch. */
  let waiting = false;
  let scrolled = 0;
  let left = 0;
  /** Where he is along the road when the page has scrolled as far as `scrolledBy`. */
  let farthest = { place: MIDDLE, scrolledBy: 1 };
  let wheelAngle = 0;
  let drive: gsap.core.Tween | undefined;
  /** Petals streaming from the exhaust while he delivers a reply. */
  let trail: gsap.core.Tween | undefined;

  gsap.set(wagon, { x });
  const bounce = gsap.to(wagon.querySelector(".wagon-body"), {
    y: -4,
    duration: 0.17,
    ease: "sine.inOut",
    yoyo: true,
    repeat: -1,
    paused: true,
  });

  /** Without a duration, he drives at his usual speed. */
  function driveTo(place: number, duration?: number) {
    goal = place;
    const target = toPixels(place);
    const speed = Math.max(road.clientWidth / 8, 70);
    const position = { x };
    drive?.kill();
    trail?.kill();
    bounce.play();
    drive = gsap.to(position, {
      x: target,
      duration: duration ?? Math.abs(target - x) / speed,
      ease: "sine.out",
      onUpdate: () => {
        // Matched to the distance covered, so the wheels roll and don't skid.
        const wheelCircumference = 2 * Math.PI * WHEEL_RADIUS * (wagon.offsetWidth / WIDTH);
        wheelAngle += ((position.x - x) / wheelCircumference) * 360;
        x = position.x;
        gsap.set(wagon, { x });
        gsap.set(wheels, { rotation: wheelAngle, svgOrigin: "0 0" });
      },
      onComplete: () => {
        bounce.pause(0);
        trail?.kill();
      },
    });
    return drive;
  }

  function moveWithPage() {
    if (waiting) return;
    const share = Math.min(scrolled / farthest.scrolledBy, 1);
    const onRoad = gsap.utils.interpolate(RIGHT_END, farthest.place, share);
    const place = gsap.utils.interpolate(onRoad, outOfSight(), left);
    // Already on his way there, perhaps with a reply, so don't hurry him.
    if (place === goal) return;
    reversing = toPixels(place) > x;
    driveTo(place, 0.6);
  }

  /** Where a point in the painting is on the screen right now. */
  function onScreen(point: { x: number; y: number }) {
    const box = wagon.getBoundingClientRect();
    return {
      x: box.left + box.width * (point.x / WIDTH),
      y: box.top + box.height * (point.y / HEIGHT),
    };
  }

  const onClick = () => {
    if (waiting) return;
    puffPetals(onScreen(EXHAUST));
    reversing = !reversing;
    driveTo(reversing ? RIGHT_END : LEFT_END);
  };
  wagon.addEventListener("click", onClick);

  return {
    /** Moves with the page. `progress` runs from 0 to 1 through the RSVP section. */
    followScroll(progress: number) {
      scrolled = progress;
      moveWithPage();
    },
    /** Drives off to the left before the RSVP scrolls away. `progress` is 1 once he's out of sight. */
    leaveWithScroll(progress: number) {
      left = progress;
      wagon.inert = progress === 1;
      moveWithPage();
    },
    /** Stops for a reply, coming back first if he has driven off. Always follow with `deliver`. */
    async waitForReply() {
      waiting = true;
      if (left > 0) await driveTo(MIDDLE, 0.9);
      drive?.pause();
      bounce.pause();
    },
    hatch: () => onScreen(HATCH),
    /** Drives on with the reply, or reverses if a click has already sent him to the left end. */
    deliver({ petals }: { petals: boolean }) {
      waiting = false;
      // From here, scrolling back brings him all the way back from the left end.
      farthest = { place: LEFT_END, scrolledBy: Math.max(scrolled, 0.1) };
      reversing = left === 0 && x < toPixels(MIDDLE / 2);
      const onwards = gsap.utils.interpolate(LEFT_END, outOfSight(), left);
      void driveTo(reversing ? RIGHT_END : onwards);
      if (!petals) return;
      puffPetals(onScreen(EXHAUST));
      trail = gsap.to({}, {
        duration: 0.25,
        repeat: -1,
        onRepeat: () => puffPetals(onScreen(EXHAUST), 15),
      });
    },
    /** Keeps his place on the road after the window changes size. */
    remeasure() {
      if (!waiting) driveTo(left === 1 ? outOfSight() : goal, 0.6);
    },
    stop() {
      wagon.removeEventListener("click", onClick);
      drive?.kill();
      trail?.kill();
      bounce.kill();
    },
  };
}
