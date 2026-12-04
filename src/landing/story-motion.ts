import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

export function mountStory(): () => void {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return () => {};
  if (document.documentElement.classList.contains("hc-reduce")) return () => {};

  gsap.registerPlugin(ScrollTrigger);
  const triggers: ScrollTrigger[] = [];

  gsap.from(".hook .line", {
    y: 70,
    opacity: 0,
    duration: 1.05,
    stagger: 0.14,
    ease: "power3.out",
  });

  const figure = document.querySelector(".hero-figure img");
  if (figure) {
    const tween = gsap.to(figure, {
      yPercent: 14,
      ease: "none",
      scrollTrigger: {
        trigger: "#hook",
        start: "top top",
        end: "bottom top",
        scrub: true,
      },
    });
    if (tween.scrollTrigger) triggers.push(tween.scrollTrigger);
  }

  gsap.utils.toArray<HTMLElement>("#problem .line, #windows .line, #how .line, #founding-list .line").forEach((line, index) => {
    const tween = gsap.from(line, {
      y: 48,
      opacity: 0,
      duration: 0.85,
      delay: (index % 3) * 0.05,
      ease: "power3.out",
      scrollTrigger: { trigger: line, start: "top 86%" },
    });
    if (tween.scrollTrigger) triggers.push(tween.scrollTrigger);
  });

  const problem = document.querySelector("#problem");
  if (problem) {
    const tween = gsap.from("#problem .lede", {
      y: 30,
      opacity: 0,
      ease: "none",
      scrollTrigger: {
        trigger: problem,
        start: "top 72%",
        end: "top 30%",
        scrub: true,
      },
    });
    if (tween.scrollTrigger) triggers.push(tween.scrollTrigger);
  }

  const how = document.querySelector<HTMLElement>("#how");
  if (how && window.innerWidth > 800 && how.scrollHeight <= window.innerHeight + 4) {
    const steps = gsap.utils.toArray<HTMLElement>("#how .steps li");
    const timeline = gsap.timeline({
      scrollTrigger: {
        trigger: how,
        start: "top 18%",
        end: "+=70%",
        pin: true,
        scrub: 0.6,
      },
    });
    steps.forEach((step, index) => {
      if (index === 0) return;
      timeline.from(step, { y: 28, duration: 0.4 }, index * 0.4);
    });
    if (timeline.scrollTrigger) triggers.push(timeline.scrollTrigger);
  }

  const bar = document.querySelector(".sticky-cta");
  const close = document.querySelector("#founding-list");
  let observer: IntersectionObserver | undefined;
  if (bar && close) {
    observer = new IntersectionObserver(
      ([entry]) => bar.classList.toggle("is-clear", entry.isIntersecting),
      { threshold: 0.08 },
    );
    observer.observe(close);
  }

  const frames = gsap.utils.toArray<HTMLElement>(".frame img");
  frames.forEach((image) => {
    const tween = gsap.fromTo(
      image,
      { yPercent: 8 },
      {
        yPercent: -8,
        ease: "none",
        scrollTrigger: {
          trigger: image,
          start: "top bottom",
          end: "bottom top",
          scrub: true,
        },
      },
    );
    if (tween.scrollTrigger) triggers.push(tween.scrollTrigger);
  });

  return () => {
    observer?.disconnect();
    triggers.forEach((trigger) => trigger.kill());
    ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
  };
}

export function animateNotes(root: HTMLElement) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (document.documentElement.classList.contains("hc-reduce")) return;
  const bits = root.querySelectorAll("h3, dt, dd");
  gsap.from(bits, {
    y: 18,
    opacity: 0,
    duration: 0.55,
    stagger: 0.055,
    ease: "power3.out",
    overwrite: true,
  });
}
