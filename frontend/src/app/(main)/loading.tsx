import { Logo, LogoIcon } from "@/components/layout/logo";

export default function Loading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-dvh w-full flex-col items-center justify-center bg-background px-6"
    >
      <div className="flex flex-col items-center gap-6">
        <div className="relative flex size-16 items-center justify-center">
          <div className="absolute inset-0 rounded-full border-2 border-border border-t-primary motion-safe:animate-spin" />
          <LogoIcon className="size-7" />
        </div>
        <div className="flex flex-col items-center gap-2">
          <Logo />
          <span className="text-xs font-medium tracking-widest text-muted-foreground uppercase">
            Loading workspace…
          </span>
        </div>
      </div>
    </div>
  );
}
