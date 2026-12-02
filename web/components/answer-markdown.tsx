import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

/** The model's answer (Markdown). Raw HTML is never rendered. Reading measure is capped at 72ch. */
export function AnswerMarkdown({ text, streaming }: { text: string; streaming?: boolean }) {
  return (
    <div className={`answer-md max-w-[72ch] text-[15px] leading-[1.65] ${streaming ? "is-streaming" : ""}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => <h2 className="text-balance text-lg leading-snug">{children}</h2>,
          h2: ({ children }) => <h2 className="text-balance text-lg leading-snug">{children}</h2>,
          h3: ({ children }) => <h3 className="text-balance text-base leading-snug">{children}</h3>,
        }}
      >
        {text}
      </ReactMarkdown>
    </div>
  );
}
