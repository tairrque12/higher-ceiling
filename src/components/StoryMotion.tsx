import { useEffect } from "react";

export function StoryMotion() {
  useEffect(() => {
    let stop = () => {};
    let alive = true;
    import("../landing/story-motion").then((module) => {
      if (!alive) return;
      stop = module.mountStory();
    });
    return () => {
      alive = false;
      stop();
    };
  }, []);

  return null;
}
