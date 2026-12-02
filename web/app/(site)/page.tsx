import Link from "next/link";
import { connection } from "next/server";
import { AskBox } from "@/components/ask-box";
import { Globe } from "@/components/globe";
import { HowItWorks } from "@/components/how-it-works";
import { getBenchmark, getFloats, getStats } from "@/lib/api";
import { BENCHMARK_TABLE_URL } from "@/lib/config";
import { formatDate, formatInt, formatMs } from "@/lib/format";
import type { Benchmark, FloatPoint, Stats } from "@/lib/types";

export const revalidate = 600;

const QUESTIONS: { q: string; how: "SQL" | "Search" }[] = [
  { q: "What is the average temperature at different depths in the Arabian Sea?", how: "SQL" },
  { q: "Which floats measured low oxygen in the Arabian Sea?", how: "Search" },
  { q: "How has the average temperature near the equator changed over time?", how: "SQL" },
  { q: "Show me salinity profiles near the equator in March 2026", how: "Search" },
  { q: "Compare chlorophyll levels across zones in the Bay of Bengal", how: "SQL" },
  { q: "How many profiles were recorded in the Arabian Sea?", how: "SQL" },
];

function stages(stats: Stats | null) {
  return [
    {
      title: "Floats measure the ocean",
      body: "Robotic Argo floats drift at 1,000 m, dive to 2,000 m every ten days and rise measuring temperature and salinity. BGC floats add oxygen, chlorophyll, nitrate and pH.",
      detail: stats ? `${formatInt(stats.floats)} floats, ${formatInt(stats.bgc_floats)} with oxygen sensors` : "Indian Ocean, last 12 months",
    },
    {
      title: "A nightly pipeline keeps a year of data",
      body: "GitHub Actions pulls new profiles from Ifremer ERDDAP, keeps quality-controlled values, puts every profile on 24 standard depths and writes a one-sentence description of it.",
      detail: "QC flags 1-2, 24 standard depths, MiniLM embeddings, Postgres + pgvector",
    },
    {
      title: "The router reads your question",
      body: "An LLM decides whether the question needs statistics or a search, and pulls out the region, month, year and sensor. Keyword rules take over if the LLM is unavailable.",
      detail: "gpt-oss-120b on Groq, validated JSON, keyword fallback",
    },
    {
      title: "SQL or search does the work",
      body: "Statistics run as vetted SQL templates, or as LLM-written SQL that is checked, run on a read-only role and repaired from database errors. Descriptions are found by vector search.",
      detail: "read-only role, 5 s timeout, up to 2 repairs, exact filtered search",
    },
    {
      title: "The answer shows its work",
      body: "The answer streams in with the chart, the SQL and this run log, so every number can be checked against the query that produced it.",
      detail: "Server-Sent Events: step, token, result",
    },
  ];
}

async function load<T>(fn: () => Promise<T>): Promise<T | null> {
  try {
    return await fn();
  } catch {
    return null;
  }
}

function DatasetLine({ stats }: { stats: Stats }) {
  return (
    <p className="tabular mx-auto mt-4 max-w-[52ch] text-center text-sm leading-relaxed text-ink-2 lg:text-left">
      <span className="text-ink">{formatInt(stats.floats)}</span> floats,{" "}
      <span className="text-ink">{formatInt(stats.profiles)}</span> profiles and{" "}
      <span className="text-ink">{formatInt(stats.measurements)}</span> measurements; newest profile{" "}
      <span className="whitespace-nowrap text-ink">{formatDate(stats.end_date)}</span>, refreshed nightly.
    </p>
  );
}

function BenchmarkBand({ benchmark }: { benchmark: Benchmark }) {
  const s = benchmark.summary;
  const pct = (x: number) => `${Math.round(x * 100)}%`;
  const metrics = [
    { label: "Routing", value: pct(s.routing_accuracy), note: "SQL or search, and which analysis" },
    { label: "Filters", value: pct(s.filter_accuracy), note: "region, month, year and sensor" },
    { label: "Answer checks", value: pct(s.answer_pass_rate), note: "SQL applies the filters; profiles match" },
    { label: "Median latency", value: s.median_latency_ms ? formatMs(s.median_latency_ms) : "n/a", note: "full answer, live API" },
  ];
  return (
    <div>
      <h2 className="max-w-3xl text-3xl font-semibold tracking-tight md:text-4xl">
        <span className="tabular">{s.passed} of {s.cases}</span> benchmark questions answered fully correctly
      </h2>
      <p className="mt-4 max-w-[60ch] leading-relaxed text-ink-2">
        Thirty fixed questions, re-run against the live API every week. Each is checked for how it was routed,
        which filters were understood and whether the answer holds up.
      </p>
      <a href={BENCHMARK_TABLE_URL} className="mt-5 inline-block rounded-sm text-sm font-medium text-ink underline decoration-line-strong underline-offset-4 hover:decoration-accent focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent">
        See every question
      </a>
      <dl className="mt-10 grid gap-x-8 gap-y-8 border-t border-line pt-8 sm:grid-cols-2 lg:grid-cols-4">
        {metrics.map((m) => (
          <div key={m.label}>
            <dt className="text-sm text-ink-2">{m.label}</dt>
            <dd className="tabular mt-1 text-2xl font-semibold tracking-tight">{m.value}</dd>
            <dd className="mt-1 text-sm text-muted">{m.note}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export default async function Home() {
  const [stats, floats, benchmark] = await Promise.all([load(getStats), load(getFloats), load(getBenchmark)]);
  // No data (the API was unreachable while prerendering, as in a Docker build): render on each request instead
  if (!stats || !floats) await connection();

  return (
    <>
      <section className="mx-auto grid max-w-[1240px] items-center gap-10 px-4 pb-12 pt-10 sm:px-6 md:pt-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-6 lg:pb-16">
        <div className="max-w-xl">
          <h1 className="text-[2.6rem] font-semibold leading-[1.02] tracking-tighter sm:text-6xl">
            Ask the Indian Ocean anything.
          </h1>
          <p className="mt-5 max-w-[40ch] text-lg leading-relaxed text-ink-2">
            A year of real Argo float data. Ask in plain English and watch FloatChat query, search and explain.
          </p>
          <div className="mt-8">
            <AskBox />
          </div>
          <Link href="/floats" className="mt-5 inline-block rounded-sm text-sm text-ink-2 underline decoration-line-strong underline-offset-4 hover:text-ink hover:decoration-accent focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent">
            Or browse the floats
          </Link>
        </div>
        <div className="relative">
          {floats?.length ? (
            <Globe floats={floats as FloatPoint[]} />
          ) : (
            <div className="mx-auto aspect-square w-full max-w-[640px] animate-pulse rounded-full bg-surface-2" aria-label="Loading the globe" />
          )}
          {stats && <DatasetLine stats={stats} />}
        </div>
      </section>

      <section className="mx-auto max-w-[1240px] px-4 pb-20 pt-20 sm:px-6 md:pb-24 md:pt-28">
        <h2 className="max-w-2xl text-3xl font-semibold tracking-tight md:text-4xl">Start with a question</h2>
        <p className="mt-4 max-w-[60ch] leading-relaxed text-ink-2">
          Statistics become SQL on the database. Questions about particular profiles become a search of their
          descriptions. Follow-ups such as &ldquo;now only the Bay of Bengal&rdquo; keep the context.
        </p>
        <ul className="mt-10 grid border-t border-line md:grid-cols-2 md:gap-x-12">
          {QUESTIONS.map(({ q, how }) => (
            <li key={q} className="border-b border-line">
              <Link
                href={`/chat?q=${encodeURIComponent(q)}`}
                className="group block rounded-sm px-1 py-4 text-ink-2 transition-colors hover:bg-surface-2/60 hover:text-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
              >
                <span className="block text-base leading-snug underline decoration-transparent decoration-2 underline-offset-4 transition-colors group-hover:decoration-accent">{q}</span>
                <span className="mt-1 block text-sm text-muted">{how === "SQL" ? "Runs SQL" : "Searches profiles"}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section id="how-it-works" className="scroll-mt-20 border-t border-line bg-surface-2/40">
        <div className="mx-auto max-w-[1240px] px-4 pb-16 pt-20 sm:px-6 md:pb-20 md:pt-28">
          <HowItWorks stages={stages(stats)} />
        </div>
      </section>

      {benchmark && (
        <section className="mx-auto max-w-[1240px] px-4 pb-16 pt-20 sm:px-6 md:pb-20 md:pt-28" aria-label="Benchmark">
          <BenchmarkBand benchmark={benchmark} />
          <p className="mt-8 text-sm text-muted">Last scored {formatDate(benchmark.ran_at.slice(0, 10))}.</p>
        </section>
      )}

      <section className="mx-auto max-w-[1240px] px-4 pb-24 pt-8 sm:px-6">
        <div className="grid items-end gap-8 border-t border-line pt-16 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
          <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">Ask your first question.</h2>
          <AskBox placeholder="Which floats measured low oxygen in the Arabian Sea?" />
        </div>
        <p className="mt-10 max-w-[60ch] text-sm leading-relaxed text-ink-2">
          Built with Next.js, FastAPI, Postgres with pgvector, Groq, GitHub Actions, Render and Vercel.
        </p>
      </section>
    </>
  );
}
