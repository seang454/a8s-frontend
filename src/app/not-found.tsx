import Link from "next/link";

export default function NotFound() {
  return (
    <main
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        padding: "120px 24px 64px",
        background:
          "linear-gradient(180deg, var(--app-background) 0%, rgb(var(--brand-primary-rgb) / 0.04) 28%, var(--app-background) 100%)",
        color: "var(--app-text)",
      }}
    >
      <section
        style={{
          width: "min(100%, 760px)",
          padding: "32px",
          borderRadius: "32px",
          border: "1px solid rgb(var(--app-text-rgb) / 0.08)",
          background:
            "linear-gradient(145deg, rgb(var(--app-surface-strong-rgb) / 0.92) 0%, rgb(var(--app-surface-rgb) / 0.84) 100%)",
          boxShadow: "0 18px 36px rgb(var(--app-shadow-rgb) / 0.08)",
          textAlign: "center",
        }}
      >
        <p
          style={{
            margin: 0,
            color: "var(--primary)",
            fontSize: 13,
            fontWeight: 700,
            letterSpacing: "0.12em",
            textTransform: "uppercase",
          }}
        >
          404
        </p>
        <h1
          style={{
            margin: "14px 0 0",
            fontSize: "clamp(36px, 7vw, 62px)",
            lineHeight: 1.02,
            letterSpacing: "-0.05em",
          }}
        >
          Page not found
        </h1>
        <p
          style={{
            margin: "18px auto 0",
            maxWidth: 560,
            color: "var(--app-text-muted)",
            fontSize: 17,
            lineHeight: 1.72,
          }}
        >
          The page you were looking for does not exist or may have moved. Try one
          of the main routes below to keep exploring Autonomous A8S.
        </p>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "center",
            gap: 12,
            marginTop: 28,
          }}
        >
          {[
            { href: "/home", label: "Go Home" },
            { href: "/features/deployment-features", label: "Deployment Features" },
            { href: "/about", label: "About" },
            { href: "/contact", label: "Contact" },
          ].map((link) => (
            <Link
              key={link.href}
              href={link.href}
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                minHeight: 46,
                padding: "0 18px",
                borderRadius: 999,
                border: "1px solid rgb(var(--brand-primary-rgb) / 0.16)",
                background:
                  "linear-gradient(135deg, rgb(var(--brand-primary-rgb) / 0.14) 0%, rgb(var(--brand-secondary-rgb) / 0.08) 100%)",
                color: "var(--app-text)",
                textDecoration: "none",
                fontWeight: 700,
              }}
            >
              {link.label}
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
