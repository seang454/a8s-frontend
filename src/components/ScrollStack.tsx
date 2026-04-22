"use client";

import { useCallback, useLayoutEffect, useRef } from "react";
import Lenis from "lenis";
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
  smoothDuration = 1.7,
  wheelMultiplier = 1,
  touchMultiplier = 1.08,
  syncTouchLerp = 0.04,
  onStackComplete,
}: ScrollStackProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const stackCompletedRef = useRef(false);
  const animationFrameRef = useRef<number | null>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const cardsRef = useRef<HTMLElement[]>([]);
  const cardOffsetsRef = useRef<number[]>([]);
  const endOffsetRef = useRef(0);
  const lastTransformsRef = useRef(new Map<number, TransformSnapshot>());
  const isUpdatingRef = useRef(false);
  const isPageVisibleRef = useRef(true);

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
    if (!cardsRef.current.length || isUpdatingRef.current) {
      return;
    }

    isUpdatingRef.current = true;

    const { scrollTop, containerHeight } = getScrollData();
    const stackPositionPx = parseOffset(stackPosition, containerHeight);
    const scaleEndPositionPx = parseOffset(scaleEndPosition, containerHeight);
    const endElementTop = endOffsetRef.current;

    cardsRef.current.forEach((card, index) => {
      const cardTop = cardOffsetsRef.current[index] ?? 0;
      const triggerStart = cardTop - stackPositionPx - itemStackDistance * index;
      const triggerEnd = cardTop - scaleEndPositionPx;
      const pinStart = triggerStart;
      const pinEnd = endElementTop - containerHeight / 2;

      const scaleProgress = calculateProgress(scrollTop, triggerStart, triggerEnd);
      const targetScale = baseScale + index * itemScale;
      const scale = 1 - scaleProgress * (1 - targetScale);
      const rotation = rotationAmount
        ? index * rotationAmount * scaleProgress
        : 0;

      let blur = 0;
      if (blurAmount) {
        let topCardIndex = 0;
        cardsRef.current.forEach((_, stackIndex) => {
          const stackCardTop = cardOffsetsRef.current[stackIndex] ?? 0;
          const stackTriggerStart =
            stackCardTop - stackPositionPx - itemStackDistance * stackIndex;

          if (scrollTop >= stackTriggerStart) {
            topCardIndex = stackIndex;
          }
        });

        if (index < topCardIndex) {
          blur = Math.max(0, (topCardIndex - index) * blurAmount);
        }
      }

      let translateY = 0;
      const isPinned = scrollTop >= pinStart && scrollTop <= pinEnd;

      if (isPinned) {
        translateY = scrollTop - cardTop + stackPositionPx + itemStackDistance * index;
      } else if (scrollTop > pinEnd) {
        translateY =
          pinEnd - cardTop + stackPositionPx + itemStackDistance * index;
      }

      const nextTransform: TransformSnapshot = {
        translateY: Math.round(translateY * 1000) / 1000,
        scale: Math.round(scale * 10_000) / 10_000,
        rotation: Math.round(rotation * 1000) / 1000,
        blur: Math.round(blur * 1000) / 1000,
      };

      const previousTransform = lastTransformsRef.current.get(index);
      const hasChanged =
        !previousTransform ||
        Math.abs(previousTransform.translateY - nextTransform.translateY) > 0.1 ||
        Math.abs(previousTransform.scale - nextTransform.scale) > 0.001 ||
        Math.abs(previousTransform.rotation - nextTransform.rotation) > 0.1 ||
        Math.abs(previousTransform.blur - nextTransform.blur) > 0.1;

      if (hasChanged) {
        card.style.transform = `translate3d(0, ${nextTransform.translateY}px, 0) scale(${nextTransform.scale}) rotate(${nextTransform.rotation}deg)`;
        card.style.filter =
          nextTransform.blur > 0 ? `blur(${nextTransform.blur}px)` : "";

        lastTransformsRef.current.set(index, nextTransform);
      }

      if (index === cardsRef.current.length - 1) {
        const visible = scrollTop >= pinStart && scrollTop <= pinEnd;

        if (visible && !stackCompletedRef.current) {
          stackCompletedRef.current = true;
          onStackComplete?.();
        } else if (!visible && stackCompletedRef.current) {
          stackCompletedRef.current = false;
        }
      }
    });

    isUpdatingRef.current = false;
  }, [
    baseScale,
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
  ]);

  const handleScroll = useCallback(() => {
    updateCardTransforms();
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
      card.style.webkitTransform = "translateZ(0)";
      card.style.transform = "translateZ(0)";
      card.style.perspective = "1000px";
      card.style.webkitPerspective = "1000px";
      card.style.willChange = "transform, filter";
    });

    refreshOffsets();

    const lenis = useWindowScroll
      ? new Lenis({
          duration: smoothDuration,
          easing: (t: number) => 1 - (1 - t) ** 5.8,
          smoothWheel: true,
          wheelMultiplier,
          touchMultiplier,
          syncTouch: true,
          syncTouchLerp,
        })
      : new Lenis({
          wrapper: scroller as HTMLElement,
          content: root.querySelector(".scroll-stack-inner") as HTMLElement,
          duration: smoothDuration,
          easing: (t: number) => 1 - (1 - t) ** 5.8,
          smoothWheel: true,
          wheelMultiplier,
          touchMultiplier,
          syncTouch: true,
          syncTouchLerp,
        });

    lenis.on("scroll", handleScroll);

    const startAnimationLoop = () => {
      if (animationFrameRef.current) {
        return;
      }

      const raf = (time: number) => {
        if (!isPageVisibleRef.current) {
          animationFrameRef.current = null;
          return;
        }

        lenis.raf(time);
        animationFrameRef.current = requestAnimationFrame(raf);
      };

      animationFrameRef.current = requestAnimationFrame(raf);
    };

    const stopAnimationLoop = () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }
    };

    const handleVisibilityChange = () => {
      isPageVisibleRef.current = document.visibilityState === "visible";

      if (isPageVisibleRef.current) {
        lenis.start();
        refreshOffsets();
        transformCache.clear();
        updateCardTransforms();
        startAnimationLoop();
        return;
      }

      lenis.stop();
      stopAnimationLoop();
    };

    lenisRef.current = lenis;
    isPageVisibleRef.current = document.visibilityState === "visible";

    if (isPageVisibleRef.current) {
      startAnimationLoop();
    } else {
      lenis.stop();
    }

    const handleResize = () => {
      refreshOffsets();
      lastTransformsRef.current.clear();
      updateCardTransforms();
    };
    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            handleResize();
          })
        : null;

    if (resizeObserver) {
      resizeObserver.observe(root);
      cardsRef.current.forEach((card) => {
        resizeObserver.observe(card);
      });
    }

    if (useWindowScroll) {
      window.addEventListener("resize", handleResize);
    }
    document.addEventListener("visibilitychange", handleVisibilityChange);

    updateCardTransforms();

    return () => {
      stopAnimationLoop();

      if (useWindowScroll) {
        window.removeEventListener("resize", handleResize);
      }

      document.removeEventListener("visibilitychange", handleVisibilityChange);
      resizeObserver?.disconnect();
      lenis.destroy();
      lenisRef.current = null;
      cardsRef.current = [];
      cardOffsetsRef.current = [];
      endOffsetRef.current = 0;
      transformCache.clear();
      stackCompletedRef.current = false;
      isUpdatingRef.current = false;
    };
  }, [
    getStaticOffset,
    handleScroll,
    itemDistance,
    smoothDuration,
    syncTouchLerp,
    touchMultiplier,
    updateCardTransforms,
    useWindowScroll,
    wheelMultiplier,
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
        }}
      >
        {children}
        <div className="scroll-stack-end w-full h-px" />
      </div>
    </div>
  );
}
