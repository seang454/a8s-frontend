"use client";

import { useCallback, useLayoutEffect, useRef } from "react";
import type {
  ScrollStackItemProps,
  ScrollStackProps,
} from "@/types/components";

type TransformSnapshot = {
  translateY: number;
  scale: number;
  rotation: number;
  blur: number;
};

export function ScrollStackItem({
  children,
  itemClassName = "",
  itemStyle,
}: ScrollStackItemProps) {
  return (
    <div
      className={`scroll-stack-card ${itemClassName}`.trim()}
      style={{
        position: "relative",
        width: "100%",
        transformOrigin: "top center",
        transformStyle: "preserve-3d",
        backfaceVisibility: "hidden",
        willChange: "transform, filter",
        transition: "none",
        ...itemStyle,
      }}
    >
      {children}
    </div>
  );
}

export default function ScrollStack({
  children,
  className = "",
  itemDistance = 124,
  itemScale = 0.05,
  itemStackDistance = 34,
  stackPosition = "18%",
  scaleEndPosition = "8%",
  baseScale = 0.88,
  rotationAmount = 0,
  blurAmount = 0,
  useWindowScroll = false,
  topPadding = "0px",
  bottomPadding = "28vh",
  sidePadding = "0px",
  smoothDuration = 0, // 0 means no extra smoothing, 0.1-0.2 is sweet spot
  onStackComplete,
}: ScrollStackProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const stackCompletedRef = useRef(false);
  const cardsRef = useRef<HTMLElement[]>([]);
  const cardOffsetsRef = useRef<number[]>([]);
  const endOffsetRef = useRef(0);
  const lastTransformsRef = useRef(new Map<number, TransformSnapshot>());
  const rafIdRef = useRef<number | null>(null);
  const isPageVisibleRef = useRef(true);
  
  // Smooth scroll state
  const targetScrollRef = useRef(0);
  const currentScrollRef = useRef(0);

  const calculateProgress = useCallback(
    (scrollTop: number, start: number, end: number) => {
      if (scrollTop <= start) return 0;
      if (scrollTop >= end) return 1;
      return (scrollTop - start) / Math.max(end - start, 1);
    },
    [],
  );

  const parseOffset = useCallback(
    (value: string | number, containerHeight: number) => {
      if (typeof value === "string" && value.includes("%")) {
        return (Number.parseFloat(value) / 100) * containerHeight;
      }
      return Number.parseFloat(String(value));
    },
    [],
  );

  const getScrollData = useCallback(() => {
    if (useWindowScroll) {
      return {
        scrollTop: window.scrollY,
        containerHeight: window.innerHeight,
      };
    }
    return {
      scrollTop: scrollerRef.current?.scrollTop ?? 0,
      containerHeight: scrollerRef.current?.clientHeight ?? 0,
    };
  }, [useWindowScroll]);

  const getStaticOffset = useCallback(
    (element: HTMLElement, boundary: HTMLElement | null) => {
      let offset = 0;
      let current: HTMLElement | null = element;
      while (current && current !== boundary) {
        offset += current.offsetTop;
        current = current.offsetParent as HTMLElement | null;
      }
      return offset;
    },
    [],
  );

  const updateCardTransforms = useCallback(() => {
    if (!cardsRef.current.length || !isPageVisibleRef.current) {
      rafIdRef.current = null;
      return;
    }

    const { scrollTop: actualScroll, containerHeight } = getScrollData();
    targetScrollRef.current = actualScroll;
    
    let scrollTop = actualScroll;
    if (smoothDuration > 0) {
      const diff = targetScrollRef.current - currentScrollRef.current;
      if (Math.abs(diff) > 0.01) {
        // Increased lerp speed for "faster" feel
        currentScrollRef.current += diff * Math.min(smoothDuration, 1);
        scrollTop = currentScrollRef.current;
        rafIdRef.current = requestAnimationFrame(updateCardTransforms);
      } else {
        currentScrollRef.current = targetScrollRef.current;
        scrollTop = currentScrollRef.current;
        rafIdRef.current = null;
      }
    } else {
      rafIdRef.current = null;
    }

    // CACHED CALCULATIONS OUTSIDE THE LOOP
    const stackPositionPx = parseOffset(stackPosition, containerHeight);
    const scaleEndPositionPx = parseOffset(scaleEndPosition, containerHeight);
    const endElementTop = endOffsetRef.current;
    const pinEndBase = endElementTop - containerHeight / 2;
    const cards = cardsRef.current;
    const cardOffsets = cardOffsetsRef.current;
    const numCards = cards.length;

    // Fast blur index check
    let topCardIndex = -1;
    if (blurAmount) {
      for (let i = numCards - 1; i >= 0; i--) {
        if (scrollTop >= (cardOffsets[i] ?? 0) - stackPositionPx - itemStackDistance * i) {
          topCardIndex = i;
          break;
        }
      }
    }

    for (let index = 0; index < numCards; index++) {
      const card = cards[index]!;
      const cardTop = cardOffsets[index] ?? 0;
      const itemStackDist = itemStackDistance * index;
      const triggerStart = cardTop - stackPositionPx - itemStackDist;
      
      const scaleProgress = calculateProgress(scrollTop, triggerStart, cardTop - scaleEndPositionPx);
      const targetScale = baseScale + index * itemScale;
      const scale = 1 - scaleProgress * (1 - targetScale);
      
      let translateY = 0;
      const pinEnd = pinEndBase;
      if (scrollTop >= triggerStart) {
        translateY = Math.min(scrollTop - triggerStart + (scrollTop >= triggerStart ? 0 : 0), pinEndBase - cardTop + stackPositionPx + itemStackDist);
        if (scrollTop > pinEnd) {
           translateY = pinEnd - cardTop + stackPositionPx + itemStackDist;
        }
      }

      const nextTransform: TransformSnapshot = {
        translateY: translateY,
        scale: scale,
        rotation: rotationAmount ? index * rotationAmount * scaleProgress : 0,
        blur: (blurAmount && index < topCardIndex) ? (topCardIndex - index) * blurAmount : 0,
      };

      const previousTransform = lastTransformsRef.current.get(index);
      if (
        !previousTransform ||
        Math.abs(previousTransform.translateY - nextTransform.translateY) > 0.01 ||
        Math.abs(previousTransform.scale - nextTransform.scale) > 0.0001
      ) {
        card.style.transform = `translate3d(0, ${nextTransform.translateY.toFixed(3)}px, 0) scale(${nextTransform.scale.toFixed(5)}) rotate(${nextTransform.rotation.toFixed(3)}deg)`;
        
        if (blurAmount) {
          const b = nextTransform.blur;
          card.style.filter = b > 0.1 ? `blur(${b.toFixed(2)}px)` : "";
        }
        
        lastTransformsRef.current.set(index, nextTransform);
      }

      if (index === numCards - 1) {
        const isComplete = scrollTop >= pinEnd;
        if (isComplete !== stackCompletedRef.current) {
          stackCompletedRef.current = isComplete;
          if (isComplete) onStackComplete?.();
        }
      }
    }
  }, [
    blurAmount,
    calculateProgress,
    getScrollData,
    itemScale,
    itemStackDistance,
    onStackComplete,
    parseOffset,
    rotationAmount,
    scaleEndPosition,
    stackPosition,
    baseScale,
    smoothDuration,
  ]);

  const handleScroll = useCallback(() => {
    if (rafIdRef.current === null) {
      rafIdRef.current = requestAnimationFrame(updateCardTransforms);
    }
  }, [updateCardTransforms]);

  useLayoutEffect(() => {
    const root = rootRef.current;
    const scroller = scrollerRef.current;

    if (!root || (!useWindowScroll && !scroller)) {
      return;
    }

    cardsRef.current = Array.from(
      root.querySelectorAll(".scroll-stack-card"),
    ) as HTMLElement[];
    const transformCache = lastTransformsRef.current;
    
    const refreshOffsets = () => {
      const offsetBoundary = useWindowScroll ? null : root;

      cardOffsetsRef.current = cardsRef.current.map((card) =>
        getStaticOffset(card, offsetBoundary),
      );

      const endElement = root.querySelector(".scroll-stack-end") as HTMLElement | null;
      endOffsetRef.current = endElement
        ? getStaticOffset(endElement, offsetBoundary)
        : 0;
    };

    cardsRef.current.forEach((card, index) => {
      if (index < cardsRef.current.length - 1) {
        card.style.marginBottom = `${itemDistance}px`;
      }
      card.style.transformOrigin = "top center";
      card.style.backfaceVisibility = "hidden";
      card.style.willChange = "transform, filter";
      // Force hardware acceleration and prevent jitter
      card.style.transform = "translate3d(0,0,0)";
      card.style.webkitBackfaceVisibility = "hidden";
    });

    refreshOffsets();

    const scrollTarget = useWindowScroll ? window : scroller;
    scrollTarget?.addEventListener("scroll", handleScroll, { passive: true });

    const handleVisibilityChange = () => {
      isPageVisibleRef.current = document.visibilityState === "visible";
      if (isPageVisibleRef.current) {
        refreshOffsets();
        transformCache.clear();
        updateCardTransforms();
      }
    };

    isPageVisibleRef.current = document.visibilityState === "visible";

    const handleResize = () => {
      refreshOffsets();
      lastTransformsRef.current.clear();
      updateCardTransforms();
    };

    const resizeObserver = typeof ResizeObserver !== "undefined" 
      ? new ResizeObserver(() => {
          if (rafIdRef.current === null) {
            rafIdRef.current = requestAnimationFrame(handleResize);
          }
        })
      : null;

    if (resizeObserver) {
      resizeObserver.observe(root);
      cardsRef.current.forEach((card) => resizeObserver.observe(card));
    }

    if (useWindowScroll) {
      window.addEventListener("resize", handleResize, { passive: true });
    }
    document.addEventListener("visibilitychange", handleVisibilityChange);

    // Initial update
    const { scrollTop } = getScrollData();
    currentScrollRef.current = scrollTop;
    targetScrollRef.current = scrollTop;
    updateCardTransforms();

    return () => {
      scrollTarget?.removeEventListener("scroll", handleScroll);
      if (rafIdRef.current !== null) cancelAnimationFrame(rafIdRef.current);
      resizeObserver?.disconnect();
      if (useWindowScroll) {
        window.removeEventListener("resize", handleResize);
      }
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      transformCache.clear();
    };
  }, [
    getStaticOffset,
    handleScroll,
    itemDistance,
    updateCardTransforms,
    useWindowScroll,
    getScrollData,
  ]);

  if (useWindowScroll) {
    return (
      <div className={className} ref={rootRef}>
        <div
          className="scroll-stack-inner"
          style={{
            paddingTop: topPadding,
            paddingRight: sidePadding,
            paddingBottom: bottomPadding,
            paddingLeft: sidePadding,
            perspective: "1200px",
            WebkitPerspective: "1200px",
            transformStyle: "preserve-3d",
          }}
        >
          {children}
          <div className="scroll-stack-end w-full h-px" />
        </div>
      </div>
    );
  }

  return (
    <div
      className={`${className} relative w-full h-full overflow-y-auto overflow-x-visible`}
      ref={scrollerRef}
      style={{
        overscrollBehavior: "contain",
        WebkitOverflowScrolling: "touch",
        perspective: "1200px",
        WebkitPerspective: "1200px",
      }}
    >
      <div
        className="scroll-stack-inner"
        ref={rootRef}
        style={{
          paddingTop: topPadding,
          paddingRight: sidePadding,
          paddingBottom: bottomPadding,
          paddingLeft: sidePadding,
          transformStyle: "preserve-3d",
        }}
      >
        {children}
        <div className="scroll-stack-end w-full h-px" />
      </div>
    </div>
  );
}
