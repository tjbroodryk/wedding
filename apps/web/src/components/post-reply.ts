import { gsap } from "./gsap";
import type { Wagon } from "./spritz-wagon";

/** Folds the card into its envelope and drops it through the wagon's hatch. */
export async function postReply(
  { card, envelope, wagon }: { card: HTMLElement; envelope: SVGSVGElement; wagon: Wagon },
  { petals }: { petals: boolean },
) {
  await wagon.waitForReply();

  gsap.set(envelope, { xPercent: -50, yPercent: -50 });
  await gsap
    .timeline()
    .to(card, { scaleY: 0.4, duration: 0.3, ease: "power2.in" })
    .to(card, { scaleX: 0.2, scaleY: 0.15, autoAlpha: 0, duration: 0.3, ease: "power2.in" })
    .fromTo(
      envelope,
      { scale: 0.3, autoAlpha: 0 },
      { scale: 1, autoAlpha: 1, duration: 0.45, ease: "back.out(2)" },
      "-=0.15",
    )
    .to(envelope, { rotation: -10, duration: 0.2, ease: "sine.inOut" });

  // Measured now and not at the start, in case the page has scrolled.
  const from = envelope.getBoundingClientRect();
  const hatch = wagon.hatch();
  const x = hatch.x - (from.left + from.width / 2);
  const y = hatch.y - (from.top + from.height / 2);
  await gsap
    .timeline()
    .to(envelope, { x, duration: 0.8, ease: "sine.inOut" }, 0)
    // Up first, then down, so it lands like something thrown.
    .to(envelope, { y: Math.min(y, 0) - 60, duration: 0.3, ease: "sine.out" }, 0)
    .to(envelope, { y, duration: 0.5, ease: "sine.in" }, 0.3)
    .to(envelope, { scale: 0.2, rotation: 14, duration: 0.8, ease: "power1.in" }, 0)
    .to(envelope, { autoAlpha: 0, duration: 0.1 }, 0.75);

  wagon.deliver({ petals });
}
