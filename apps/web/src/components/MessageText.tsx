'use client';

import { useState } from 'react';
import { cn } from '@/lib/utils';

const URL_PATTERN = /(https?:\/\/[^\s<>"']+)/g;

const hostOf = (url: string) => {
  try {
    return new URL(url).hostname;
  } catch {
    return 'a website';
  }
};

/**
 * A chat message with its web addresses made clickable. While `held` (a
 * message from someone you haven't replied to yet), each address is hidden
 * behind a button, so a stranger's first message can't push a link at you.
 */
export function MessageText({ content, held, mine }: { content: string; held: boolean; mine: boolean }) {
  const [revealed, setRevealed] = useState(false);
  const parts = content.split(URL_PATTERN);

  return (
    <p className="whitespace-pre-wrap break-words text-sm">
      {parts.map((part, i) => {
        // split() with a capture group puts the matches at odd indexes.
        if (i % 2 === 0) return part;
        if (held && !revealed) {
          return (
            <button
              key={i}
              type="button"
              onClick={() => setRevealed(true)}
              className="mx-0.5 inline rounded-md bg-amber-500/15 px-1.5 text-xs text-amber-200 ring-1 ring-amber-500/30 hover:bg-amber-500/25"
            >
              Link to {hostOf(part)} hidden. Show it
            </button>
          );
        }
        return (
          <a
            key={i}
            href={part}
            target="_blank"
            rel="noopener noreferrer nofollow ugc"
            className={cn('underline underline-offset-2', mine ? 'text-white' : 'text-purple-200')}
          >
            {part}
          </a>
        );
      })}
    </p>
  );
}
