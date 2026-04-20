"use client";

import { useRef } from "react";
import ScrollStack, { ScrollStackItem } from "@/components/ScrollStack";
import { useAboutI18n } from "@/hooks/useAboutI18n";
import { useInView } from "@/hooks/useInView";
import { useLocale } from "@/hooks/useLocale";
import { useViewportWidth } from "@/hooks/useViewportWidth";
import { StoryPanel } from "./AboutStoryPanel";

export function AboutStorySection() {
  const { about } = useAboutI18n();
  const { locale } = useLocale();
  const viewportWidth = useViewportWidth();
  const isPhone = viewportWidth < 560;
  const useStack = viewportWidth >= 1200;
  const compact = viewportWidth < 1200;
  const sectionRef = useRef<HTMLDivElement>(null);
  const inView = useInView(sectionRef, 0.14);

  return (
    <div
      className="grid"
      ref={sectionRef}
      style={{
        marginTop: isPhone ? 44 : compact ? 52 : 72,
        gap: isPhone ? 20 : compact ? 24 : 30,
      }}
    >
      {useStack ? (
        <ScrollStack
          key={`about-story-stack-${locale}`}
          className="about-story-scroll-stack"
          useWindowScroll
          itemDistance={168}
          itemScale={0.018}
          itemStackDistance={34}
          stackPosition="20%"
          scaleEndPosition="9%"
          baseScale={0.978}
          rotationAmount={0.025}
          blurAmount={0.025}
          smoothDuration={0.82}
          wheelMultiplier={1.18}
          touchMultiplier={1.18}
          syncTouchLerp={0.18}
          topPadding="0px"
          bottomPadding="68vh"
        >
          {about.storyCards.map((card, index) => (
            <ScrollStackItem
              key={card.title}
              itemClassName="about-story-stack-item"
              itemStyle={{ zIndex: index + 1 }}
            >
              <StoryPanel
                card={card}
                compact={false}
                isPhone={false}
                inView={inView}
                index={index}
              />
            </ScrollStackItem>
          ))}
        </ScrollStack>
      ) : (
        <>
          {about.storyCards.map((card, index) => (
            <StoryPanel
              key={card.title}
              card={card}
              compact={compact}
              isPhone={isPhone}
              inView={inView}
              index={index}
            />
          ))}
        </>
      )}
    </div>
  );
}
