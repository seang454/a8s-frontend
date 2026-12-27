"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

type TerminalOutputs = Record<number, string[]>;

export type TerminalProps = {
  commands: string[];
  outputs?: TerminalOutputs;
  username?: string;
  className?: string;
  typingSpeed?: number;
  delayBetweenCommands?: number;
  initialDelay?: number;
  enableSound?: boolean;
  title?: string;
  style?: CSSProperties;
};

type CommandToken = {
  text: string;
  kind: "command" | "flag" | "path" | "package" | "default";
};

function tokenizeCommand(command: string): CommandToken[] {
  const parts = command.split(/(\s+)/);
  let seenCommand = false;

  return parts.map((part) => {
    if (/^\s+$/.test(part)) return { text: part, kind: "default" };
    if (!seenCommand) {
      seenCommand = true;
      return { text: part, kind: "command" };
    }
    if (part.startsWith("-")) return { text: part, kind: "flag" };
    if (part.includes("/") || part.startsWith(".")) return { text: part, kind: "path" };
    if (part.includes("@") || part.includes(":")) return { text: part, kind: "package" };
    return { text: part, kind: "default" };
  });
}

function BashCommand({ command }: { command: string }) {
  const { t } = useDashboardI18n();
  return (
    <>
      {tokenizeCommand(command).map((token, index) => {
        const className =
          token.kind === "command"
            ? "text-emerald-300"
            : token.kind === "flag"
              ? "text-sky-300"
              : token.kind === "path"
                ? "text-amber-200"
                : token.kind === "package"
                  ? "text-primary"
                  : "text-slate-100";

        return (
          <span className={className} key={`${token.text}-${index}`}>
            {t(token.text)}
          </span>
        );
      })}
    </>
  );
}

function useInViewport<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [isInView, setIsInView] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) setIsInView(true);
      },
      { threshold: 0.24 },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return [ref, isInView] as const;
}

export function Terminal({
  commands,
  outputs = {},
  username = "user",
  className = "",
  typingSpeed = 50,
  delayBetweenCommands = 800,
  initialDelay = 500,
  enableSound = false,
  title = "terminal",
  style,
}: TerminalProps) {
  const { t } = useDashboardI18n();
  const [rootRef, isInView] = useInViewport<HTMLDivElement>();
  const scrollRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [hasStarted, setHasStarted] = useState(false);
  const [commandIndex, setCommandIndex] = useState(0);
  const [typedCommand, setTypedCommand] = useState("");
  const [visibleOutputCount, setVisibleOutputCount] = useState(0);

  const safeCommands = useMemo(() => commands.filter(Boolean), [commands]);

  useEffect(() => {
    if (!enableSound || audioRef.current) return;
    audioRef.current = new Audio("/sounds/sound.ogg");
    audioRef.current.volume = 0.14;
  }, [enableSound]);

  useEffect(() => {
    if (!isInView || hasStarted) return;
    const timeoutId = window.setTimeout(() => setHasStarted(true), initialDelay);
    return () => window.clearTimeout(timeoutId);
  }, [hasStarted, initialDelay, isInView]);

  useEffect(() => {
    if (!hasStarted || commandIndex >= safeCommands.length) return;

    const command = safeCommands[commandIndex] || "";
    const commandOutputs = outputs[commandIndex] || [];

    if (typedCommand.length < command.length) {
      const timeoutId = window.setTimeout(() => {
        setTypedCommand(command.slice(0, typedCommand.length + 1));
        if (audioRef.current) {
          audioRef.current.currentTime = 0;
          void audioRef.current.play().catch(() => undefined);
        }
      }, typingSpeed);

      return () => window.clearTimeout(timeoutId);
    }

    if (visibleOutputCount < commandOutputs.length) {
      const timeoutId = window.setTimeout(() => {
        setVisibleOutputCount((count) => count + 1);
      }, 120);

      return () => window.clearTimeout(timeoutId);
    }

    const timeoutId = window.setTimeout(() => {
      setCommandIndex((index) => index + 1);
      setTypedCommand("");
      setVisibleOutputCount(0);
    }, delayBetweenCommands);

    return () => window.clearTimeout(timeoutId);
  }, [
    commandIndex,
    delayBetweenCommands,
    hasStarted,
    outputs,
    safeCommands,
    typedCommand,
    typingSpeed,
    visibleOutputCount,
  ]);

  useEffect(() => {
    const node = scrollRef.current;
    if (!node) return;
    node.scrollTo({ top: node.scrollHeight, behavior: "smooth" });
  }, [commandIndex, typedCommand, visibleOutputCount]);

  const completedCommandIndexes = safeCommands
    .map((_, index) => index)
    .filter((index) => index < commandIndex);
  const currentOutputs = outputs[commandIndex] || [];

  return (
    <div
      className={`overflow-hidden border border-white/10 bg-[#1F2937] text-slate-200 shadow-2xl ${className}`}
      ref={rootRef}
      style={style}
    >
      <div className="flex items-center justify-between gap-3 border-b border-white/10 bg-white/[0.035] px-4 py-3">
        <div className="flex items-center gap-2" aria-hidden="true">
          <span className="h-3 w-3 rounded-full bg-[#ff5f57]" />
          <span className="h-3 w-3 rounded-full bg-[#ffbd2f]" />
          <span className="h-3 w-3 rounded-full bg-[#28c840]" />
        </div>
        <div className="truncate text-base font-semibold uppercase tracking-[0.16em] text-slate-400">
          {t(title)}
        </div>
      </div>

      <div
        className="relative h-[288px] overflow-y-auto overflow-x-auto px-4 py-4 font-mono text-base leading-6 sm:text-base"
        ref={scrollRef}
      >
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-12 bg-gradient-to-b from-primary/15 to-transparent"
          aria-hidden="true"
        />

        <div className="relative z-1 min-w-max">
          {completedCommandIndexes.map((index) => (
            <div key={`command-${index}`}>
              <div>
                <span className="text-primary">{username}</span>
                <span className="text-slate-500">@a8s</span>
                <span className="text-slate-500">:~$ </span>
                <BashCommand command={safeCommands[index] || ""} />
              </div>
              {(outputs[index] || []).map((line, lineIndex) => (
                <div className="text-slate-400" key={`${index}-${line}-${lineIndex}`}>
                  {line}
                </div>
              ))}
            </div>
          ))}

          {commandIndex < safeCommands.length ? (
            <div>
              <div>
                <span className="text-primary">{username}</span>
                <span className="text-slate-500">@a8s</span>
                <span className="text-slate-500">:~$ </span>
                <BashCommand command={typedCommand} />
                <span className="ml-0.5 inline-block h-4 w-2 translate-y-0.5 animate-pulse bg-primary" />
              </div>
              {currentOutputs.slice(0, visibleOutputCount).map((line, index) => (
                <div className="text-slate-400" key={`${line}-${index}`}>
                  {line}
                </div>
              ))}
            </div>
          ) : (
            <div>
              <span className="text-primary">{username}</span>
              <span className="text-slate-500">@a8s</span>
              <span className="text-slate-500">:~$ </span>
              <span className="ml-0.5 inline-block h-4 w-2 translate-y-0.5 animate-pulse bg-primary" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
