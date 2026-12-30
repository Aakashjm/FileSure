import { getHighlightSegments } from "@/lib/ui/matchHighlight";

interface HighlightedTextProps {
  text: string;
  query: string;
  enabled: boolean;
}

/**
 * Safely highlights matched search tokens using React <mark> elements.
 * Never uses dangerouslySetInnerHTML or injects raw HTML.
 */
export function HighlightedText({
  text,
  query,
  enabled,
}: HighlightedTextProps) {
  if (!enabled || !query.trim()) {
    return <>{text}</>;
  }

  const segments = getHighlightSegments(text, query);
  return (
    <>
      {segments.map((segment, index) =>
        segment.matched ? (
          <mark
            key={index}
            className="rounded-sm bg-amber-100 px-0.5 text-slate-950"
          >
            {segment.text}
          </mark>
        ) : (
          <span key={index}>{segment.text}</span>
        ),
      )}
    </>
  );
}
