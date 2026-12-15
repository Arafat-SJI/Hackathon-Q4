import "@fontsource-variable/inter";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";

export const metadata = {
  title: "Clinic Decision Memory",
  description: "A decision-support and memory aid for clinicians.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="flex min-h-dvh flex-col bg-light-background font-body text-light-on-background antialiased">
        {children}
        {/* The one disclaimer on every page. Pages must not repeat this text. */}
        <footer className="px-gutter-lg py-gutter-md border-t border-light-outline bg-light-surface/70 text-caption text-light-on-surface-subtle text-center">
          Clinic Decision Memory is a decision-support and memory aid only. It
          does not diagnose, prescribe, or replace clinical judgment.
        </footer>
      </body>
    </html>
  );
}
