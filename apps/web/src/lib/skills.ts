// Public skill pages (/skills/[slug]). Each skill has its own copy so every
// page says something specific, not the same text with the name swapped.
// ponytail: mirrors SKILL_CATALOG in apps/api/src/skills/skills.service.ts by
// hand; move both into @skillswap/shared if the catalog starts changing often.

export type SkillPage = {
  slug: string;
  name: string;
  category: string;
  intro: string;
  topics: string[];
  pairsWith: string[]; // slugs of skills people commonly trade for this one
};

export const SKILLS: SkillPage[] = [
  {
    slug: 'python',
    name: 'Python',
    category: 'Programming',
    intro:
      'Python is the most common first language for automation, data work and backend code. A peer who uses it every day can walk you through real scripts instead of textbook exercises.',
    topics: ['Variables, loops and functions', 'Working with files, APIs and CSV data', 'pandas basics for data analysis'],
    pairsWith: ['guitar', 'public-speaking', 'ui-design'],
  },
  {
    slug: 'javascript',
    name: 'JavaScript',
    category: 'Programming',
    intro:
      'JavaScript runs every interactive website. Pair with someone who builds for the web and learn by making small things that work in your browser.',
    topics: ['The DOM and browser events', 'async/await and fetching data', 'Debugging with browser dev tools'],
    pairsWith: ['figma', 'piano', 'resume-review'],
  },
  {
    slug: 'typescript',
    name: 'TypeScript',
    category: 'Programming',
    intro:
      'TypeScript adds types to JavaScript so bugs show up before your code runs. Learn it from someone who has moved a real project over and knows where the sharp edges are.',
    topics: ['Types, interfaces and generics', 'Typing React components and API responses', 'Migrating a JavaScript project'],
    pairsWith: ['ux-research', 'singing', 'interview-coaching'],
  },
  {
    slug: 'go',
    name: 'Go',
    category: 'Programming',
    intro:
      'Go is a small, fast language built for servers and command-line tools. Its simplicity makes it quick to pick up with a guide who can explain the idioms.',
    topics: ['Packages, structs and interfaces', 'Goroutines and channels', 'Building a small HTTP service'],
    pairsWith: ['leadership', 'music-theory', 'illustration'],
  },
  {
    slug: 'sql',
    name: 'SQL',
    category: 'Programming',
    intro:
      'SQL is how you ask questions of a database, and it is useful far beyond engineering. A few sessions with a peer gets you writing queries for real reporting work.',
    topics: ['SELECT, WHERE and ORDER BY', 'JOINs and GROUP BY', 'Writing reports from real tables'],
    pairsWith: ['public-speaking', 'guitar', 'networking'],
  },
  {
    slug: 'ui-design',
    name: 'UI Design',
    category: 'Design',
    intro:
      'Good UI design makes software feel obvious. Learn layout, type and colour from a designer who can critique your screens as you go.',
    topics: ['Layout, spacing and visual hierarchy', 'Choosing type and colour', 'Designing for mobile and desktop'],
    pairsWith: ['javascript', 'python', 'time-management'],
  },
  {
    slug: 'ux-research',
    name: 'UX Research',
    category: 'Design',
    intro:
      'UX research finds out what people actually need before anything is built. Practise interviews and usability tests with someone who runs them for a living.',
    topics: ['Planning and running user interviews', 'Usability testing', 'Turning findings into decisions'],
    pairsWith: ['typescript', 'sql', 'piano'],
  },
  {
    slug: 'figma',
    name: 'Figma',
    category: 'Design',
    intro:
      'Figma is the standard tool for designing apps and websites. A peer can show you the shortcuts and workflows that take months to find alone.',
    topics: ['Frames, auto layout and constraints', 'Components and variants', 'Prototyping and hand-off to developers'],
    pairsWith: ['javascript', 'guitar', 'interview-coaching'],
  },
  {
    slug: 'illustration',
    name: 'Illustration',
    category: 'Design',
    intro:
      'Whether on paper or a tablet, illustration improves fastest with feedback. Swap sessions with an artist who can look at your work and tell you what to try next.',
    topics: ['Shape, line and composition', 'Colour and light', 'Digital tools such as Procreate'],
    pairsWith: ['go', 'python', 'singing'],
  },
  {
    slug: 'public-speaking',
    name: 'Public Speaking',
    category: 'Personal Growth',
    intro:
      'Speaking well comes from practice in front of a real listener. Rehearse talks and pitches with a peer and get honest feedback on delivery.',
    topics: ['Structuring a talk', 'Voice, pace and body language', 'Handling nerves and questions'],
    pairsWith: ['python', 'sql', 'figma'],
  },
  {
    slug: 'time-management',
    name: 'Time Management',
    category: 'Personal Growth',
    intro:
      'Time management is personal; what works for one person fails for another. Compare systems with a peer and build one that fits your week.',
    topics: ['Planning a week and a day', 'Prioritising when everything is urgent', 'Tools: calendars, to-do apps and time blocking'],
    pairsWith: ['ui-design', 'guitar', 'javascript'],
  },
  {
    slug: 'leadership',
    name: 'Leadership',
    category: 'Personal Growth',
    intro:
      'Leading a team is learned mostly from people who have done it. Talk through real situations with an experienced lead and leave with things to try on Monday.',
    topics: ['Running one-to-ones', 'Giving and receiving feedback', 'Delegating and setting goals'],
    pairsWith: ['go', 'piano', 'figma'],
  },
  {
    slug: 'guitar',
    name: 'Guitar',
    category: 'Music',
    intro:
      'Guitar is easier to learn with someone watching your hands. A peer can fix your technique early and teach you the songs you actually want to play.',
    topics: ['Chords and strumming patterns', 'Reading tabs', 'Playing your first full songs'],
    pairsWith: ['python', 'figma', 'sql'],
  },
  {
    slug: 'piano',
    name: 'Piano',
    category: 'Music',
    intro:
      'Piano rewards steady, guided practice. Learn from a player who can set exercises between sessions and help you through the pieces you love.',
    topics: ['Hand position and scales', 'Reading sheet music', 'Chords and playing by ear'],
    pairsWith: ['javascript', 'ux-research', 'leadership'],
  },
  {
    slug: 'singing',
    name: 'Singing',
    category: 'Music',
    intro:
      'Your voice is an instrument you cannot see, so a second pair of ears matters. Swap with a singer who can help with breath, pitch and confidence.',
    topics: ['Breathing and warm-ups', 'Pitch and range', 'Singing with confidence in front of others'],
    pairsWith: ['typescript', 'illustration', 'networking'],
  },
  {
    slug: 'music-theory',
    name: 'Music Theory',
    category: 'Music',
    intro:
      'Music theory explains why songs work, which makes writing and learning them faster. A peer can connect the theory to the instrument you already play.',
    topics: ['Scales, keys and intervals', 'Chord progressions', 'Rhythm and song structure'],
    pairsWith: ['go', 'resume-review', 'ui-design'],
  },
  {
    slug: 'resume-review',
    name: 'Resume Review',
    category: 'Career',
    intro:
      'A resume is read in seconds, so small changes matter. Get yours reviewed by someone who has hired, and leave with a sharper version.',
    topics: ['Writing results-focused bullet points', 'Tailoring for each application', 'Layout and getting past screening software'],
    pairsWith: ['javascript', 'music-theory', 'illustration'],
  },
  {
    slug: 'interview-coaching',
    name: 'Interview Coaching',
    category: 'Career',
    intro:
      'Interviews go better after a mock run with honest feedback. Practise with a peer who has sat on the other side of the table.',
    topics: ['Telling your story with the STAR method', 'Mock interviews with feedback', 'Questions to ask and how to follow up'],
    pairsWith: ['typescript', 'figma', 'guitar'],
  },
  {
    slug: 'networking',
    name: 'Networking',
    category: 'Career',
    intro:
      'Networking is a skill, not a personality trait. Learn practical ways to reach out, follow up and build relationships from someone who does it well.',
    topics: ['Writing outreach messages that get replies', 'Making the most of events', 'Using LinkedIn well'],
    pairsWith: ['sql', 'singing', 'public-speaking'],
  },
];

export const SKILL_CATEGORIES = [...new Set(SKILLS.map((s) => s.category))];

export function getSkill(slug: string) {
  return SKILLS.find((s) => s.slug === slug);
}

// Questions answered on every skill page, worded for that skill.
export function skillFaqs(skill: SkillPage) {
  return [
    {
      q: `Can I learn ${skill.name} for free?`,
      a: `Yes. On SkillSwap you can learn ${skill.name} for free by teaching a skill you already have in return. If your teacher does not need what you teach, you can pay for the lesson in credits you earned by teaching someone else.`,
    },
    {
      q: `Who teaches ${skill.name} on SkillSwap?`,
      a: `Other members who list ${skill.name} as a skill they can teach. Matches are ranked by how well your skills and free time line up and by their ratings, and both of you have to agree before you connect.`,
    },
    {
      q: `How are ${skill.name} lessons held?`,
      a: `You agree on a time in chat, add the session to your calendar, and meet on a video call in your browser. Sessions can be as short as 15 minutes.`,
    },
  ];
}
