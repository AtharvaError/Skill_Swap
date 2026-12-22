// Questions the in-app help assistant can answer. No AI: a typed question is
// matched to the topic whose keywords it mentions most, so the assistant can
// only ever say what is written here or read from the member's own account.

export type LiveTopic = 'credits' | 'sessions' | 'requests' | 'account';

export interface HelpTopic {
  id: string;
  /** Button text in the quick-reply row; topics without one are typed-only. */
  chip?: string;
  /** Lower-case words or phrases; each one found in the question scores a point. */
  keywords: string[];
  answer?: string;
  /** Answered from the member's own data instead of fixed text. */
  live?: LiveTopic;
  link?: { href: string; label: string };
}

export const HELP_TOPICS: HelpTopic[] = [
  {
    id: 'my-credits',
    chip: 'My credits',
    keywords: ['my credit', 'my balance', 'how many credit', 'my wallet', 'credits do i have', 'balance'],
    live: 'credits',
    link: { href: '/rewards', label: 'Open your wallet' },
  },
  {
    id: 'my-sessions',
    chip: 'My upcoming sessions',
    keywords: ['my session', 'upcoming', 'next session', 'my lesson', 'scheduled', 'when is my'],
    live: 'sessions',
    link: { href: '/sessions', label: 'See all sessions' },
  },
  {
    id: 'my-requests',
    chip: 'My connection requests',
    keywords: ['my request', 'pending', 'who wants', 'incoming', 'requests'],
    live: 'requests',
    link: { href: '/matches?tab=requests', label: 'Review requests' },
  },
  {
    id: 'cant-connect',
    chip: "Why can't I connect?",
    keywords: ['connect', "can't", 'cannot', 'connect button', 'confirm email', 'verify', 'verification', 'confirmation link', 'not working'],
    live: 'account',
  },
  {
    id: 'credits',
    chip: 'How do credits work?',
    keywords: ['credit', 'earn', 'pay', 'cost', 'price', 'spend', 'free'],
    answer:
      'Swapping skills both ways is free. Credits are for one-way lessons: a lesson costs the learner 1 credit per 15 minutes and pays the teacher the same. New members start with 8 credits, and you also earn credits for badges and 5-star reviews.',
    link: { href: '/rewards', label: 'Open your wallet' },
  },
  {
    id: 'rewards',
    keywords: ['reward', 'redeem', 'gift', 'coupon', 'cash', 'withdraw'],
    answer:
      'You can exchange credits for rewards on the Rewards page. Only credits you earned by teaching can be redeemed; bonus credits can be spent on lessons but not cashed out.',
    link: { href: '/rewards', label: 'See rewards' },
  },
  {
    id: 'matching',
    chip: 'How do I find a match?',
    keywords: ['match', 'find', 'discover', 'partner', 'teacher', 'learn'],
    answer:
      'Add skills you can teach and skills you want to learn on your profile, plus your free times. Discover then ranks people who teach what you want and want what you teach, who share your free time, and who are well rated.',
    link: { href: '/matches', label: 'Go to Discover' },
  },
  {
    id: 'profile',
    keywords: ['profile', 'bio', 'add skill', 'availability', 'photo', 'avatar', 'edit'],
    answer:
      'Your profile holds your skills, the times you are free and a short bio. The more of it you fill in, the better your matches are.',
    link: { href: '/profile', label: 'Edit your profile' },
  },
  {
    id: 'schedule',
    keywords: ['book', 'schedule', 'session', 'lesson', 'video', 'call', 'meeting', 'calendar'],
    answer:
      'Once someone accepts your connection, open your chat with them and choose Schedule. Pick a time and length, and at the start time join the video call from the Sessions page. You can add it to Google Calendar too.',
    link: { href: '/sessions', label: 'See sessions' },
  },
  {
    id: 'complete',
    keywords: ['complete', 'confirm session', 'finish', 'review', 'rate', 'rating'],
    answer:
      'After a session, mark it complete on the Sessions page and leave a rating. For a paid lesson, the learner confirming it releases the credits to the teacher. If the learner never confirms, the teacher can confirm it 24 hours after it ends.',
    link: { href: '/sessions', label: 'See sessions' },
  },
  {
    id: 'chat',
    keywords: ['chat', 'message', 'talk', 'text'],
    answer: 'You can message anyone you are connected with on the Messages page.',
    link: { href: '/chat', label: 'Open messages' },
  },
  {
    id: 'safety',
    keywords: ['report', 'block', 'safe', 'abuse', 'harass', 'spam', 'scam'],
    answer:
      'Open the person\u2019s profile and use Report or Block. Blocking hides you from each other right away, and reports go to the SkillSwap team.',
  },
  {
    id: 'badges',
    keywords: ['badge', 'leaderboard', 'rank', 'achievement'],
    answer:
      'Badges are awarded for milestones such as your first swap or a verified skill, and each one adds bonus credits. The Leaderboard ranks members by rating, sessions and badges.',
    link: { href: '/leaderboard', label: 'See the leaderboard' },
  },
  {
    id: 'password',
    keywords: ['password', 'forgot', 'reset', 'log in', 'login', 'sign in'],
    answer:
      'To change a forgotten password, sign out and choose "Forgot password?" on the login page. We will email you a link that works once and expires after an hour.',
  },
  {
    id: 'hello',
    keywords: ['hello', 'hi', 'hey', 'help', 'thanks', 'thank you'],
    answer: 'Hi! Ask me about credits, matches, sessions or your account, or pick a question below.',
  },
];

export const FALLBACK_ANSWER =
  'I can only help with SkillSwap: credits, matches, sessions, rewards and your account. Try one of the questions below.';

const normalize = (text: string) =>
  ` ${text.toLowerCase().replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ')} `;

/** The topic whose keywords appear most in the question, or null. Ties go to the earlier topic. */
export function findTopic(question: string): HelpTopic | null {
  const text = normalize(question);
  let best: HelpTopic | null = null;
  let bestScore = 0;
  for (const topic of HELP_TOPICS) {
    // Single words must match whole words, so "hi" doesn't match "this".
    const score = topic.keywords.filter((k) => (k.includes(' ') ? text.includes(k) : text.includes(` ${k}`))).length;
    if (score > bestScore) {
      best = topic;
      bestScore = score;
    }
  }
  return best;
}
