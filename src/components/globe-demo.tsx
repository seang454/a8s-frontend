"use client";

import React, { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { motion, useReducedMotion } from "motion/react";
import dynamic from "next/dynamic";
import { ArrowRight, BookOpen, Zap } from "lucide-react";
import { LocalizedText } from "@/components/LocalizedText";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { useHomeI18n } from "@/hooks/useHomeI18n";
import { useTheme } from "@/hooks/useTheme";
import { signInWithKeycloak } from "@/lib/auth-client";
import {
  setAuthUiErrorBanner,
  setAuthUiFlowStatus,
  setAuthUiPostLoginSyncStatus,
  setAuthUiRedirectTo,
} from "@/store/slices/auth-ui-slice";
import type { GlobeConfig } from "@/components/ui/globe";

const World = dynamic(() => import("@/components/ui/globe").then((m) => m.World), {
  ssr: false,
});

const RAW_SAMPLE_ARCS = [
  { order: 1, startLat: -19.885592, startLng: -43.951191, endLat: -22.9068, endLng: -43.1729, arcAlt: 0.1 },
  { order: 1, startLat: 28.6139, startLng: 77.209, endLat: 3.139, endLng: 101.6869, arcAlt: 0.2 },
  { order: 1, startLat: -19.885592, startLng: -43.951191, endLat: -1.303396, endLng: 36.852443, arcAlt: 0.5 },
  { order: 2, startLat: 1.3521, startLng: 103.8198, endLat: 35.6762, endLng: 139.6503, arcAlt: 0.2 },
  { order: 2, startLat: 51.5072, startLng: -0.1276, endLat: 3.139, endLng: 101.6869, arcAlt: 0.3 },
  { order: 2, startLat: -15.785493, startLng: -47.909029, endLat: 36.162809, endLng: -115.119411, arcAlt: 0.3 },
  { order: 3, startLat: -33.8688, startLng: 151.2093, endLat: 22.3193, endLng: 114.1694, arcAlt: 0.3 },
  { order: 3, startLat: 21.3099, startLng: -157.8581, endLat: 40.7128, endLng: -74.006, arcAlt: 0.3 },
  { order: 3, startLat: -6.2088, startLng: 106.8456, endLat: 51.5072, endLng: -0.1276, arcAlt: 0.3 },
  { order: 4, startLat: 11.986597, startLng: 8.571831, endLat: -15.595412, endLng: -56.05918, arcAlt: 0.5 },
  { order: 4, startLat: -34.6037, startLng: -58.3816, endLat: 22.3193, endLng: 114.1694, arcAlt: 0.7 },
  { order: 4, startLat: 51.5072, startLng: -0.1276, endLat: 48.8566, endLng: -2.3522, arcAlt: 0.1 },
  { order: 5, startLat: 14.5995, startLng: 120.9842, endLat: 51.5072, endLng: -0.1276, arcAlt: 0.3 },
  { order: 5, startLat: 1.3521, startLng: 103.8198, endLat: -33.8688, endLng: 151.2093, arcAlt: 0.2 },
  { order: 5, startLat: 34.0522, startLng: -118.2437, endLat: 48.8566, endLng: -2.3522, arcAlt: 0.2 },
  { order: 6, startLat: -15.432563, startLng: 28.315853, endLat: 1.094136, endLng: -63.34546, arcAlt: 0.7 },
  { order: 6, startLat: 37.5665, startLng: 126.978, endLat: 35.6762, endLng: 139.6503, arcAlt: 0.1 },
  { order: 6, startLat: 22.3193, startLng: 114.1694, endLat: 51.5072, endLng: -0.1276, arcAlt: 0.3 },
  { order: 7, startLat: -19.885592, startLng: -43.951191, endLat: -15.595412, endLng: -56.05918, arcAlt: 0.1 },
  { order: 7, startLat: 48.8566, startLng: -2.3522, endLat: 52.52, endLng: 13.405, arcAlt: 0.1 },
  { order: 7, startLat: 52.52, startLng: 13.405, endLat: 34.0522, endLng: -118.2437, arcAlt: 0.2 },
  { order: 8, startLat: -8.833221, startLng: 13.264837, endLat: -33.936138, endLng: 18.436529, arcAlt: 0.2 },
  { order: 8, startLat: 49.2827, startLng: -123.1207, endLat: 52.3676, endLng: 4.9041, arcAlt: 0.2 },
  { order: 8, startLat: 1.3521, startLng: 103.8198, endLat: 40.7128, endLng: -74.006, arcAlt: 0.5 },
  { order: 9, startLat: 51.5072, startLng: -0.1276, endLat: 34.0522, endLng: -118.2437, arcAlt: 0.2 },
  { order: 9, startLat: 22.3193, startLng: 114.1694, endLat: -22.9068, endLng: -43.1729, arcAlt: 0.7 },
  { order: 9, startLat: 1.3521, startLng: 103.8198, endLat: -34.6037, endLng: -58.3816, arcAlt: 0.5 },
  { order: 10, startLat: -22.9068, startLng: -43.1729, endLat: 28.6139, endLng: 77.209, arcAlt: 0.7 },
  { order: 10, startLat: 34.0522, startLng: -118.2437, endLat: 31.2304, endLng: 121.4737, arcAlt: 0.3 },
  { order: 10, startLat: -6.2088, startLng: 106.8456, endLat: 52.3676, endLng: 4.9041, arcAlt: 0.3 },
  { order: 11, startLat: 41.9028, startLng: 12.4964, endLat: 34.0522, endLng: -118.2437, arcAlt: 0.2 },
  { order: 11, startLat: -6.2088, startLng: 106.8456, endLat: 31.2304, endLng: 121.4737, arcAlt: 0.2 },
  { order: 11, startLat: 22.3193, startLng: 114.1694, endLat: 1.3521, endLng: 103.8198, arcAlt: 0.2 },
  { order: 12, startLat: 34.0522, startLng: -118.2437, endLat: 37.7749, endLng: -122.4194, arcAlt: 0.1 },
  { order: 12, startLat: 35.6762, startLng: 139.6503, endLat: 22.3193, endLng: 114.1694, arcAlt: 0.2 },
  { order: 12, startLat: 22.3193, startLng: 114.1694, endLat: 34.0522, endLng: -118.2437, arcAlt: 0.3 },
  { order: 13, startLat: 52.52, startLng: 13.405, endLat: 22.3193, endLng: 114.1694, arcAlt: 0.3 },
  { order: 13, startLat: 11.986597, startLng: 8.571831, endLat: 35.6762, endLng: 139.6503, arcAlt: 0.3 },
  { order: 13, startLat: -22.9068, startLng: -43.1729, endLat: -34.6037, endLng: -58.3816, arcAlt: 0.1 },
  { order: 14, startLat: -33.936138, startLng: 18.436529, endLat: 21.395643, endLng: 39.883798, arcAlt: 0.3 },
] as const;

const ARCTIC_ARC_COLORS = ["#5f7f98", "#2e4f6b", "#a9bdc9"] as const;

export default function GlobeDemo() {
  const { messages } = useHomeI18n();
  const { theme } = useTheme();
  const dispatch = useAppDispatch();
  const prefersReducedMotion = useReducedMotion();
  const [isAuthActionPending, startAuthTransition] = useTransition();
  const sectionRef = useRef<HTMLElement | null>(null);
  const [isGlobeVisible, setIsGlobeVisible] = useState(true);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsGlobeVisible(entry.isIntersecting);
      },
      { rootMargin: "160px 0px", threshold: 0.01 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const isDark = theme === "dark";

  const globeConfig = useMemo<GlobeConfig>(
    () => ({
      pointSize: 4,
      globeColor: isDark ? "#142a40" : "#1b3751",
      showAtmosphere: true,
      atmosphereColor: isDark ? "#a9bdc9" : "#e8eff3",
      atmosphereAltitude: 0.14,
      emissive: isDark ? "#1b3751" : "#203d57",
      emissiveIntensity: 0.16,
      shininess: 0.9,
      polygonColor: "rgba(232,239,243,0.82)",
      ambientLight: "#a9bdc9",
      directionalLeftLight: "#ffffff",
      directionalTopLight: "#ffffff",
      pointLight: "#ffffff",
      arcTime: 1000,
      arcLength: 0.9,
      rings: 1,
      maxRings: 3,
      initialPosition: { lat: 22.3193, lng: 114.1694 },
      autoRotate: !prefersReducedMotion,
      autoRotateSpeed: 0.5,
    }),
    [isDark, prefersReducedMotion],
  );

  const sampleArcs = useMemo(
    () =>
      RAW_SAMPLE_ARCS.map((arc, index) => ({
        ...arc,
        color: ARCTIC_ARC_COLORS[index % ARCTIC_ARC_COLORS.length],
      })),
    [],
  );

  const handleGetStarted = () => {
    startAuthTransition(async () => {
      const callbackURL = "/dashboard";
      dispatch(setAuthUiRedirectTo(callbackURL));
      dispatch(setAuthUiErrorBanner(null));
      dispatch(setAuthUiPostLoginSyncStatus("idle"));
      dispatch(setAuthUiFlowStatus("signing-in"));
      await signInWithKeycloak(callbackURL);
    });
  };

  const handleViewDocs = () => {
    window.open("https://doc.seang.shop/", "_blank", "noopener,noreferrer");
  };

  const headlineWords = messages.hero.headline;

  return (
    <section
      id="about"
      ref={sectionRef}
      className="relative flex w-full min-h-[46rem] sm:min-h-[54rem] md:min-h-[60rem] items-center justify-center bg-transparent pt-24 pb-12 scroll-mt-24"
    >
      {/* Full-bleed transparent 3D Globe — zero box container, pure CSS alpha edge fade */}
      <div
        className="absolute inset-0 z-10 h-full w-full"
        style={{
          WebkitMaskImage:
            "linear-gradient(to bottom, black 0%, black 82%, transparent 100%)",
          maskImage:
            "linear-gradient(to bottom, black 0%, black 82%, transparent 100%)",
        }}
      >
        <World data={sampleArcs} globeConfig={globeConfig} active={isGlobeVisible} />
      </div>

      {/* Hero text & buttons emerging directly over the large 3D globe */}
      <motion.div
        initial={
          prefersReducedMotion
            ? { opacity: 1, y: 0, scale: 1 }
            : { opacity: 0, y: 28, scale: 0.96 }
        }
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{
          duration: prefersReducedMotion ? 0 : 0.95,
          ease: [0.22, 1, 0.36, 1],
        }}
        className="pointer-events-none relative z-20 mx-auto flex max-w-4xl flex-col items-center px-6 py-12 text-center"
      >
        <div className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-white/25 bg-[#0f2438]/55 backdrop-blur-md px-4 py-1.5 text-xs md:text-sm font-semibold text-[#e8eff3] mb-5 shadow-[0_4px_16px_rgba(0,0,0,0.28)]">
          <Zap size={13} className="fill-current text-[#a9bdc9]" />
          <LocalizedText text={messages.hero.badge} />
        </div>

        <h1 className="text-center text-4xl sm:text-5xl md:text-7xl font-extrabold tracking-tight text-white drop-shadow-[0_4px_20px_rgba(4,12,24,0.75)]">
          {headlineWords.map((word, index) => {
            const isFinalWord = index === headlineWords.length - 1;
            return (
              <React.Fragment key={word}>
                {index > 0 ? " " : null}
                <span
                  className={
                    isFinalWord
                      ? "bg-[linear-gradient(135deg,#e8eff3_0%,#7dd3fc_50%,#a9bdc9_100%)] bg-clip-text text-transparent"
                      : undefined
                  }
                >
                  <LocalizedText text={word} />
                  .
                </span>
              </React.Fragment>
            );
          })}
        </h1>

        <p className="text-center text-sm sm:text-base md:text-lg font-medium text-[#e8eff3]/92 max-w-xl mt-4 mx-auto leading-relaxed drop-shadow-[0_2px_12px_rgba(4,12,24,0.85)]">
          <strong className="font-bold text-white" lang="en">
            A8S
          </strong>{" "}
          <LocalizedText text={messages.hero.descriptionAfterBrand} />
        </p>

        <div className="pointer-events-auto mt-7 flex flex-wrap items-center justify-center gap-3.5">
          <button
            type="button"
            onClick={handleGetStarted}
            disabled={isAuthActionPending}
            className="inline-flex items-center justify-center gap-2 rounded-full border border-white/25 bg-[linear-gradient(135deg,#294964_0%,#1b3751_100%)] px-7 py-3 text-sm md:text-base font-bold text-white shadow-[0_10px_28px_rgba(0,0,0,0.42)] transition-all duration-200 hover:-translate-y-0.5 hover:brightness-110 disabled:opacity-75 cursor-pointer"
          >
            <LocalizedText text={messages.hero.getStarted} />
            <ArrowRight size={16} />
          </button>

          <button
            type="button"
            onClick={handleViewDocs}
            className="inline-flex items-center justify-center gap-2 rounded-full border border-white/40 bg-white/95 backdrop-blur-md px-6 py-3 text-sm md:text-base font-semibold text-[#203d57] shadow-[0_8px_24px_rgba(0,0,0,0.28)] transition-colors duration-200 hover:bg-white cursor-pointer"
          >
            <BookOpen size={16} />
            <LocalizedText text={messages.hero.viewDocs} />
          </button>
        </div>
      </motion.div>
    </section>
  );
}
