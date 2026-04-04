import Link from "next/link";
import { GuideMascot } from "@/components/home";
import { GuideMascotStyles } from "@/components/GuideMascotStyles";

const primaryLinks = [
  { href: "/home", label: "Return Home" },
  { href: "/features/deployment-features", label: "Explore Features" },
];

const signalNotes = [
  {
    style: { top: "12%", left: "18%" },
    text: "Autonomous / A8S / lost-route / signal drift",
  },
  {
    style: { top: "18%", right: "14%" },
    text: "ERR-404 // page_not_found",
  },
  {
    style: { bottom: "18%", left: "22%" },
    text: "Last stable waypoint: /home",
  },
];

const orbitDots = [
  { top: "18%", left: "30%" },
  { top: "31%", right: "18%" },
  { top: "63%", left: "22%" },
  { top: "74%", right: "29%" },
  { top: "48%", left: "12%" },
];

export default function NotFound() {
  return (
    <>
      <GuideMascotStyles />
      <style>{`
        .not-found-cosmos {
          position: relative;
          min-height: 100vh;
          overflow: hidden;
          padding: clamp(32px, 5vw, 52px);
          background:
            radial-gradient(circle at 50% 36%, rgb(var(--brand-primary-rgb) / .16) 0%, transparent 26%),
            radial-gradient(circle at 22% 18%, rgb(var(--brand-secondary-rgb) / .08) 0%, transparent 28%),
            radial-gradient(circle at 80% 78%, rgb(var(--brand-primary-rgb) / .08) 0%, transparent 28%),
            linear-gradient(180deg, rgb(var(--app-background-rgb) / .98) 0%, var(--app-background) 100%);
          color: var(--app-text);
          isolation: isolate;
        }

        .not-found-cosmos::before,
        .not-found-cosmos::after {
          content: "";
          position: absolute;
          inset: 0;
          pointer-events: none;
        }

        .not-found-cosmos::before {
          background:
            linear-gradient(rgb(var(--app-text-rgb) / .04) 1px, transparent 1px),
            linear-gradient(90deg, rgb(var(--app-text-rgb) / .04) 1px, transparent 1px);
          background-size: clamp(44px, 4vw, 72px) clamp(44px, 4vw, 72px);
          mask-image: radial-gradient(circle at center, black 28%, transparent 88%);
          opacity: .45;
        }

        .not-found-cosmos::after {
          background:
            linear-gradient(135deg, transparent 46%, rgb(var(--app-text-rgb) / .05) 50%, transparent 54%);
          opacity: .3;
        }

        .not-found-note {
          position: absolute;
          max-width: 220px;
          color: rgb(var(--app-text-rgb) / .22);
          font-size: 10px;
          line-height: 1.7;
          letter-spacing: .18em;
          text-transform: uppercase;
          pointer-events: none;
          user-select: none;
        }

        .not-found-orbit-dot {
          position: absolute;
          width: 7px;
          height: 7px;
          border-radius: 999px;
          background: rgb(var(--app-text-rgb) / .8);
          box-shadow: 0 0 0 5px rgb(var(--app-surface-rgb) / .55);
          pointer-events: none;
        }

        .not-found-shell {
          position: relative;
          z-index: 1;
          min-height: calc(100vh - clamp(64px, 10vw, 104px));
          display: grid;
          place-items: center;
        }

        .not-found-stage {
          position: relative;
          width: min(100%, 1220px);
          display: grid;
          justify-items: center;
          text-align: center;
          gap: 22px;
          padding-block: clamp(8px, 2vw, 20px);
        }

        .not-found-orbit {
          position: absolute;
          left: 50%;
          top: 47%;
          border: 1px dashed rgb(var(--app-text-rgb) / .14);
          border-radius: 999px;
          transform: translate(-50%, -50%);
          pointer-events: none;
        }

        .not-found-orbit-1 {
          width: min(84vw, 900px);
          height: min(48vw, 520px);
          transform: translate(-50%, -50%) rotate(-14deg);
        }

        .not-found-orbit-2 {
          width: min(72vw, 760px);
          height: min(62vw, 620px);
          transform: translate(-50%, -50%) rotate(18deg);
        }

        .not-found-orbit-3 {
          width: min(56vw, 600px);
          height: min(28vw, 320px);
          transform: translate(-50%, -50%) rotate(7deg);
        }

        .not-found-code {
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: clamp(8px, 2vw, 28px);
          width: 100%;
          margin-top: clamp(18px, 5vw, 72px);
          padding: 0 12px;
        }

        .not-found-digit {
          position: relative;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          font-size: clamp(150px, 30vw, 420px);
          line-height: .82;
          letter-spacing: -.09em;
          font-weight: 900;
          color: rgb(var(--app-text-rgb) / .9);
          text-shadow:
            0 24px 80px rgb(var(--app-shadow-rgb) / .12),
            0 0 36px rgb(var(--app-text-rgb) / .08);
          user-select: none;
        }

        .not-found-digit::before {
          content: "";
          position: absolute;
          inset: 8% 10%;
          background:
            radial-gradient(circle at 50% 50%, rgb(255 255 255 / .55) 0%, transparent 46%),
            radial-gradient(circle at 30% 34%, rgb(var(--app-text-rgb) / .16) 0%, transparent 62%);
          filter: blur(24px);
          opacity: .5;
          pointer-events: none;
          mix-blend-mode: screen;
        }

        .not-found-centerpiece {
          position: relative;
          width: clamp(180px, 24vw, 286px);
          aspect-ratio: 1;
          display: grid;
          place-items: center;
          flex-shrink: 0;
        }

        .not-found-centerpiece::before {
          content: "";
          position: absolute;
          inset: 12%;
          border-radius: 50%;
          background:
            radial-gradient(circle, rgb(var(--app-surface-rgb) / .98) 0%, rgb(var(--app-surface-rgb) / .8) 38%, transparent 72%);
          box-shadow:
            inset 0 0 0 1px rgb(var(--app-text-rgb) / .06),
            0 16px 48px rgb(var(--app-shadow-rgb) / .08);
        }

        .not-found-centerpiece::after {
          content: "";
          position: absolute;
          inset: 0;
          border-radius: 50%;
          border: 1px solid rgb(var(--app-text-rgb) / .08);
          box-shadow:
            0 0 0 20px rgb(var(--app-surface-rgb) / .36),
            0 0 0 44px rgb(var(--app-surface-rgb) / .2);
        }

        .not-found-mascot-glow {
          position: absolute;
          inset: 18%;
          border-radius: 50%;
          background:
            radial-gradient(circle, rgb(var(--brand-primary-rgb) / .34) 0%, rgb(var(--brand-secondary-rgb) / .18) 34%, transparent 74%);
          filter: blur(18px);
        }

        .not-found-mascot.hero-avatar-shell {
          --avatar-shell-size: clamp(124px, 15vw, 170px);
          --avatar-orb-size: calc(var(--avatar-shell-size) * .72);
          --avatar-horn-width: calc(var(--avatar-shell-size) * .42);
          --avatar-horn-top: calc(var(--avatar-shell-size) * -.34);
          --avatar-horn-left: calc(var(--avatar-shell-size) * .18);
          --avatar-eye-top: calc(var(--avatar-shell-size) * .28);
          --avatar-eye-width: calc(var(--avatar-shell-size) * .16);
          --avatar-eye-height: calc(var(--avatar-shell-size) * .21);
          --avatar-eye-side: calc(var(--avatar-shell-size) * .18);
          --avatar-pupil-width: calc(var(--avatar-shell-size) * .068);
          --avatar-pupil-height: calc(var(--avatar-shell-size) * .09);
          position: relative;
          z-index: 2;
          pointer-events: none;
          cursor: default;
        }

        .not-found-mascot.hero-avatar-shell:focus-visible {
          outline: none;
        }

        .not-found-copy {
          display: grid;
          justify-items: center;
          gap: 12px;
          margin-top: clamp(-8px, -1vw, 0px);
        }

        .not-found-kicker {
          margin: 0;
          color: var(--app-text);
          font-size: clamp(24px, 3vw, 40px);
          line-height: 1.05;
          letter-spacing: -.05em;
          font-weight: 800;
        }

        .not-found-title {
          margin: 0;
          color: rgb(var(--app-text-rgb) / .78);
          font-size: clamp(15px, 2vw, 22px);
          line-height: 1.55;
          max-width: 640px;
        }

        .not-found-actions {
          display: flex;
          flex-wrap: wrap;
          justify-content: center;
          gap: 12px;
          margin-top: 6px;
        }

        .not-found-link {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-height: 48px;
          padding: 0 20px;
          border-radius: 999px;
          text-decoration: none;
          font-weight: 700;
          transition:
            transform .22s ease,
            box-shadow .22s ease,
            border-color .22s ease,
            background-color .22s ease;
        }

        .not-found-link:hover {
          transform: translateY(-2px);
        }

        .not-found-link-primary {
          color: white;
          background: linear-gradient(135deg, var(--primary) 0%, var(--secondary) 100%);
          box-shadow: 0 14px 34px rgb(var(--brand-primary-rgb) / .24);
        }

        .not-found-link-secondary {
          color: var(--app-text);
          background: rgb(var(--app-surface-rgb) / .82);
          border: 1px solid rgb(var(--app-text-rgb) / .08);
          box-shadow: 0 10px 28px rgb(var(--app-shadow-rgb) / .08);
        }

        html[data-theme="light"] .not-found-digit {
          color: rgb(17 24 39 / .92);
        }

        html[data-theme="light"] .not-found-centerpiece::before {
          box-shadow:
            inset 0 0 0 1px rgb(var(--app-text-rgb) / .06),
            0 18px 52px rgb(var(--brand-primary-rgb) / .08);
        }

        html[data-theme="dark"] .not-found-digit {
          color: rgb(255 255 255 / .9);
          text-shadow:
            0 24px 80px rgb(0 0 0 / .46),
            0 0 42px rgb(var(--brand-primary-rgb) / .08);
        }

        html[data-theme="dark"] .not-found-note {
          color: rgb(255 255 255 / .18);
        }

        html[data-theme="dark"] .not-found-orbit-dot {
          background: rgb(255 255 255 / .72);
          box-shadow: 0 0 0 5px rgb(255 255 255 / .05);
        }

        html[data-theme="dark"] .not-found-kicker {
          color: rgb(255 255 255 / .96);
        }

        html[data-theme="dark"] .not-found-title {
          color: rgb(255 255 255 / .64);
        }

        html[data-theme="dark"] .not-found-link-secondary {
          background: rgb(255 255 255 / .05);
          border-color: rgb(255 255 255 / .08);
          color: rgb(255 255 255 / .82);
        }

        @media (max-width: 980px) {
          .not-found-stage {
            gap: 18px;
          }

          .not-found-code {
            gap: 0;
          }

          .not-found-orbit-1 {
            width: min(98vw, 760px);
            height: min(62vw, 460px);
          }

          .not-found-orbit-2 {
            width: min(88vw, 640px);
            height: min(76vw, 560px);
          }

          .not-found-orbit-3 {
            width: min(70vw, 420px);
            height: min(38vw, 240px);
          }
        }

        @media (max-width: 860px) {
          .not-found-cosmos {
            padding: 26px 20px 40px;
          }

          .not-found-shell {
            min-height: calc(100vh - 66px);
          }

          .not-found-stage {
            width: min(100%, 760px);
            gap: 16px;
          }

          .not-found-code {
            margin-top: 12px;
          }

          .not-found-orbit {
            top: 44%;
          }

          .not-found-orbit-1 {
            width: min(108vw, 720px);
            height: min(72vw, 440px);
          }

          .not-found-orbit-2 {
            width: min(92vw, 580px);
            height: min(84vw, 520px);
          }

          .not-found-orbit-3 {
            width: min(78vw, 360px);
            height: min(42vw, 196px);
          }
        }

        @media (max-width: 720px) {
          .not-found-cosmos {
            padding: 24px 18px 36px;
          }

          .not-found-note {
            display: none;
          }

          .not-found-orbit-dot:nth-of-type(n + 4) {
            display: none;
          }

          .not-found-code {
            margin-top: 16px;
            flex-direction: column;
            gap: 4px;
          }

          .not-found-digit {
            font-size: clamp(122px, 36vw, 220px);
          }

          .not-found-centerpiece {
            order: 2;
            margin: -12px 0 4px;
          }

          .not-found-kicker {
            font-size: clamp(20px, 8vw, 30px);
          }

          .not-found-title {
            font-size: 15px;
            max-width: 34ch;
          }

          .not-found-link {
            width: 100%;
          }

          .not-found-actions {
            width: min(100%, 340px);
          }
        }

        @media (max-width: 560px) {
          .not-found-cosmos {
            padding: 20px 14px 28px;
          }

          .not-found-shell {
            min-height: calc(100vh - 48px);
          }

          .not-found-stage {
            gap: 14px;
          }

          .not-found-orbit {
            top: 39%;
          }

          .not-found-orbit-1 {
            width: min(124vw, 560px);
            height: min(84vw, 360px);
          }

          .not-found-orbit-2 {
            width: min(108vw, 460px);
            height: min(96vw, 420px);
          }

          .not-found-orbit-3 {
            width: min(84vw, 260px);
            height: min(32vw, 120px);
          }

          .not-found-code {
            margin-top: 6px;
            gap: 0;
            padding: 0;
          }

          .not-found-digit {
            font-size: clamp(104px, 32vw, 152px);
          }

          .not-found-centerpiece {
            width: clamp(148px, 42vw, 186px);
            margin: -10px 0 0;
          }

          .not-found-copy {
            gap: 10px;
            margin-top: -2px;
          }

          .not-found-title {
            max-width: 30ch;
            font-size: 14px;
            line-height: 1.6;
          }

          .not-found-link {
            min-height: 46px;
          }

          .not-found-actions {
            width: min(100%, 300px);
          }
        }

        @media (max-width: 420px) {
          .not-found-orbit-dot {
            display: none;
          }

          .not-found-digit {
            font-size: clamp(92px, 30vw, 128px);
          }

          .not-found-centerpiece {
            width: clamp(136px, 44vw, 164px);
          }

          .not-found-kicker {
            font-size: 28px;
          }

          .not-found-title {
            max-width: 26ch;
            font-size: 13px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .not-found-link {
            transition: none !important;
          }

          .not-found-link:hover {
            transform: none;
          }
        }
      `}</style>

      <main className="not-found-cosmos">
        {signalNotes.map((note) => (
          <span
            key={note.text}
            className="not-found-note"
            style={note.style}
            aria-hidden="true"
          >
            {note.text}
          </span>
        ))}

        {orbitDots.map((dot, index) => (
          <span
            key={`${dot.top}-${dot.left ?? dot.right}-${index}`}
            className="not-found-orbit-dot"
            style={dot}
            aria-hidden="true"
          />
        ))}

        <div className="not-found-shell">
          <section className="not-found-stage" aria-labelledby="not-found-title">
            <span className="not-found-orbit not-found-orbit-1" aria-hidden="true" />
            <span className="not-found-orbit not-found-orbit-2" aria-hidden="true" />
            <span className="not-found-orbit not-found-orbit-3" aria-hidden="true" />

            <div className="not-found-code" aria-hidden="true">
              <span className="not-found-digit">4</span>
              <span className="not-found-centerpiece">
                <span className="not-found-mascot-glow" />
                <GuideMascot className="not-found-mascot" />
              </span>
              <span className="not-found-digit">4</span>
            </div>

            <div className="not-found-copy">
              <h1 id="not-found-title" className="not-found-kicker">
                Oops. We drifted too far.
              </h1>
              <p className="not-found-title">
                No signal here. This route slipped out of orbit, but Autonomous
                A8S is still nearby. Jump back to a stable page and keep exploring.
              </p>
            </div>

            <div className="not-found-actions">
              {primaryLinks.map((link, index) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={
                    index === 0
                      ? "not-found-link not-found-link-primary"
                      : "not-found-link not-found-link-secondary"
                  }
                >
                  {link.label}
                </Link>
              ))}
            </div>
          </section>
        </div>
      </main>
    </>
  );
}
