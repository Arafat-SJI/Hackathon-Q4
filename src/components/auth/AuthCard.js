import Icon from "@/components/ui/Icon";

/** Centered single card used by Forgot password and Set new password. */
export default function AuthCard({ icon, title, children }) {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-gutter-md">
      <div className="w-full max-w-md bg-light-surface/90 backdrop-blur-md border border-light-outline rounded-lg p-gutter-lg lg:p-gutter-xl shadow-sm flex flex-col gap-gutter-lg">
        <div className="flex items-center gap-gutter-sm">
          <span className="w-9 h-9 rounded bg-gradient-to-br from-primary via-cyan-accent to-accent text-on-primary flex items-center justify-center">
            <Icon name={icon} className="w-5 h-5" />
          </span>
          <div>
            <h1 className="font-headline text-headline-md text-light-on-surface">{title}</h1>
            <p className="text-caption text-light-on-surface-subtle">Clinic Decision Memory</p>
          </div>
        </div>
        {children}
      </div>
    </main>
  );
}
