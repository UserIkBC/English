import { Fragment, type ReactNode } from "react";
import styles from "./assistant.module.css";

/**
 * The small part of Markdown the assistant uses: paragraphs, headings, lists,
 * "> " example lines, **bold**, *italics* and `code`. Builds React elements
 * (never raw HTML), and leaves unfinished markers as typed while a reply streams.
 */

type Item = { text: string; quotes: string[] };
type Block =
  | { kind: "p"; lines: string[] }
  | { kind: "h"; text: string }
  | { kind: "quote"; lines: string[] }
  | { kind: "ul" | "ol"; items: Item[] };

const BULLET = /^[*+-]\s+(.*)$/;
const NUMBER = /^\d+[.)]\s+(.*)$/;
const HEADING = /^#{1,6}\s+(.*?)\s*#*$/;
const RULE = /^([-*_])(\s*\1){2,}$/;
const QUOTE = /^>\s?(.*)$/;

function blocks(text: string): Block[] {
  const out: Block[] = [];
  const last = () => out.at(-1);
  for (const raw of text.replace(/\r\n?/g, "\n").split("\n")) {
    const indented = /^\s+\S/.test(raw);
    const line = raw.trim();
    const prev = last();
    if (!line) {
      if (prev?.kind === "p" || prev?.kind === "quote") out.push({ kind: "p", lines: [] });
      continue;
    }
    if (RULE.test(line)) continue;
    const heading = HEADING.exec(line);
    if (heading) {
      out.push({ kind: "h", text: heading[1] });
      continue;
    }
    const list = (prev?.kind === "ul" || prev?.kind === "ol") && prev.items.length ? prev : null;
    if (list && indented) {
      const item = list.items.at(-1)!;
      const quote = QUOTE.exec(line);
      if (quote) item.quotes.push(quote[1]);
      else item.text += `\n${line}`;
      continue;
    }
    const bullet = BULLET.exec(line);
    const number = bullet ? null : NUMBER.exec(line);
    if (bullet || number) {
      const kind = bullet ? "ul" : "ol";
      const item = { text: (bullet ?? number)![1], quotes: [] };
      if (prev?.kind === kind) prev.items.push(item);
      else out.push({ kind, items: [item] });
      continue;
    }
    const quote = QUOTE.exec(line);
    if (quote) {
      if (prev?.kind === "quote") prev.lines.push(quote[1]);
      else out.push({ kind: "quote", lines: [quote[1]] });
      continue;
    }
    if (prev?.kind === "p") prev.lines.push(line);
    else out.push({ kind: "p", lines: [line] });
  }
  return out.filter((b) => b.kind !== "p" || b.lines.length > 0);
}

/** Where the single `marker` that closes an italic span starts, skipping **bold** pairs inside it. */
function closingItalic(s: string, from: number, marker: string): number {
  for (let j = from; j < s.length; j++) {
    if (marker === "*" && s.startsWith("**", j)) {
      const end = s.indexOf("**", j + 2);
      if (end < 0) return -1;
      j = end + 1;
      continue;
    }
    if (s[j] === marker && !/\s/.test(s[j - 1])) return j;
  }
  return -1;
}

function inline(s: string): ReactNode[] {
  const out: ReactNode[] = [];
  let text = "";
  const flush = () => {
    if (text) out.push(text);
    text = "";
  };
  for (let i = 0; i < s.length; ) {
    if (s.startsWith("**", i) && s[i + 2] && !/\s/.test(s[i + 2])) {
      const end = s.indexOf("**", i + 2);
      if (end > i + 2) {
        flush();
        out.push(<strong key={out.length}>{inline(s.slice(i + 2, end))}</strong>);
        i = end + 2;
        continue;
      }
    }
    const c = s[i];
    const wordBefore = /\w/.test(s[i - 1] ?? "");
    if ((c === "*" || (c === "_" && !wordBefore)) && s[i + 1] && !/\s/.test(s[i + 1]) && s[i + 1] !== c) {
      const end = closingItalic(s, i + 1, c);
      if (end > i + 1 && (c === "*" || !/\w/.test(s[end + 1] ?? ""))) {
        flush();
        out.push(<em key={out.length}>{inline(s.slice(i + 1, end))}</em>);
        i = end + 1;
        continue;
      }
    }
    if (c === "`") {
      const end = s.indexOf("`", i + 1);
      if (end > i + 1) {
        flush();
        out.push(<code key={out.length}>{s.slice(i + 1, end)}</code>);
        i = end + 1;
        continue;
      }
    }
    text += c;
    i++;
  }
  flush();
  return out;
}

/** Lines joined with <br>, each with inline formatting. */
const lines = (ls: string[]) =>
  ls.map((l, i) => (
    <Fragment key={i}>
      {i > 0 && <br />}
      {inline(l)}
    </Fragment>
  ));

export function Markdown({ text }: { text: string }) {
  return (
    <div className={styles.md}>
      {blocks(text).map((b, i) => {
        if (b.kind === "h")
          return (
            <p key={i} className={styles.mdHeading}>
              <strong>{inline(b.text)}</strong>
            </p>
          );
        if (b.kind === "quote") return <blockquote key={i}>{lines(b.lines)}</blockquote>;
        if (b.kind === "p") return <p key={i}>{lines(b.lines)}</p>;
        const List = b.kind;
        return (
          <List key={i}>
            {b.items.map((item, j) => (
              <li key={j}>
                {lines(item.text.split("\n"))}
                {item.quotes.length > 0 && <blockquote>{lines(item.quotes)}</blockquote>}
              </li>
            ))}
          </List>
        );
      })}
    </div>
  );
}
