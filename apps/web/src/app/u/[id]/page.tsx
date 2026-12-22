import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, Star } from 'lucide-react';
import { Avatar } from '@/components/Avatar';
import { PublicFooter, PublicHeader } from '@/components/PublicChrome';
import { fetchPublic, type IndexableProfile } from '@/lib/server-api';
import { jsonLd, siteUrl } from '@/lib/site';
import { SKILLS } from '@/lib/skills';

type Props = { params: Promise<{ id: string }> };

const getProfile = async (id: string) =>
  /^[0-9a-f-]{36}$/i.test(id) ? fetchPublic<IndexableProfile>(`/public/profiles/${id}`) : null;

const skillPage = (name: string) => SKILLS.find((s) => s.name.toLowerCase() === name.toLowerCase());

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const profile = await getProfile((await params).id);
  if (!profile) return { robots: { index: false } };
  const teaches = profile.teaches.map((t) => t.name).join(', ');
  const title = teaches ? `${profile.name} teaches ${teaches}` : profile.name;
  const description =
    profile.bio?.slice(0, 160) ||
    `${profile.name} swaps skills on SkillSwap${teaches ? `, teaching ${teaches}` : ''}${
      profile.learns.length ? ` and learning ${profile.learns.join(', ')}` : ''
    }.`;
  const url = `/u/${profile.id}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { url, title, description, type: 'profile' },
  };
}

export default async function PublicProfilePage({ params }: Props) {
  const profile = await getProfile((await params).id);
  if (!profile) notFound();

  const firstName = profile.name.split(' ')[0];
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    dateCreated: profile.createdAt,
    mainEntity: {
      '@type': 'Person',
      name: profile.name,
      url: `${siteUrl}/u/${profile.id}`,
      ...(profile.avatarUrl ? { image: profile.avatarUrl } : {}),
      ...(profile.bio ? { description: profile.bio } : {}),
      ...(profile.college ? { alumniOf: { '@type': 'EducationalOrganization', name: profile.college } } : {}),
      knowsAbout: profile.teaches.map((t) => t.name),
    },
  };

  return (
    <div className="min-h-screen bg-background text-white">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(structuredData)} />
      <PublicHeader />
      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <header className="flex flex-wrap items-center gap-5">
          <Avatar name={profile.name} src={profile.avatarUrl} size="xl" />
          <div className="min-w-0">
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{profile.name}</h1>
            {profile.college ? <p className="mt-1 text-slate-400">{profile.college}</p> : null}
            {profile.reviewCount > 0 && profile.ratingAvg ? (
              <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-slate-300">
                <Star className="h-4 w-4 fill-amber-300 text-amber-300" aria-hidden="true" />
                {profile.ratingAvg.toFixed(1)} from {profile.reviewCount} review{profile.reviewCount === 1 ? '' : 's'}
              </p>
            ) : null}
          </div>
        </header>

        {profile.bio ? <p className="mt-8 whitespace-pre-wrap text-lg leading-relaxed text-slate-300">{profile.bio}</p> : null}

        <div className="mt-10 grid gap-8 sm:grid-cols-2">
          <section aria-labelledby="teaches-heading">
            <h2 id="teaches-heading" className="text-xl font-bold">
              {firstName} teaches
            </h2>
            {profile.teaches.length ? (
              <ul className="mt-4 space-y-2">
                {profile.teaches.map((skill) => {
                  const page = skillPage(skill.name);
                  return (
                    <li key={skill.name} className="flex items-center justify-between gap-3 rounded-2xl bg-white/[0.04] px-4 py-3">
                      {page ? (
                        <Link href={`/skills/${page.slug}`} className="font-medium hover:underline">
                          {skill.name}
                        </Link>
                      ) : (
                        <span className="font-medium">{skill.name}</span>
                      )}
                      <span className="text-xs text-slate-400">{skill.proficiency.toLowerCase()}</span>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-4 text-slate-400">Nothing listed yet.</p>
            )}
          </section>
          <section aria-labelledby="learns-heading">
            <h2 id="learns-heading" className="text-xl font-bold">
              {firstName} wants to learn
            </h2>
            {profile.learns.length ? (
              <ul className="mt-4 flex flex-wrap gap-2">
                {profile.learns.map((name) => (
                  <li key={name} className="rounded-full bg-white/[0.06] px-3 py-1.5 text-sm text-slate-200">
                    {name}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 text-slate-400">Nothing listed yet.</p>
            )}
          </section>
        </div>

        <section className="mt-14 rounded-3xl bg-white/[0.04] p-6 ring-1 ring-white/10">
          <h2 className="text-xl font-bold">Swap skills with {firstName}</h2>
          <p className="mt-2 text-slate-300">
            Join SkillSwap free, add what you can teach, and send {firstName} a connection request.
          </p>
          <Link
            href={`/signup?ref=${profile.id}`}
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-bold text-slate-900 transition hover:bg-orange-50"
          >
            Join free
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <p className="mt-3 text-sm text-slate-400">
            Already a member?{' '}
            <Link href={`/users/${profile.id}`} className="text-slate-200 underline underline-offset-2">
              Open {firstName}&apos;s profile in the app
            </Link>
          </p>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
