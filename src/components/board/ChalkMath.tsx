import { useMemo } from "react";
import katex from "katex";

interface ChalkMathProps {
  latex: string;
  displayMode?: boolean;
  className?: string;
}

export default function ChalkMath({
  latex,
  displayMode = false,
  className = "",
}: ChalkMathProps) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(latex, {
        displayMode,
        throwOnError: false,
        trust: false,
        strict: "ignore",
      });
    } catch {
      return null;
    }
  }, [latex, displayMode]);

  if (html === null) {
    return <span className={`chalk-katex ${className}`}>{latex}</span>;
  }

  return (
    <span
      className={`chalk-katex ${className}`}
      // Safe: KaTeX runs with trust: false (no raw HTML/JS injection possible)
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
