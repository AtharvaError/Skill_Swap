import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeftRight, ArrowRight, Check } from 'lucide-react';
import { PublicFooter, PublicHeader } from '@/components/PublicChrome';
import { jsonLd, siteUrl } from '@/lib/site';
import { getSkill, SKILLS, skillFaqs } from '@/lib/skills';

// Only the skills in the list get a page; anything else is a 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return SKILLS.map((s) => ({ slug: s.slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const skill = getSkill((await params).slug);
  if (!skill) return {};
  const title = `Learn ${skill.name} free by swapping skills`;
  const description = `Learn ${skill.name} from a real person, free: teach them a skill you have in return. Covers ${skill.topics.join('; ')}, in live video sessions on SkillSwap.`;
  const url = `/skills/${skill.slug}`;
  return { title, description, alternates: { canonical: url }, openGraph: { url, title, description } };
}

export default async function SkillPage({ params }: Props) {
  const skill = getSkill((await params).slug);
  if (!skill) notFound();

  const faqs = skillFaqs(skill);
  const pairs = skill.pairsWith.map(getSkill).filter((s) => s !== undefined);
  const related = SKILLS.filter((s) => s.category === skill.category && s.slug !== skill.slug);

  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${siteUrl}/` },
          { '@type': 'ListItem', position: 2, name: 'Skills', item: `${siteUrl}/skills` },
          { '@type': 'ListItem', position: 3, name: skill.name, item: `${siteUrl}/skills/${skill.slug}` },
        ],
      },
      {
        '@type': 'FAQPage',
        mainEntity: faqs.map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a },
        })),
      },
    ],
  };

  return (
    <div className="min-h-screen bg-background text-white">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(structuredData)} />
      <PublicHeader />
      <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <nav aria-label="Breadcrumb" className="text-sm text-slate-400">
          <ol className="flex gap-2">
            <li>
              <Link href="/" className="hover:text-white">Home</Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link href="/skills" className="hover:text-white">Skills</Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="text-slate-200">{skill.name}</li>
          </ol>
        </nav>

        <p className="mt-10 text-sm font-semibold uppercase tracking-[0.25em] text-fuchsia-300">{skill.category}</p>
        <h1 className="mt-3 text-4xl font-extrabold tracking-tight sm:text-5xl">
          Learn{' '}
          <span className="bg-gradient-to-r from-emerald-300 via-cyan-300 to-violet-400 bg-clip-text text-transparent">
            {skill.name}
          </span>{' '}
          free by swapping skills
        </h1>
        <p className="mt-6 text-lg leading-relaxed text-slate-300">{skill.intro}</p>
        <div className="mt-8 flex flex-wrap gap-4">
          <Link
            href="/signup"
            className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-bold text-slate-900 transition hover:-translate-y-0.5 hover:bg-orange-50"
          >
            Find a {skill.name} partner
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            href="/signup"
            className="inline-flex items-center rounded-full px-6 py-3 text-sm font-semibold text-slate-200 ring-1 ring-white/20 transition hover:bg-white/5"
          >
            Teach {skill.name}
          </Link>
        </div>

        <section aria-labelledby="topics-heading" className="mt-16">
          <h2 id="topics-heading" className="text-2xl font-bold">What you can learn</h2>
          <ul className="mt-5 grid gap-3 sm:grid-cols-3">
            {skill.topics.map((topic) => (
              <li key={topic} className="flex gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" aria-hidden="true" />
                <span className="text-sm text-slate-200">{topic}</span>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="how-heading" className="mt-16">
          <h2 id="how-heading" className="text-2xl font-bold">How learning {skill.name} on SkillSwap works</h2>
          <ol className="mt-5 space-y-3 text-slate-300">
            <li><strong className="text-white">1. Sign up free</strong> and add {skill.name} to the skills you want to learn.</li>
            <li><strong className="text-white">2. Add a skill you can teach</strong>, so people who want it can find you too.</li>
            <li><strong className="text-white">3. Connect with a match</strong> who teaches {skill.name}, agree a time in chat, and meet on video.</li>
            <li><strong className="text-white">4. Swap for free</strong>, or pay in credits: every 15 minutes you teach anyone earns 1 credit.</li>
          </ol>
        </section>

        {pairs.length > 0 && (
          <section aria-labelledby="pairs-heading" className="mt-16">
            <h2 id="pairs-heading" className="text-2xl font-bold">Popular swaps for {skill.name}</h2>
            <p className="mt-2 text-slate-400">Skills you could teach in return:</p>
            <ul className="mt-5 flex flex-wrap gap-3">
              {pairs.map((p) => (
                <li key={p.slug}>
                  <Link
                    href={`/skills/${p.slug}`}
                    className="inline-flex items-center gap-2 rounded-full bg-white/[0.05] px-4 py-2 text-sm ring-1 ring-white/10 transition hover:bg-white/10"
                  >
                    {p.name}
                    <ArrowLeftRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                    {skill.name}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section aria-labelledby="faq-heading" className="mt-16">
          <h2 id="faq-heading" className="text-2xl font-bold">{skill.name} on SkillSwap: questions</h2>
          <div className="mt-5 space-y-3">
            {faqs.map((faq) => (
              <div key={faq.q} className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-5">
                <h3 className="font-semibold">{faq.q}</h3>
                <p className="mt-2 leading-relaxed text-slate-300">{faq.a}</p>
              </div>
            ))}
          </div>
        </section>

        {related.length > 0 && (
          <section aria-labelledby="related-heading" className="mt-16">
            <h2 id="related-heading" className="text-2xl font-bold">More {skill.category.toLowerCase()} skills</h2>
            <ul className="mt-5 flex flex-wrap gap-3">
              {related.map((r) => (
                <li key={r.slug}>
                  <Link href={`/skills/${r.slug}`} className="rounded-full bg-white/[0.05] px-4 py-2 text-sm ring-1 ring-white/10 transition hover:bg-white/10">
                    Learn {r.name}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
      <PublicFooter />
    </div>
  );
}
