import type { Metadata } from 'next';
import Link from 'next/link';
import { PublicFooter, PublicHeader } from '@/components/PublicChrome';
import { jsonLd, siteUrl } from '@/lib/site';
import { SKILL_CATEGORIES, SKILLS } from '@/lib/skills';

const title = 'Skills you can learn free by swapping';
const description =
  'Browse the skills people trade on SkillSwap, from Python and Figma to guitar and interview coaching. Teach what you know and learn any of them for free.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/skills' },
  openGraph: { url: '/skills', title, description },
};

const STRUCTURED_DATA = {
  '@context': 'https://schema.org',
  '@type': 'CollectionPage',
  name: title,
  description,
  url: `${siteUrl}/skills`,
  mainEntity: {
    '@type': 'ItemList',
    itemListElement: SKILLS.map((s, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: s.name,
      url: `${siteUrl}/skills/${s.slug}`,
    })),
  },
};

export default function SkillsIndexPage() {
  return (
    <div className="min-h-screen bg-background text-white">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(STRUCTURED_DATA)} />
      <PublicHeader />
      <main className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">{title}</h1>
        <p className="mt-4 max-w-2xl text-lg text-slate-300">{description}</p>

        {SKILL_CATEGORIES.map((category) => (
          <section key={category} aria-labelledby={`cat-${category}`} className="mt-14">
            <h2 id={`cat-${category}`} className="text-2xl font-bold">
              {category}
            </h2>
            <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {SKILLS.filter((s) => s.category === category).map((skill) => (
                <li key={skill.slug}>
                  <Link
                    href={`/skills/${skill.slug}`}
                    className="block h-full rounded-2xl border border-white/[0.08] bg-white/[0.03] p-5 transition hover:-translate-y-0.5 hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
                  >
                    <span className="font-semibold">Learn {skill.name}</span>
                    <span className="mt-2 block text-sm leading-relaxed text-slate-400">{skill.topics.join(' · ')}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}

        <p className="mt-16 text-slate-400">
          Don&apos;t see your skill? You can add any skill to your profile after you{' '}
          <Link href="/signup" className="font-semibold text-orange-300 underline-offset-4 hover:underline">
            sign up free
          </Link>
          .
        </p>
      </main>
      <PublicFooter />
    </div>
  );
}
