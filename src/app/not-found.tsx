import Link from "next/link";
import { GuideMascot } from "@/components/home";
import {
  notFoundOrbitDots,
  notFoundSignalNotes,
  primaryNotFoundLinks,
} from "@/data/notFoundData";

function NotFound() {
  return (
    <>

      <main className="not-found-cosmos">
          {notFoundSignalNotes.map((note) => (
          <span
            key={note.text}
            className="not-found-note"
            style={note.style}
            aria-hidden="true"
          >
            {note.text}
          </span>
        ))}

          {notFoundOrbitDots.map((dot, index) => (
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
            {primaryNotFoundLinks.map((link, index) => (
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

export default NotFound;
