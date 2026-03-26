"use client";

import Image from "next/image";
import { useState } from "react";
import type { LucideIcon } from "lucide-react";
import { LocalizedText } from "@/components/LocalizedText";
import { useViewportWidth } from "@/hooks/useViewportWidth";
import {
  brandColors,
  themeColors,
  withBrandOpacity,
  withThemeOpacity,
} from "@/styles/colors";
import { fontWeights, typography } from "@/styles/typography";
import type { AboutPerson } from "../../data/aboutData";

function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function CircleAvatar({ person, size }: { person: AboutPerson; size: number }) {
  const [imageFailed, setImageFailed] = useState(false);
  const initials = getInitials(person.name);

  return (
    <div
      style={{
        display: "grid",
        justifyItems: "center",
        gap: 10,
      }}
    >
      <div
        style={{
          position: "relative",
          width: size,
          height: size,
          borderRadius: "50%",
          padding: 4,
          background: `linear-gradient(180deg, ${withBrandOpacity("primary", 0.34)} 0%, ${withThemeOpacity("surfaceStrong", 0.18)} 38%, ${withBrandOpacity("secondary", 0.18)} 100%)`,
          boxShadow: `0 12px 28px ${withThemeOpacity("shadow", 0.08)}`,
        }}
      >
        <div
          style={{
            position: "relative",
            width: "100%",
            height: "100%",
            borderRadius: "50%",
            overflow: "hidden",
            background: `linear-gradient(180deg, ${withThemeOpacity("surfaceStrong", 0.98)} 0%, ${withThemeOpacity("surface", 0.92)} 100%)`,
          }}
        >
          {person.imageSrc && !imageFailed ? (
            <Image
              fill
              src={person.imageSrc}
              alt={person.name}
              sizes={`${size}px`}
              style={{ objectFit: "cover" }}
              onError={() => setImageFailed(true)}
            />
          ) : (
            <div
              style={{
                position: "absolute",
                inset: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#ffffff",
                fontFamily:
                  "var(--font-body-latin), Arial, Helvetica, sans-serif",
                fontSize: Math.max(16, size * 0.22),
                fontWeight: fontWeights.black,
                letterSpacing: "0.08em",
                background: `radial-gradient(circle at 50% 24%, ${person.accent} 0%, ${withThemeOpacity("surfaceStrong", 0.56)} 100%)`,
              }}
            >
              <span lang="en">{initials}</span>
            </div>
          )}
        </div>
      </div>

      <div style={{ textAlign: "center" }}>
        <div
          style={{
            color: themeColors.text,
            ...typography.bodyStrong,
            fontSize: 14,
            marginBottom: 2,
          }}
        >
          <LocalizedText text={person.name} />
        </div>
        <div
          style={{
            color: themeColors.textMuted,
            ...typography.caption,
            fontSize: 12,
          }}
        >
          <LocalizedText text={person.role} />
        </div>
      </div>
    </div>
  );
}

export function AboutPeopleSection({
  title,
  Icon,
  people,
  maxWidth,
  desktopColumns,
}: {
  title: string;
  Icon: LucideIcon;
  people: AboutPerson[];
  maxWidth: number;
  desktopColumns: number;
}) {
  const viewportWidth = useViewportWidth();
  const isTablet = viewportWidth < 1024;
  const isMobile = viewportWidth < 640;
  const avatarSize = isMobile ? 78 : isTablet ? 90 : 98;

  return (
    <section style={{ marginTop: isMobile ? 46 : 64 }}>
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          gap: 10,
          marginBottom: 22,
        }}
      >
        <Icon size={18} color={brandColors.primary} />
        <h2
          style={{
            margin: 0,
            color: brandColors.primary,
            ...typography.cardTitle,
          }}
        >
          <LocalizedText text={title} />
        </h2>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: isMobile
            ? "repeat(2, minmax(0, 1fr))"
            : `repeat(${desktopColumns}, minmax(0, 1fr))`,
          gap: isMobile ? 18 : 22,
          maxWidth,
          margin: "0 auto",
          justifyItems: "center",
        }}
      >
        {people.map((person) => (
          <CircleAvatar key={person.name} person={person} size={avatarSize} />
        ))}
      </div>
    </section>
  );
}
