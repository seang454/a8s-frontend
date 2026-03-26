import { useEffect, useState } from "react";

export function useViewportWidth(fallbackWidth = 1440) {
  const [viewportWidth, setViewportWidth] = useState(fallbackWidth);

  useEffect(() => {
    const updateViewportWidth = () => {
      setViewportWidth(window.innerWidth);
    };

    updateViewportWidth();
    window.addEventListener("resize", updateViewportWidth);

    return () => {
      window.removeEventListener("resize", updateViewportWidth);
    };
  }, []);

  return viewportWidth;
}
