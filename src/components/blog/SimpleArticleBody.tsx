import React from 'react';

interface SimpleArticleBodyProps {
  content: string;
  variant?: 'default' | 'newspaper';
  lineHeight?: number;
}

type Block =
  | { type: 'h2'; text: string }
  | { type: 'h3'; text: string }
  | { type: 'ul'; items: string[] }
  | { type: 'ol'; items: string[] }
  | { type: 'quote'; lines: string[] }
  | { type: 'image'; alt: string; src: string }
  | { type: 'hr' }
  | { type: 'p'; lines: string[] };

const SAFE_IMAGE_SRC = /^(https?:\/\/|\/|data:image\/)/i;

/**
 * Parses inline markdown-like formatting (**bold**, *italic*, __underline__, `code`, [text](url))
 * into safe React nodes without dangerouslySetInnerHTML.
 */
export function renderInlineFormatting(text: string, newspaper = false): React.ReactNode[] {
  const tokenRegex =
    /(\*\*[^*]+\*\*|__[^_]+__|\*[^*]+\*|_[^_]+_|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^)]+\))/g;

  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(
        <strong
          key={key++}
          className={newspaper ? 'font-semibold' : 'font-semibold text-ink dark:text-white'}
          style={newspaper ? { color: 'var(--np-ink)' } : undefined}
        >
          {renderInlineFormatting(token.slice(2, -2), newspaper)}
        </strong>
      );
    } else if (token.startsWith('__') && token.endsWith('__')) {
      nodes.push(
        <span
          key={key++}
          className={
            newspaper
              ? 'underline decoration-[#66C3E5] decoration-[1.5px] underline-offset-4'
              : 'underline decoration-[#C5A047]/70 underline-offset-4'
          }
        >
          {renderInlineFormatting(token.slice(2, -2), newspaper)}
        </span>
      );
    } else if (
      (token.startsWith('*') && token.endsWith('*')) ||
      (token.startsWith('_') && token.endsWith('_'))
    ) {
      nodes.push(
        <em key={key++} className="italic">
          {renderInlineFormatting(token.slice(1, -1), newspaper)}
        </em>
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(
        <code
          key={key++}
          className={
            newspaper
              ? 'break-all border px-1.5 py-0.5 font-np-mono text-[0.86em]'
              : 'break-all rounded bg-black/5 px-1.5 py-0.5 font-mono text-sm text-ink dark:bg-white/10 dark:text-white'
          }
          style={
            newspaper
              ? { borderColor: 'var(--np-rule)', backgroundColor: 'var(--np-paper-deep)', color: 'var(--np-ink)' }
              : undefined
          }
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('[')) {
      const linkMatch = token.match(/^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/);
      if (linkMatch) {
        nodes.push(
          <a
            key={key++}
            href={linkMatch[2]}
            target="_blank"
            rel="noreferrer"
            className={
              newspaper
                ? 'break-words underline decoration-[#66C3E5] underline-offset-4 transition hover:text-[#EAE06A]'
                : 'break-words text-[#0A2472] underline decoration-[#C5A047] underline-offset-4 transition hover:text-[#C5A047] dark:text-[#C5A047]'
            }
          >
            {linkMatch[1]}
          </a>
        );
      } else {
        nodes.push(token);
      }
    }

    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

function parseBlocks(raw: string): Block[] {
  const lines = raw.replace(/\r\n/g, '\n').split('\n');
  const blocks: Block[] = [];
  let paragraphLines: string[] = [];
  let ulItems: string[] = [];
  let olItems: string[] = [];
  let quoteLines: string[] = [];

  const flushParagraph = () => {
    if (paragraphLines.length > 0) {
      blocks.push({ type: 'p', lines: paragraphLines });
      paragraphLines = [];
    }
  };

  const flushUl = () => {
    if (ulItems.length > 0) {
      blocks.push({ type: 'ul', items: ulItems });
      ulItems = [];
    }
  };

  const flushOl = () => {
    if (olItems.length > 0) {
      blocks.push({ type: 'ol', items: olItems });
      olItems = [];
    }
  };

  const flushQuote = () => {
    if (quoteLines.length > 0) {
      blocks.push({ type: 'quote', lines: quoteLines });
      quoteLines = [];
    }
  };

  const flushAll = () => {
    flushParagraph();
    flushUl();
    flushOl();
    flushQuote();
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();

    if (!line) {
      flushAll();
      continue;
    }

    if (line === '---' || line === '***' || line === '___') {
      flushAll();
      blocks.push({ type: 'hr' });
      continue;
    }

    const imageMatch = line.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/);
    if (imageMatch && SAFE_IMAGE_SRC.test(imageMatch[2])) {
      flushAll();
      blocks.push({ type: 'image', alt: imageMatch[1].trim(), src: imageMatch[2] });
      continue;
    }

    if (line.startsWith('### ')) {
      flushAll();
      blocks.push({ type: 'h3', text: line.slice(4).trim() });
      continue;
    }

    if (line.startsWith('## ')) {
      flushAll();
      blocks.push({ type: 'h2', text: line.slice(3).trim() });
      continue;
    }

    if (line.startsWith('# ')) {
      flushAll();
      blocks.push({ type: 'h2', text: line.slice(2).trim() });
      continue;
    }

    if (line.startsWith('> ')) {
      flushParagraph();
      flushUl();
      flushOl();
      quoteLines.push(line.slice(2).trim());
      continue;
    }

    if (line.startsWith('- ') || line.startsWith('* ')) {
      flushParagraph();
      flushOl();
      flushQuote();
      ulItems.push(line.slice(2).trim());
      continue;
    }

    if (/^\d+\.\s+/.test(line)) {
      flushParagraph();
      flushUl();
      flushQuote();
      olItems.push(line.replace(/^\d+\.\s+/, '').trim());
      continue;
    }

    flushUl();
    flushOl();
    flushQuote();
    paragraphLines.push(line);
  }

  flushAll();

  return blocks;
}

/**
 * Renders formatted blog topics, paragraphs, quotes, dividers, inline images,
 * ordered/unordered lists, and inline styles with safe word wrapping.
 */
export function SimpleArticleBody({
  content,
  variant = 'default',
  lineHeight = 1.85
}: SimpleArticleBodyProps) {
  const blocks = parseBlocks(content);
  const isNews = variant === 'newspaper';

  if (isNews) {
    let firstParagraphSeen = false;

    return (
      <div
        className="min-w-0 max-w-full space-y-6 break-words [overflow-wrap:anywhere] font-np-serif text-[1.08rem] sm:text-[1.18rem]"
        style={{ color: 'var(--np-ink)', lineHeight }}
      >
        {blocks.map((block, index) => {
          if (block.type === 'h2') {
            return (
              <h2
                key={index}
                className="break-words [overflow-wrap:anywhere] border-t pt-6 font-np-display text-3xl leading-[1.05] tracking-[-0.01em] sm:text-4xl"
                style={{ borderColor: 'var(--np-rule)', color: 'var(--np-ink)' }}
              >
                {renderInlineFormatting(block.text, true)}
              </h2>
            );
          }

          if (block.type === 'h3') {
            return (
              <h3
                key={index}
                className="break-words [overflow-wrap:anywhere] pt-3 font-np-display text-2xl leading-tight sm:text-[1.85rem]"
                style={{ color: 'var(--np-ink)' }}
              >
                {renderInlineFormatting(block.text, true)}
              </h3>
            );
          }

          if (block.type === 'ul') {
            return (
              <ul
                key={index}
                className="list-square space-y-2.5 pl-6 break-words [overflow-wrap:anywhere]"
                style={{ color: 'var(--np-ink-muted)', listStyleType: 'square' }}
              >
                {block.items.map((item, itemIdx) => (
                  <li key={itemIdx} className="pl-1">
                    {renderInlineFormatting(item, true)}
                  </li>
                ))}
              </ul>
            );
          }

          if (block.type === 'ol') {
            return (
              <ol
                key={index}
                className="list-decimal space-y-2.5 pl-6 break-words [overflow-wrap:anywhere]"
                style={{ color: 'var(--np-ink-muted)' }}
              >
                {block.items.map((item, itemIdx) => (
                  <li key={itemIdx} className="pl-1">
                    {renderInlineFormatting(item, true)}
                  </li>
                ))}
              </ol>
            );
          }

          if (block.type === 'quote') {
            return (
              <blockquote
                key={index}
                className="my-8 border-l-2 py-2 pl-6 font-np-display text-2xl italic leading-snug sm:text-3xl"
                style={{ borderColor: '#EAE06A', color: 'var(--np-ink)' }}
              >
                {block.lines.map((line, lineIdx) => (
                  <React.Fragment key={lineIdx}>
                    {renderInlineFormatting(line, true)}
                    {lineIdx < block.lines.length - 1 && <br />}
                  </React.Fragment>
                ))}
              </blockquote>
            );
          }

          if (block.type === 'hr') {
            return (
              <div
                key={index}
                aria-hidden="true"
                className="my-10 flex items-center gap-4"
                style={{ color: 'var(--np-ink-faint)' }}
              >
                <span className="h-px flex-1" style={{ backgroundColor: 'var(--np-rule)' }} />
                <span className="text-xs">◆</span>
                <span className="h-px flex-1" style={{ backgroundColor: 'var(--np-rule)' }} />
              </div>
            );
          }

          if (block.type === 'image') {
            return (
              <figure
                key={index}
                className="my-8 border p-2.5"
                style={{ borderColor: 'var(--np-rule)', backgroundColor: 'var(--np-paper-deep)' }}
              >
                <img
                  src={block.src}
                  alt={block.alt || 'Article image'}
                  loading="lazy"
                  className="w-full object-cover"
                />
                {block.alt && (
                  <figcaption
                    className="mt-2 font-np-mono text-[10px] uppercase tracking-[0.14em]"
                    style={{ color: 'var(--np-ink-muted)' }}
                  >
                    {block.alt}
                  </figcaption>
                )}
              </figure>
            );
          }

          const useDropCap = !firstParagraphSeen;
          firstParagraphSeen = true;

          return (
            <p
              key={index}
              className={`break-words [overflow-wrap:anywhere] ${useDropCap ? 'np-dropcap' : ''}`}
            >
              {block.lines.map((line, lineIdx) => (
                <React.Fragment key={lineIdx}>
                  {renderInlineFormatting(line, true)}
                  {lineIdx < block.lines.length - 1 && <br />}
                </React.Fragment>
              ))}
            </p>
          );
        })}
      </div>
    );
  }

  return (
    <div className="min-w-0 max-w-full space-y-5 break-words [overflow-wrap:anywhere] text-base leading-relaxed text-ink/80 dark:text-white/80 sm:text-lg sm:leading-8">
      {blocks.map((block, index) => {
        if (block.type === 'h2') {
          return (
            <h2
              key={index}
              className="break-words [overflow-wrap:anywhere] pt-4 font-cormorant text-2xl font-light uppercase tracking-[0.04em] text-ink dark:text-white sm:text-3xl"
            >
              {renderInlineFormatting(block.text)}
            </h2>
          );
        }

        if (block.type === 'h3') {
          return (
            <h3
              key={index}
              className="break-words [overflow-wrap:anywhere] pt-2 font-cormorant text-xl font-normal tracking-[0.02em] text-ink dark:text-white sm:text-2xl"
            >
              {renderInlineFormatting(block.text)}
            </h3>
          );
        }

        if (block.type === 'ul') {
          return (
            <ul
              key={index}
              className="space-y-2.5 pl-5 list-disc break-words [overflow-wrap:anywhere] marker:text-[#C5A047]"
            >
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx} className="break-words [overflow-wrap:anywhere]">
                  {renderInlineFormatting(item)}
                </li>
              ))}
            </ul>
          );
        }

        if (block.type === 'ol') {
          return (
            <ol
              key={index}
              className="space-y-2.5 pl-5 list-decimal break-words [overflow-wrap:anywhere] marker:text-[#C5A047]"
            >
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx} className="break-words [overflow-wrap:anywhere]">
                  {renderInlineFormatting(item)}
                </li>
              ))}
            </ol>
          );
        }

        if (block.type === 'quote') {
          return (
            <blockquote
              key={index}
              className="my-6 break-words [overflow-wrap:anywhere] border-l-2 border-[#C5A047] pl-5 italic text-ink/75 dark:text-white/75"
            >
              {block.lines.map((line, lineIdx) => (
                <React.Fragment key={lineIdx}>
                  {renderInlineFormatting(line)}
                  {lineIdx < block.lines.length - 1 && <br />}
                </React.Fragment>
              ))}
            </blockquote>
          );
        }

        if (block.type === 'hr') {
          return (
            <hr
              key={index}
              className="my-8 border-ink/15 dark:border-white/15"
            />
          );
        }

        if (block.type === 'image') {
          return (
            <figure key={index} className="my-6 overflow-hidden">
              <img
                src={block.src}
                alt={block.alt || 'Article image'}
                loading="lazy"
                className="w-full rounded-2xl object-cover shadow-soft"
              />
              {block.alt && (
                <figcaption className="mt-2.5 text-center text-xs italic text-ink/55 dark:text-white/55">
                  {block.alt}
                </figcaption>
              )}
            </figure>
          );
        }

        return (
          <p key={index} className="break-words [overflow-wrap:anywhere]">
            {block.lines.map((line, lineIdx) => (
              <React.Fragment key={lineIdx}>
                {renderInlineFormatting(line)}
                {lineIdx < block.lines.length - 1 && <br />}
              </React.Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}
