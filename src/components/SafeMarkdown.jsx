import React from "react";

function safeUrl(raw, image = false) {
  const value = raw.trim().replace(/^<|>$/g, "");
  try {
    const url = new URL(value, window.location.origin);
    if (image) return ["http:", "https:"].includes(url.protocol) ? url.href : "";
    if (["http:", "https:", "mailto:"].includes(url.protocol)) return url.href;
    if (value.startsWith("/") && !value.startsWith("//")) return value;
  } catch { /* invalid link */ }
  return "";
}

function inlineMarkdown(text, keyPrefix) {
  const pattern = /(!?\[([^\]]*)\]\(([^)]+)\)|`([^`]+)`|\*\*([^*]+)\*\*|__([^_]+)__|~~([^~]+)~~|\*([^*]+)\*)/g;
  const output = [];
  let last = 0;
  let match;
  let index = 0;
  while ((match = pattern.exec(text))) {
    if (match.index > last) output.push(text.slice(last, match.index));
    const key = `${keyPrefix}-${index++}`;
    if (match[1]?.startsWith("!")) {
      const href = safeUrl(match[3], true);
      output.push(href ? <img key={key} src={href} alt={match[2]} loading="lazy" /> : match[2]);
    } else if (match[1]?.startsWith("[")) {
      const href = safeUrl(match[3]);
      output.push(href ? <a key={key} href={href} rel="noreferrer" target={href.startsWith("http") ? "_blank" : undefined}>{match[2]}</a> : match[2]);
    } else if (match[4]) output.push(<code key={key}>{match[4]}</code>);
    else if (match[5] || match[6]) output.push(<strong key={key}>{match[5] || match[6]}</strong>);
    else if (match[7]) output.push(<del key={key}>{match[7]}</del>);
    else output.push(<em key={key}>{match[8]}</em>);
    last = pattern.lastIndex;
  }
  if (last < text.length) output.push(text.slice(last));
  return output;
}

export default function SafeMarkdown({ children = "", className = "" }) {
  const lines = String(children).replace(/\r\n?/g, "\n").split("\n");
  const blocks = [];
  let index = 0;
  let key = 0;
  while (index < lines.length) {
    const line = lines[index];
    if (!line.trim()) { index += 1; continue; }
    const fence = line.match(/^\s*(```+|~~~+)\s*([\w.+-]*)/);
    if (fence) {
      const code = [];
      index += 1;
      while (index < lines.length && !/^\s*(```+|~~~+)\s*$/.test(lines[index])) code.push(lines[index++]);
      if (index < lines.length) index += 1;
      blocks.push(<pre key={key++}><code className={fence[2] ? `language-${fence[2]}` : undefined}>{code.join("\n")}</code></pre>);
      continue;
    }
    const heading = line.match(/^\s{0,3}(#{1,6})\s+(.+?)\s*#*\s*$/);
    if (heading) {
      const Tag = `h${heading[1].length}`;
      blocks.push(<Tag key={key++}>{inlineMarkdown(heading[2], `h${key}`)}</Tag>);
      index += 1;
      continue;
    }
    if (/^\s{0,3}([-*_])(?:\s*\1){2,}\s*$/.test(line)) { blocks.push(<hr key={key++} />); index += 1; continue; }
    if (/^\s*>/.test(line)) {
      const quote = [];
      while (index < lines.length && /^\s*>/.test(lines[index])) quote.push(lines[index++].replace(/^\s*>\s?/, ""));
      blocks.push(<blockquote key={key++}><p>{inlineMarkdown(quote.join(" "), `q${key}`)}</p></blockquote>);
      continue;
    }
    const listStart = line.match(/^\s*(?:([-+*])|(\d+)[.)])\s+(.+)/);
    if (listStart) {
      const ordered = Boolean(listStart[2]);
      const items = [];
      while (index < lines.length) {
        const item = lines[index].match(/^\s*(?:([-+*])|(\d+)[.)])\s+(.+)/);
        if (!item || Boolean(item[2]) !== ordered) break;
        items.push(<li key={`${key}-${items.length}`}>{inlineMarkdown(item[3], `li${key}-${items.length}`)}</li>);
        index += 1;
      }
      const List = ordered ? "ol" : "ul";
      blocks.push(<List key={key++}>{items}</List>);
      continue;
    }
    const paragraph = [];
    while (index < lines.length && lines[index].trim() && !/^\s{0,3}(?:#{1,6}\s|```|~~~|>|([-+*]|\d+[.)])\s+)/.test(lines[index])) paragraph.push(lines[index++]);
    if (!paragraph.length) { paragraph.push(lines[index++]); }
    blocks.push(<p key={key++}>{paragraph.map((part, partIndex) => <React.Fragment key={partIndex}>{partIndex > 0 && <br />}{inlineMarkdown(part, `p${key}-${partIndex}`)}</React.Fragment>)}</p>);
  }
  return <div className={`safe-markdown ${className}`.trim()}>{blocks}</div>;
}
