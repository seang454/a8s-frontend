"use client";

import Image from "next/image";
import { useState } from "react";
import { LocalizedText } from "@/components/LocalizedText";
import { useTheme } from "@/hooks/useTheme";
import { getPublicAssetUrl } from "@/lib/assets";
import {
  createGlassShadow,
  createGlassSurface,
  themeColors,
  withThemeOpacity,
} from "@/styles/colors";
import type { AboutPerson } from "@/types/about";
import { getInitials } from "./aboutPeopleUtils";

export function CircleAvatar({
  person,
  size,
  inView,
  index,
}: {
  person: AboutPerson;
  size: number;
  inView: boolean;
  index: number;
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const { theme } = useTheme();
  const initials = getInitials(person.name);
  const isLightTheme = theme === "light";

  return (
    <div
      className={`${inView ? "about-page-reveal is-visible" : "about-page-reveal"} grid justify-items-center gap-2.5`}
      style={{
        ["--about-reveal-delay" as string]: `${index * 80}ms`,
      }}
    >
      <div
        className="relative rounded-full p-1"
        style={{
          width: size,
          height: size,
          background: createGlassSurface({
            angle: 180,
            strongOpacity: 0.28,
            surfaceOpacity: 0.18,
            accent: "secondary",
            accentOpacity: 0.14,
          }),
          boxShadow: createGlassShadow(0.08),
        }}
      >
        <div
          className="relative w-full h-full rounded-full overflow-hidden"
          style={{
            background: createGlassSurface({
              angle: 180,
              strongOpacity: 0.98,
              surfaceOpacity: 0.92,
              accentOpacity: 0.04,
            }),
          }}
        >
          {person.imageSrc && !imageFailed ? (
            <Image
              className="object-cover"
              fill
              src={getPublicAssetUrl(person.imageSrc)}
              alt={person.name}
              sizes={`${size}px`}
              style={{
                objectPosition: person.imagePosition ?? "center",
                transform: `scale(${person.imageScale ?? 1})`,
              }}
              onError={() => setImageFailed(true)}
            />
          ) : (
            <div
              className="absolute inset-0 flex items-center justify-center weight-black"
              style={{
                color: isLightTheme ? themeColors.text : "#ffffff",
                fontFamily:
                  "var(--font-body-latin), Arial, Helvetica, sans-serif",
                fontSize: Math.max(16, size * 0.22),
                letterSpacing: "0.08em",
                background: `radial-gradient(circle at 50% 24%, ${person.accent} 0%, ${withThemeOpacity("surfaceStrong", isLightTheme ? 0.94 : 0.56)} 100%)`,
              }}
            >
              <span lang="en">{initials}</span>
            </div>
          )}
        </div>
      </div>

      <div className="text-center">
        <div
          className="text-content type-body-strong mb-0.5"
          style={{
            fontSize: 14,
          }}
        >
          <LocalizedText text={person.name} />
        </div>
        <div
          className="text-muted type-caption"
          style={{
            fontSize: 12,
          }}
        >
          <LocalizedText text={person.role} />
        </div>
      </div>
    </div>
  );
}
