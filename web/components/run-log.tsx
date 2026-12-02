"use client";

import {
  CaretDown,
  CircleNotch,
  Copy,
  Database,
  MagnifyingGlass,
  NavigationArrow,
  PenNib,
  WarningCircle,
} from "@phosphor-icons/react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { formatMs } from "@/lib/format";
import { filterChips, INTENT_LABELS } from "@/lib/run";
import type { Step } from "@/lib/types";

type Phase = "understanding" | "querying" | "writing" | null;

const PHASE_LABEL: Record<Exclude<Phase, null>, string> = {
  understanding: "Reading the question",
  querying: "Running the query",
  writing: "Writing the answer",
};

type Tone = "ok" | "warn" | "active";

const TONE_CLASS: Record<Tone, string> = {
  ok: "text-ok",
  warn: "text-warn",
  active: "text-accent",
};

function Chip({ children }: { children: React.ReactNode }) {
  return <span className="rounded-lg border border-line bg-surface-2 px-1.5 py-px text-xs text-ink-2">{children}</span>;
}

/**
 * One line of the run log, read like an instrument panel: step name, what happened, timing on the right.
 * The step icon carries the status colour; the words say the same thing so colour is never the only cue.
 */
function Row({
  icon,
  tone,
  name,
  note,
  chips,
  timing,
  detail,
  current,
}: {
  icon: React.ReactNode;
  tone: Tone;
  name: string;
  note?: string;
  chips?: React.ReactNode;
  timing?: string;
  detail?: React.ReactNode;
  current?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const reduce = useReducedMotion();
  return (
    <motion.li
      initial={reduce ? false : { opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18, ease: "easeOut" }}
      aria-current={current ? "step" : undefined}
      className="grid grid-cols-[16px_minmax(0,1fr)_auto] items-baseline gap-x-3 gap-y-0.5 py-1.5 sm:grid-cols-[16px_8rem_minmax(0,1fr)_auto]"
    >
      <span className={`row-start-1 self-center ${TONE_CLASS[tone]}`} aria-hidden>
        {icon}
      </span>
      <span className="col-start-2 row-start-1 text-sm font-medium text-ink">{name}</span>
      <div className="col-start-2 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-sm sm:col-start-3 sm:row-start-1">
        {note && <span className={tone === "warn" ? "text-warn" : current ? "text-ink" : "text-ink-2"}>{note}</span>}
        {chips}
        {detail && (
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs text-ink-2 hover:bg-surface-2 hover:text-ink"
          >
            {open ? "Hide SQL" : "Show SQL"}
            <CaretDown size={12} className={`transition-transform ${open ? "rotate-180" : ""}`} aria-hidden />
          </button>
        )}
      </div>
      <span className="tabular col-start-3 row-start-1 text-right text-xs text-muted sm:col-start-4">{timing}</span>
      <AnimatePresence initial={false}>
        {open && detail && (
          <motion.div
            initial={reduce ? false : { height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="col-span-2 col-start-2 overflow-hidden sm:col-span-3"
          >
            <div className="pb-1 pt-2">{detail}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.li>
  );
}

export function SqlBlock({ sql }: { sql: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="relative rounded-xl border border-line bg-surface-2">
      <button
        type="button"
        onClick={async () => {
          await navigator.clipboard.writeText(sql);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        }}
        className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-surface px-2 py-1 text-xs text-ink-2 shadow-card hover:text-ink"
      >
        <Copy size={12} /> {copied ? "Copied" : "Copy SQL"}
      </button>
      <pre tabIndex={0} aria-label="SQL query" className="max-h-72 overflow-auto p-3 pr-24 font-mono text-[12px] leading-relaxed text-ink-2">
        <code>{sql.trim()}</code>
      </pre>
    </div>
  );
}

const ICON = { size: 16, weight: "regular" as const };

function stepRow(step: Step, index: number) {
  switch (step.step) {
    case "understood": {
      const chips = filterChips(step.filters);
      const how = step.path === "analytical" ? `SQL, ${(INTENT_LABELS[step.intent ?? "custom"] ?? step.intent ?? "custom").toLowerCase()}` : "profile search";
      const fallback = step.router !== "llm";
      return (
        <Row
          key={index}
          icon={<NavigationArrow {...ICON} />}
          tone={fallback ? "warn" : "ok"}
          name="Understood"
          note={fallback ? `Keyword fallback chose ${how}` : `AI router chose ${how}`}
          chips={chips.length ? chips.map((c) => <Chip key={c}>{c}</Chip>) : <Chip>no filters</Chip>}
        />
      );
    }
    case "sql": {
      const rows = step.rows != null ? `${step.rows} ${step.rows === 1 ? "row" : "rows"}` : "";
      const note =
        step.status === "success"
          ? step.attempt > 1 ? `Repaired query ran${rows ? `, ${rows}` : ""}` : `Query ran${rows ? `, ${rows}` : ""}`
          : step.status === "empty" ? "Query ran but returned no rows" : "Database error, asking the model to repair the query";
      return (
        <Row
          key={index}
          icon={step.status === "success" ? <Database {...ICON} /> : <WarningCircle {...ICON} />}
          tone={step.status === "success" ? "ok" : "warn"}
          name={step.attempt > 1 ? `SQL, attempt ${step.attempt}` : "SQL"}
          note={note}
          timing={formatMs(step.ms)}
          detail={<SqlBlock sql={step.sql} />}
        />
      );
    }
    case "search":
      return (
        <Row
          key={index}
          icon={<MagnifyingGlass {...ICON} />}
          tone={step.fallback_without_filters ? "warn" : "ok"}
          name="Search"
          note={`${step.fallback_without_filters ? "No exact match, widened the search: " : "Searched the profile index: "}${step.matches} ${step.matches === 1 ? "match" : "matches"}`}
        />
      );
    case "answer":
      return (
        <Row
          key={index}
          icon={<PenNib {...ICON} />}
          tone={step.llm_used ? "ok" : "warn"}
          name="Answer"
          note={step.llm_used ? "Written by the LLM" : "Built from the data alone"}
        />
      );
  }
}

export function RunLog({
  steps,
  phase,
  elapsedMs,
  className = "",
}: {
  steps: Step[];
  phase: Phase;
  elapsedMs?: number | null;
  className?: string;
}) {
  return (
    <div className={className}>
      <ol className="divide-y divide-line" aria-label="How this answer was worked out">
        {steps.map(stepRow)}
        {phase && (
          <Row
            key="phase"
            icon={<CircleNotch {...ICON} className="animate-spin motion-reduce:animate-none" />}
            tone="active"
            name="In progress"
            note={PHASE_LABEL[phase]}
            current
          />
        )}
      </ol>
      {elapsedMs != null && !phase && (
        <p className="tabular mt-2 text-right text-xs text-muted">Answered in {formatMs(elapsedMs)}</p>
      )}
    </div>
  );
}
