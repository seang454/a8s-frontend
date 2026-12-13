import { useEffect, useState } from "react";
import type { RefObject } from "react";

export function useInView(ref: RefObject<Element | null>, threshold = 0.08) {
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const target = ref.current;
    if (!target) {
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold, rootMargin: "0px 0px -32px 0px" },
    );

    observer.observe(target);

    return () => observer.disconnect();
  }, [ref, threshold]);

  return inView;
}
