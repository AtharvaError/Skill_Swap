// Public URL of the web app, used for canonical links, the sitemap and
// Open Graph tags. Set NEXT_PUBLIC_SITE_URL in production.
export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '');

export const siteName = 'SkillSwap';

export const siteDescription =
  'SkillSwap is a free peer-to-peer skill exchange. Get matched with people who have the skills you want and want the skills you have, then teach each other over chat and video, or pay for lessons in credits you earn by teaching.';

// Shown on the landing page and mirrored in its FAQPage structured data, so
// answer engines quote the same text a visitor reads.
export const FAQS = [
  {
    q: 'What is SkillSwap?',
    a: 'SkillSwap is a free platform where people trade skills instead of money. You list what you can teach and what you want to learn, get matched with someone whose skills complement yours, and teach each other in live sessions.',
  },
  {
    q: 'Is SkillSwap free?',
    a: 'Yes. Joining is free and swapping skills both ways costs nothing. New members also get 8 credits to book their first lessons.',
  },
  {
    q: 'How do credits work?',
    a: 'Every 15 minutes you spend teaching earns 1 credit. You can spend credits to learn from someone who does not need what you teach, or redeem them for rewards like gift codes and course coupons.',
  },
  {
    q: 'How does matching work?',
    a: 'SkillSwap ranks people by two-way skill fit (they teach what you want and want what you teach), shared free time, ratings and experience.',
  },
  {
    q: 'How are sessions held?',
    a: 'You pick a time together, add it to your calendar, and join a video call in the browser when the session starts. Chat is available before and after.',
  },
  {
    q: 'Is it safe to swap skills with strangers?',
    a: 'Connections need both people to agree, everyone is rated after each session, and you can report or block anyone at any time.',
  },
];

// JSON for a <script type="application/ld+json">, with "<" escaped so the
// payload cannot close the script tag.
export function jsonLd(data: unknown) {
  return { __html: JSON.stringify(data).replace(/</g, '\\u003c') };
}
