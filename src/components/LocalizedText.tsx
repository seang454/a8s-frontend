"use client";

import type { CSSProperties } from "react";
import type { LocalizedTextProps } from "@/types/components";

const TEXT_SEGMENT_PATTERN =
  /[\u1780-\u17ff]+|[A-Za-z0-9]+(?:[./:+#_-][A-Za-z0-9]+)*|[^A-Za-z0-9\u1780-\u17ff]+/g;
const KHMER_CHAR_PATTERN = /[\u1780-\u17ff]/;
const LATIN_CHAR_PATTERN = /[A-Za-z]/;

function getSegmentMeta(segment: string): {
  lang?: "en" | "km";
  style?: CSSProperties;
} {
  const trimmedSegment = segment.trim();

  if (!trimmedSegment) {
    return {};
  }

  if (KHMER_CHAR_PATTERN.test(trimmedSegment)) {
    return {
      lang: "km",
      style: {
        fontFamily: "var(--font-body-khmer), var(--font-poppins), Arial, Helvetica, sans-serif",
        fontWeight: "inherit",
        fontSize: "inherit",
        lineHeight: "inherit",
        letterSpacing: "inherit",
        textTransform: "inherit",
      },
    };
  }

  if (LATIN_CHAR_PATTERN.test(trimmedSegment)) {
    return {
      lang: "en",
      style: {
        fontFamily: "var(--font-body-latin), Arial, Helvetica, sans-serif",
        fontWeight: "inherit",
        fontSize: "inherit",
        lineHeight: "inherit",
        letterSpacing: "inherit",
        textTransform: "inherit",
      },
    };
  }

  return {};
}

export function LocalizedText({ text }: LocalizedTextProps) {
  if (!text) {
    return null;
  }

  const segments = text.match(TEXT_SEGMENT_PATTERN) ?? [text];

  return (
    <span>
      {segments.map((segment, index) => {
        const { lang, style } = getSegmentMeta(segment);

        return (
          <span key={`${segment}-${index}`} lang={lang} style={style}>
            {segment}
          </span>
        );
      })}
    </span>
  );
}
