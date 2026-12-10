"use client";

import { motion } from "framer-motion";

interface Props {
  step: number;
  total: number;
  stepTitle?: string;
}

export default function ProgressBar({ step, total, stepTitle }: Props) {
  const percentage = Math.min(100, Math.max(0, (step / total) * 100));

  return (
    <div className="w-full space-y-2">
      <div className="flex items-baseline justify-between gap-2 px-0.5">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground shrink-0">
            Step {step} of {total}
          </span>
          {stepTitle ? (
            <>
              <span className="text-muted-foreground/50" aria-hidden="true">
                ·
              </span>
              <span className="truncate text-xs font-medium text-foreground">
                {stepTitle}
              </span>
            </>
          ) : null}
        </div>
        <span className="text-xs font-semibold tabular-nums text-brand shrink-0">
          {Math.round(percentage)}%
        </span>
      </div>

      <div
        role="progressbar"
        aria-label={stepTitle ? `Step ${step} of ${total}: ${stepTitle}` : `Step ${step} of ${total}`}
        aria-valuenow={step}
        aria-valuemin={1}
        aria-valuemax={total}
        className="relative h-2 w-full overflow-hidden rounded-full bg-secondary"
      >
        <motion.div
          className="absolute inset-y-0 left-0 rounded-full bg-brand"
          initial={false}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 0.35, ease: [0.25, 0.1, 0.25, 1] }}
        />
      </div>
    </div>
  );
}
