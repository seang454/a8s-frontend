"use client";

import type { CSSProperties } from "react";
import type { LocalizedTextProps } from "@/types/components";

const TEXT_SEGMENT_PATTERN =
  /[\u1780-\u17ff]+|[A-Za-z0-9]+(?:[./:+#_-][A-Za-z0-9]+)*|[^A-Za-z0-9\u1780-\u17ff]+/g;
const KHMER_CHAR_PATTERN = /[\u1780-\u17ff]/;
const LATIN_TEXT_PATTERN = /[A-Za-z0-9]/;

type TextSegmentKind = "khmer" | "latin" | "neutral";

const KHMER_TEXT_STYLE: CSSProperties = {
  fontFamily: "var(--font-body-khmer), var(--font-poppins), Arial, Helvetica, sans-serif",
  fontWeight: "inherit",
  fontSize: "inherit",
  lineHeight: "inherit",
  letterSpacing: "inherit",
  textTransform: "inherit",
};

const LATIN_TEXT_STYLE: CSSProperties = {
  fontFamily: "var(--font-body-latin), Arial, Helvetica, sans-serif",
  fontWeight: "inherit",
  fontSize: "inherit",
  lineHeight: "inherit",
  letterSpacing: "inherit",
  textTransform: "inherit",
};

function getSegmentKind(segment: string): TextSegmentKind {
  const trimmedSegment = segment.trim();

  if (!trimmedSegment) {
    return "neutral";
  }

  if (KHMER_CHAR_PATTERN.test(trimmedSegment)) {
    return "khmer";
  }

  if (LATIN_TEXT_PATTERN.test(trimmedSegment)) {
    return "latin";
  }

  return "neutral";
}

function findNearestTextKind(
  segmentKinds: TextSegmentKind[],
  startIndex: number,
  direction: -1 | 1,
): TextSegmentKind | undefined {
  for (
    let index = startIndex;
    index >= 0 && index < segmentKinds.length;
    index += direction
  ) {
    const kind = segmentKinds[index];

    if (kind !== "neutral") {
      return kind;
    }
  }

  return undefined;
}

function getResolvedSegmentKind(
  segmentKinds: TextSegmentKind[],
  index: number,
): TextSegmentKind {
  const segmentKind = segmentKinds[index];

  if (segmentKind !== "neutral") {
    return segmentKind;
  }

  const previousKind = findNearestTextKind(segmentKinds, index - 1, -1);
  const nextKind = findNearestTextKind(segmentKinds, index + 1, 1);

  if (previousKind === "latin" || nextKind === "latin") {
    return "latin";
  }

  if (previousKind === "khmer" || nextKind === "khmer") {
    return "khmer";
  }

  return "neutral";
}

function getSegmentMeta(kind: TextSegmentKind): {
  lang?: "en" | "km";
  style?: CSSProperties;
} {
  if (kind === "khmer") {
    return {
      lang: "km",
      style: KHMER_TEXT_STYLE,
    };
  }

  if (kind === "latin") {
    return {
      lang: "en",
      style: LATIN_TEXT_STYLE,
    };
  }

  return {};
}

export function LocalizedText({ text }: LocalizedTextProps) {
  if (!text) {
    return null;
  }

  const segments = text.match(TEXT_SEGMENT_PATTERN) ?? [text];
  const segmentKinds = segments.map(getSegmentKind);

  return (
    <span>
      {segments.map((segment, index) => {
        const { lang, style } = getSegmentMeta(
          getResolvedSegmentKind(segmentKinds, index),
        );

        return (
          <span key={`${segment}-${index}`} lang={lang} style={style}>
            {segment}
          </span>
        );
      })}
    </span>
  );
}
