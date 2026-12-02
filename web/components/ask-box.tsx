"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";

export function AskBox({ placeholder = "Average temperature at each depth in the Arabian Sea", autoFocus = false }: {
  placeholder?: string;
  autoFocus?: boolean;
}) {
  const router = useRouter();
  const [question, setQuestion] = useState("");
  const id = useId();

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const q = question.trim() || placeholder;
        router.push(`/chat?q=${encodeURIComponent(q)}`);
      }}
      className="group w-full"
    >
      <label htmlFor={id} className="mb-2 block text-sm text-ink-2">
        Ask in plain English
      </label>
      <div className="flex items-center gap-2 rounded-full border border-line-strong bg-surface p-1.5 pl-5 shadow-card transition-colors focus-within:border-accent">
        <input
          id={id}
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder={placeholder}
          maxLength={300}
          autoFocus={autoFocus}
          autoComplete="off"
          className="min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-muted"
        />
        <button
          type="submit"
          className="inline-flex h-10 shrink-0 items-center rounded-full bg-accent px-6 text-sm font-medium text-accent-ink transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-[0.98]"
        >
          Ask
        </button>
      </div>
    </form>
  );
}
