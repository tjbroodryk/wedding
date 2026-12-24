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

/**
 * Drives the wagon in from the right and parks him at the far side, still in view.
 * Each click sends him the other way, reversing or driving forward, until he parks again.
 * Nothing moves until `resume` is called, when the road comes into view.
 */
export function driveWagon(road: HTMLElement) {
  const wagon = road.querySelector<HTMLButtonElement>(".spritz-wagon")!;
  const wheels = wagon.querySelectorAll(".wagon-wheel");

  let reversing = false;
  let x = road.clientWidth;
  let wheelAngle = 0;
  let drive: gsap.core.Tween | undefined;

  gsap.set(wagon, { x });
  const bounce = gsap.to(wagon.querySelector(".wagon-body"), {
    y: -4,
    duration: 0.17,
    ease: "sine.inOut",
    yoyo: true,
    repeat: -1,
    paused: true,
  });

  function setOff() {
    drive?.kill();
    bounce.play();
    const parkedRight = road.clientWidth - wagon.offsetWidth - EDGE_GAP;
    const target = reversing ? parkedRight : EDGE_GAP;
    const speed = Math.max(road.clientWidth / 8, 70);
    const position = { x };
    drive = gsap.to(position, {
      x: target,
      duration: Math.abs(target - x) / speed,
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
      },
    });
  }

  const onClick = () => {
    const box = wagon.getBoundingClientRect();
    puffPetals({
      x: box.left + box.width * (EXHAUST.x / WIDTH),
      y: box.top + box.height * (EXHAUST.y / HEIGHT),
    });
    reversing = !reversing;
    setOff();
  };
  wagon.addEventListener("click", onClick);

  return {
    resume() {
      if (!drive) setOff();
      else if (drive.progress() < 1) {
        drive.resume();
        bounce.play();
      }
    },
    pause() {
      drive?.pause();
      bounce.pause();
    },
    /** Finds the new parking spot after the window changes size. */
    remeasure() {
      if (!drive) return;
      const wasPaused = drive.paused();
      setOff();
      if (wasPaused) {
        drive.pause();
        bounce.pause();
      }
    },
    stop() {
      wagon.removeEventListener("click", onClick);
      drive?.kill();
      bounce.kill();
    },
  };
}
