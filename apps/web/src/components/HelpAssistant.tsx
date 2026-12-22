'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { HelpCircle, Send, X } from 'lucide-react';
import { api } from '@/lib/api';
import { getApiErrorMessage } from '@/lib/errors';
import { useMe } from '@/lib/hooks';
import { FALLBACK_ANSWER, HELP_TOPICS, findTopic, type HelpTopic, type LiveTopic } from '@/lib/help';
import type { ConnectionRequests, Me, Session, Wallet } from '@/lib/types';

interface Message {
  from: 'me' | 'bot';
  text: string;
  link?: HelpTopic['link'];
}

const GREETING: Message = {
  from: 'bot',
  text: 'Hi! I can answer questions about SkillSwap and your account. Pick a question or type your own.',
};

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

const formatWhen = (iso: string) =>
  new Date(iso).toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

/** Builds an answer from the member's own data, read through the normal API. */
async function liveAnswer(topic: LiveTopic, me: Me | undefined): Promise<string> {
  switch (topic) {
    case 'credits': {
      const w = (await api.get<Wallet>('/credits')).data;
      const held = w.held > 0 ? ` ${w.held} more are held for lessons you booked.` : '';
      return `You have ${plural(w.balance, 'credit')}. ${w.redeemable} of them can be redeemed for rewards.${held}`;
    }
    case 'sessions': {
      const now = Date.now();
      const upcoming = (await api.get<Session[]>('/sessions')).data
        .filter((s) => s.status === 'SCHEDULED' && new Date(s.scheduledAt).getTime() + s.durationMinutes * 60000 > now)
        .sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt));
      if (upcoming.length === 0) return 'You have no upcoming sessions. Schedule one from a chat with someone you are connected with.';
      const list = upcoming
        .slice(0, 3)
        .map((s) => `${s.topic || 'Session'} with ${s.partner.name}, ${formatWhen(s.scheduledAt)}`)
        .join('; ');
      return `You have ${plural(upcoming.length, 'upcoming session')}. Next: ${list}.`;
    }
    case 'requests': {
      const r = (await api.get<ConnectionRequests>('/matches/requests')).data;
      if (r.incoming.length === 0 && r.outgoing.length === 0) return 'You have no pending connection requests.';
      const names = r.incoming.slice(0, 3).map((x) => x.user.name).join(', ');
      const who = r.incoming.length === 1 ? '1 person wants' : `${r.incoming.length} people want`;
      const incoming = r.incoming.length > 0 ? `${who} to connect with you (${names}). ` : '';
      const outgoing = r.outgoing.length > 0 ? `You are waiting on ${plural(r.outgoing.length, 'request')} you sent.` : '';
      return `${incoming}${outgoing}`.trim();
    }
    case 'account':
      if (me && !me.emailVerified) {
        return `You need to confirm your email first. We sent a link to ${me.email}; use "Send a new link" in the banner at the top if you can't find it.`;
      }
      return 'Your email is confirmed, so you can connect. Use Connect on someone in Discover; once they accept, you can chat and schedule. If you or they blocked the other, connecting is not possible.';
  }
}

/** A help chat for signed-in members that only answers SkillSwap questions. No AI involved. */
export function HelpAssistant() {
  const { data: me } = useMe();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([GREETING]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  // Writing a problem report for admins instead of asking a question.
  const [reporting, setReporting] = useState(false);
  const pathname = usePathname();
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLOListElement>(null);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [messages]);

  const ask = async (question: string, topic = findTopic(question)) => {
    if (!question.trim() || busy) return;
    setMessages((m) => [...m, { from: 'me', text: question }]);
    setInput('');
    let reply: Message = { from: 'bot', text: FALLBACK_ANSWER };
    if (topic?.live) {
      setBusy(true);
      try {
        reply = { from: 'bot', text: await liveAnswer(topic.live, me), link: topic.link };
      } catch {
        reply = { from: 'bot', text: "I couldn't load that just now. Try again in a moment.", link: topic.link };
      } finally {
        setBusy(false);
      }
    } else if (topic?.answer) {
      reply = { from: 'bot', text: topic.answer, link: topic.link };
    }
    setMessages((m) => [...m, reply]);
  };

  const sendReport = async () => {
    const message = input.trim();
    if (message.length < 5 || busy) return;
    setBusy(true);
    try {
      await api.post('/problems', { message, page: pathname });
      setMessages((m) => [...m, { from: 'me', text: message }, { from: 'bot', text: 'Thanks. Your report went to the SkillSwap admins.' }]);
      setInput('');
      setReporting(false);
    } catch (error) {
      setMessages((m) => [...m, { from: 'bot', text: getApiErrorMessage(error, 'Your report did not send. Try again in a moment.') }]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {open ? (
        <section
          role="dialog"
          aria-label="SkillSwap help"
          onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
          className="fixed bottom-20 right-4 z-50 flex max-h-[min(560px,calc(100vh-7rem))] w-[calc(100vw-2rem)] max-w-sm flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#14101f] shadow-2xl shadow-black/50 md:bottom-6"
        >
          <header className="flex items-center justify-between border-b border-white/[0.06] px-4 py-3">
            <h2 className="text-sm font-semibold">SkillSwap help</h2>
            <button
              type="button"
              onClick={() => {
                setReporting((r) => !r);
                inputRef.current?.focus();
              }}
              aria-pressed={reporting}
              className="ml-auto mr-1 rounded-lg px-2 py-1 text-xs text-slate-400 transition hover:bg-white/5 hover:text-white"
            >
              {reporting ? 'Ask a question' : 'Report a problem'}
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close help"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-white/5 hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </header>

          <ol ref={listRef} aria-live="polite" className="flex-1 space-y-3 overflow-y-auto px-4 py-4 text-sm">
            {messages.map((m, i) => (
              <li key={i} className={m.from === 'me' ? 'flex justify-end' : 'flex'}>
                <div
                  className={
                    m.from === 'me'
                      ? 'max-w-[85%] rounded-2xl rounded-br-md bg-purple-600 px-3 py-2 text-white'
                      : 'max-w-[85%] rounded-2xl rounded-bl-md bg-white/[0.06] px-3 py-2 leading-relaxed text-slate-200'
                  }
                >
                  {m.text}
                  {m.link ? (
                    <Link
                      href={m.link.href}
                      onClick={() => setOpen(false)}
                      className="mt-2 block font-medium text-purple-300 underline-offset-2 hover:underline"
                    >
                      {m.link.label}
                    </Link>
                  ) : null}
                </div>
              </li>
            ))}
            {busy ? <li className="text-slate-500">Looking that up…</li> : null}
          </ol>

          <div className={`${reporting ? 'hidden' : 'flex'} flex-wrap gap-1.5 border-t border-white/[0.06] px-3 pt-3`}>
            {HELP_TOPICS.filter((t) => t.chip).map((t) => (
              <button
                key={t.id}
                type="button"
                disabled={busy}
                onClick={() => ask(t.chip!, t)}
                className="rounded-full border border-white/10 px-2.5 py-1 text-xs text-slate-300 transition hover:border-purple-400/50 hover:text-white disabled:opacity-50"
              >
                {t.chip}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void (reporting ? sendReport() : ask(input));
            }}
            className="flex gap-2 p-3"
          >
            <input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={reporting ? 2000 : 300}
              placeholder={reporting ? 'What went wrong?' : 'Ask about SkillSwap'}
              aria-label={reporting ? 'Describe the problem' : 'Your question'}
              className="min-w-0 flex-1 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-purple-400/60 focus:outline-none"
            />
            <button
              type="submit"
              disabled={busy || (reporting ? input.trim().length < 5 : !input.trim())}
              aria-label={reporting ? 'Send report' : 'Send question'}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-purple-600 text-white transition hover:bg-purple-500 disabled:opacity-40"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        </section>
      ) : null}

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={open ? 'Close help' : 'Open help'}
        className={`fixed bottom-20 right-4 z-50 h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-purple-500 to-violet-700 text-white shadow-lg shadow-purple-900/50 transition hover:scale-105 md:bottom-6 ${open ? 'hidden' : 'flex'}`}
      >
        <HelpCircle className="h-5 w-5" aria-hidden="true" />
      </button>
    </>
  );
}
