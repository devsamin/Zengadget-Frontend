import Link from "next/link";
import { Fragment } from "react";

const INLINE = /\*\*(.+?)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
/** A link that is still being written: show its label, not its markup. */
const OPEN_LINK = /\[([^\][]*)(\]\([^)]*|\])?$/;

function inline(text: string, onNavigate?: () => void) {
  const parts: React.ReactNode[] = [];
  let end = 0;
  for (const match of text.matchAll(INLINE)) {
    const [all, bold, label, url] = match;
    parts.push(text.slice(end, match.index));
    end = match.index + all.length;
    const linkClass = "font-semibold text-brand-ink underline underline-offset-2 hover:text-ink";
    if (bold) parts.push(<strong>{inline(bold, onNavigate)}</strong>);
    else if (url.startsWith("/") && !url.startsWith("//")) {
      parts.push(
        <Link href={url} onClick={onNavigate} className={linkClass}>
          {label}
        </Link>,
      );
    } else if (url.startsWith("https://")) {
      parts.push(
        <a href={url} target="_blank" rel="noreferrer nofollow" className={linkClass}>
          {label}
        </a>,
      );
    } else parts.push(label);
  }
  parts.push(text.slice(end));
  return parts.map((part, i) => <Fragment key={i}>{part}</Fragment>);
}

/** The small part of Markdown the assistant writes: paragraphs, lists, bold and links. */
export function ChatText({ text, writing, onNavigate }: { text: string; writing?: boolean; onNavigate?: () => void }) {
  const lines = (writing ? text.replace(OPEN_LINK, "$1") : text).split("\n");
  return (
    <div className="space-y-1.5 wrap-anywhere">
      {lines.map((line, i) => {
        const item = /^\s*(?:[-*•]|\d+[.)])\s+(.*)$/.exec(line);
        if (item) {
          return (
            <p key={i} className="relative pl-3.5 before:absolute before:top-2 before:left-0 before:size-1.5 before:rounded-full before:bg-brand">
              {inline(item[1], onNavigate)}
            </p>
          );
        }
        return line.trim() ? <p key={i}>{inline(line, onNavigate)}</p> : null;
      })}
    </div>
  );
}
