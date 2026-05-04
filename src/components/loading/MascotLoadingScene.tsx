"use client";

import { LoaderCircle } from "lucide-react";
import { LocalizedText } from "@/components/LocalizedText";
import { GuideMascot } from "@/components/home";

type MascotLoadingTone = "default" | "dashboard" | "sign-out";

type MascotLoadingSceneProps = {
  className?: string;
  description?: string;
  status?: string;
  title?: string;
  tone?: MascotLoadingTone;
};

const defaultStatusByTone: Record<MascotLoadingTone, string> = {
  default: "Almost ready",
  dashboard: "Opening dashboard",
  "sign-out": "Signing out securely",
};

export function MascotLoadingScene({
  className,
  description,
  status,
  title = "Loading...",
  tone = "default",
}: MascotLoadingSceneProps) {
  const currentStatus = status ?? defaultStatusByTone[tone];

  return (
    <section
      data-tone={tone}
      className={
        className ? `mascot-loading-scene ${className}` : "mascot-loading-scene"
      }
      style={{
        width: "min(100%, 430px)",
        display: "grid",
        justifyItems: "center",
        gap: 15,
        textAlign: "center",
      }}
    >

      <div className="grid justify-items-center gap-1.5">
        <p className="mascot-loading-title type-body weight-medium m-0">
          <LocalizedText text={title} />
        </p>
        {description ? (
          <p className="mascot-loading-description type-body m-0">
            <LocalizedText text={description} />
          </p>
        ) : null}
      </div>

      <div className="mascot-loading-stage" aria-hidden="true">
        <span className="mascot-loading-halo" />
        <GuideMascot className="mascot-loading-avatar" />
        <span className="mascot-loading-hand mascot-loading-hand-left" />
        <span className="mascot-loading-hand mascot-loading-hand-right" />
        <span className="mascot-loading-phone">
          <span className="mascot-loading-phone-speaker" />
          <span className="mascot-loading-phone-screen">
            <LoaderCircle
              aria-hidden="true"
              className="mascot-loading-phone-spinner animate-spin"
              size={19}
              strokeWidth={2.25}
            />
            <span className="mascot-loading-phone-dots">
              <span />
              <span />
              <span />
            </span>
          </span>
          <span className="mascot-loading-phone-home" />
        </span>
      </div>

      {currentStatus ? (
        <div className="mascot-loading-status type-caption weight-bold">
          <LoaderCircle
            aria-hidden="true"
            className="animate-spin"
            size={15}
            strokeWidth={2.3}
          />
          <LocalizedText text={currentStatus} />
        </div>
      ) : null}
    </section>
  );
}
