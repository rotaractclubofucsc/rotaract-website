import { normalizeOptimizedAssetPath } from './optimizeImagePath';

export interface ArticleAuthor {
  name: string;
  role: string;
  avatar: string;
  bio?: string;
  socials?: {
    linkedin?: string;
    facebook?: string;
    instagram?: string;
  };
}

export interface ArticleQuote {
  text: string;
  author: string;
  role?: string;
}

export interface ArticleCallout {
  title: string;
  text: string;
  statNumber?: string;
  statLabel?: string;
}

export interface ArticleSection {
  heading?: string;
  paragraphs: string[];
  quote?: ArticleQuote;
  callout?: ArticleCallout;
  image?: {
    src: string;
    caption: string;
  };
  bulletPoints?: string[];
}

export interface Article {
  id: string;
  title: string;
  subtitle?: string;
  category: string;
  tags: string[];
  readingTime: string;
  excerpt: string;
  author: string;
  authorDetails: ArticleAuthor;
  date: string;
  year: string;
  image: string;
  imageCaption?: string;
  popular: number;
  likes: number;
  saves?: number;
  visibility?: 'public' | 'private';
  body?: string;
  keyTakeaways?: string[];
  sections?: ArticleSection[];
  content: string[];
}

export const ARTICLES: Article[] = [
  {
    id: 'leadership-journey',
    title: 'How Volunteering Shaped My Leadership Journey',
    subtitle: 'From a hesitant first-year undergraduate to steering flagship campus initiatives: the quiet milestones that redefine youth leadership.',
    category: 'Leadership',
    tags: ['Leadership', 'Fellowship', 'Personal Growth', 'Campus Life'],
    readingTime: '5 min read',
    excerpt: 'From shy first-year to project lead: the small moments that changed everything and taught me that real leadership begins with listening.',
    author: 'Amara Fernando',
    authorDetails: {
      name: 'Rtr. Amara Fernando',
      role: 'Vice President (2025-26) · Rotaract Club of UCSC',
      avatar: '/assets/leadership/exco/vicepresident1.webp',
      socials: {
        linkedin: 'https://linkedin.com',
        facebook: 'https://facebook.com',
        instagram: 'https://instagram.com'
      }
    },
    date: 'May 18, 2026',
    year: '2026',
    image: '/assets/projects/achieve-beyond.jpg',
    imageCaption: 'Undergraduates and mentors engaging during the Achieve Beyond leadership workshop series.',
    popular: 1420,
    likes: 248,
    body: `## The First Reluctant Step

I still remember walking into my first general meeting in the western auditorium of UCSC. The room was packed with confident seniors bantering about project budgets, designing social media reels, and debating community service logistics. I sat in the fourth row from the back, hoping nobody would ask me to introduce myself.

At the time, the concept of leadership felt distant—something reserved for people with booming voices and natural charisma. I was an introverted student who preferred writing lines of clean code over public speaking. Yet beneath that reservation was a persistent curiosity: *what made this collective of students pour hundreds of unpaid hours into serving communities across Sri Lanka?*

Leadership did not arrive as a grand title. It appeared in the quiet follow-up, the difficult late-night conversation, and the moment a team needed someone to believe the plan could work.

## Finding Courage in Small Responsibilities

My turning point did not happen on a glittering stage. It happened when a project chairperson asked if I could design a simple sign-up tracker and manage attendee verification for a regional workshop. It was unglamorous work, but I poured genuine pride into it.

When the event concluded without a single registration hitch, our avenue director tapped my shoulder and said: *"Your attention to detail kept the entire morning running smoothly."* That single sentence altered my self-perception. In Rotaract, you quickly discover that value is not measured by who shouts loudest, but by who **honors their commitments with care**.

## Steering Teams Through Ambiguity

When I was entrusted with co-chairing our signature career development symposium, reality hit immediately. Sponsors pulled out three weeks before launch; venue bookings shifted twice; and half our team was juggling end-of-semester examinations. Panic was a natural instinct, but panic never solved a logistical bottleneck.

I gathered the organizing committee in our common room, ordered a pot of strong Ceylon tea, and threw out our rigid script. We asked two fundamental questions: *What is the core promise we made to our participants?* And *what is the simplest, most honest way to deliver that promise?*

- **Prioritise emotional safety over rigid hierarchy:** encourage teammates to raise red flags early without fear of blame.
- **Anchor every decision in the beneficiary’s experience** rather than external vanity metrics.
- **Celebrate microscopic wins:** acknowledging small progress preserves momentum during high-stress project cycles.

## The Legacy That Truly Remains

Looking back across my years at UCSC, the awards and framed citations are not what linger in memory. What stays is the transformation of junior members who once hid in the fourth row, now commanding rooms with clarity and empathy.

If you are standing on the perimeter of our movement wondering whether you have what it takes to contribute, take this as your invitation. Step forward, offer your unique perspective, and trust that this community will catch you when you stumble.`,
    content: [
      'I joined Rotaract hoping to learn how to speak up. I did not expect to find a room full of people who would make space for my first hesitant ideas.',
      'Leadership did not arrive as a title. It appeared in the quiet follow-up, the difficult conversation and the moment a team needed someone to believe the plan could work.'
    ]
  },
  {
    id: 'youth-community',
    title: '5 Ways Youth Are Reshaping Community Service',
    subtitle: 'Moving beyond one-off donation drives towards co-design, proximity, and sustainable local dignity.',
    category: 'Community',
    tags: ['Community', 'Impact', 'Sustainability', 'Grassroots'],
    readingTime: '4 min read',
    excerpt: 'A generation is rewriting what meaningful service looks like, replacing superficial charity with co-design, proximity, and lasting partnerships.',
    author: 'Dinuka Perera',
    authorDetails: {
      name: 'Rtr. Dinuka Perera',
      role: 'Director of Community Service (2025-26)',
      avatar: '/assets/leadership/directors/communityservicesdirector1.webp',
      socials: {
        linkedin: 'https://linkedin.com',
        facebook: 'https://facebook.com'
      }
    },
    date: 'Apr 29, 2026',
    year: '2026',
    image: '/assets/projects/manudam-viyamana.jpg',
    imageCaption: 'Field volunteers delivering essential care packs during the Manudam Viyamana outreach initiative.',
    popular: 1180,
    likes: 196,
    body: `## From Charity to Collaborative Partnership

For decades, traditional community service followed a predictable template: gather excess goods, drive to a remote village, photograph a presentation ceremony, and depart feeling satisfied. Today’s undergraduate volunteers are actively rejecting that transactional approach.

At Rotaract UCSC, community service is treated as a **collaborative design challenge**. When we embarked on *මනුදම් වියමන 2026*, our advance team spent two weekends simply speaking with village elders, local healthcare nurses, and school headmasters before purchasing a single supply.

When care is paired with curiosity, a project becomes more than a day of activity. It becomes a relationship with a future.

## Five Defining Pillars of Modern Youth Impact

Through dozens of field deployments and continuous reflection, our committee has crystallized five core principles that define how modern youth approach community impact:

- **Radical Listening:** Spending twice as much time conducting field assessments as executing the final handover.
- **Tech-Enabled Transparency:** Using digital tracking and verified supplier logs to ensure 100% of community contributions go directly to verified beneficiaries.
- **Skills Transfer over Material Handouts:** Supplementing physical aid with training, digital literacy, and environmental sustainability habits.
- **Cross-Sector Partnerships:** Uniting corporate CSR divisions, fellow university clubs, and local government bodies under unified execution pipelines.
- **Post-Project Continuity:** Establishing a 6-month check-in cadence to measure long-term retention and ongoing community self-sufficiency.

## Looking Ahead

The future of service is vibrant, grounded, and intensely collaborative. When young minds harness both technical rigor and genuine compassion, the impact echoes far beyond the boundaries of our campus.`,
    content: [
      'The most exciting shift in youth service is not simply scale. It is proximity: young people are listening more carefully, co-designing with communities and staying to learn what changes after an event.',
      'When care is paired with curiosity, a project becomes more than a day of activity. It becomes a relationship with a future.'
    ]
  },
  {
    id: 'life-drops',
    title: 'Inside Life Drops: Our Biggest Blood Drive Yet',
    subtitle: 'Behind the scenes of an urgent mobilization campaign uniting undergraduates, healthcare professionals, and hundreds of donors.',
    category: 'Projects',
    tags: ['Projects', 'Health', 'Blood Drive', 'Emergency Care'],
    readingTime: '6 min read',
    excerpt: 'Behind the scenes of a campus campaign that brought hundreds together for one urgent cause, proving that collective care saves lives.',
    author: 'Sanduni Silva',
    authorDetails: {
      name: 'Rtr. Sanduni Silva',
      role: 'Project Co-Chair · Life Drops 2026',
      avatar: '/assets/leadership/exco/assistantsecretary1.webp',
      socials: {
        linkedin: 'https://linkedin.com'
      }
    },
    date: 'Mar 12, 2026',
    year: '2026',
    image: '/assets/gallery/IMG_8444.webp',
    imageCaption: 'The National Blood Transfusion Service medical team working alongside student volunteers at UCSC.',
    popular: 1650,
    likes: 312,
    body: `## Dawn on Reid Avenue

By 6:30 AM, while most of Colombo was still asleep, the ground floor of UCSC was already buzzing with electric energy. Volunteers in navy branded shirts were setting up medical screening cubicles, testing Wi-Fi terminals for live queue monitoring, and arranging recovery refreshments.

The National Blood Transfusion Service mobile crew arrived with strict standards: sterility, optimal room temperatures, and seamless donor flows. With national reserves facing severe seasonal deficits, the stakes were profoundly human.

## The Psychology of the First-Time Donor

Nearly **45% of our attendees** had never donated blood before. For a 19-year-old facing a surgical needle, apprehension is natural. That was where our *Donor Champions* team stepped in.

Instead of treating donation as a clinical line, volunteers sat with nervous students, talked through the screening process, and held their hands. That human warmth converted nervous curiosity into pride. Each blood unit is separated into red blood cells, platelets, and plasma, potentially supporting up to **three distinct patient lives** in critical pediatric and oncology wards.

## What Service Feels Like in the Real World

At 5:00 PM, when the final blood bag was sealed and the refrigeration packs were loaded onto the hospital vans, exhaustion was overwhelmed by an indescribable sense of accomplishment.

Life Drops reminded every Rotaractor present why we choose to serve. A generous culture is built in practical, compassionate moments: a warm smile, a steady cup of malted milk, and a community standing together for the stranger they will never meet.`,
    content: [
      'By 7am, the first volunteers were already setting out signs, checking donor forms and finding coffee for anyone who needed it.',
      'Life Drops reminded us that a generous culture is built in the practical moments: a reassuring smile, a clear queue and a hundred small acts of attention.'
    ]
  },
  {
    id: 'fellowship-design',
    title: 'Why Fellowship Is a Design Problem Worth Solving',
    subtitle: 'The club experiences that make new members feel seen, supported, and energized are never accidental.',
    category: 'Culture',
    tags: ['Culture', 'Club Service', 'Fellowship', 'Community Building'],
    readingTime: '7 min read',
    excerpt: 'Belonging is often mistaken for random chemistry. In reality, it is thoughtfully designed through welcoming rituals, shared challenges, and genuine listening.',
    author: 'Yasara Fernando',
    authorDetails: {
      name: 'Rtr. Yasara Fernando',
      role: 'Director of Club Service (2025-26)',
      avatar: '/assets/leadership/directors/clubservicesdirector2.webp',
      socials: {
        linkedin: 'https://linkedin.com',
        instagram: 'https://instagram.com'
      }
    },
    date: 'Feb 21, 2026',
    year: '2026',
    image: '/assets/events/reid-shadows-2.jpg',
    imageCaption: 'Members sharing laughter during Reid Shadows fellowship evening.',
    popular: 920,
    likes: 184,
    body: `## The Myth of Effortless Chemistry

We often look at tightly-knit student clubs and assume they simply got lucky with an outgoing cohort. We imagine that 50 students from different faculties and backgrounds spontaneously collided into lifelong friendships.

In reality, vibrant club culture is an **intentional design discipline**. Left to default dynamics, humans cluster into comfortable cliques based on batch, degree program, or existing high school networks. Overcoming those invisible social walls takes conscious architecture.

Belonging is often mistaken for chemistry. In reality, it is designed through invitations, rituals, and moments of real attention.

## Three Design Principles for Authentic Belonging

To build a club where every member feels ownership from day one, we dismantled conventional icebreakers and focused on shared creative vulnerability:

- **The "No Jargon" Rule:** Eliminating confusing Rotaract acronyms for newcomers so no one feels left out during orientation.
- **Micro-Collaborations:** Assigning pairs of unfamiliar members to solve quick 15-minute logistical tasks together.
- **Ritualized Gratitude:** Closing every project review with a dedicated round of member appreciation before discussing project metrics.`,
    content: [
      'Belonging is often mistaken for chemistry. In reality, it can be designed through invitations, rituals and moments of real attention.',
      'The strongest clubs make space for people to arrive as they are and grow at their own pace.'
    ]
  },
  {
    id: 'future-ready',
    title: 'What We Learned From Listening to Future Leaders',
    subtitle: 'Key takeaways from Achieve Beyond 3.0: bridging academic theory with industry resilience and ethical tech leadership.',
    category: 'Leadership',
    tags: ['Leadership', 'Professional Development', 'Career Growth', 'Mentorship'],
    readingTime: '5 min read',
    excerpt: 'Five candid conversations with corporate leaders and student innovators that challenged our assumptions about career readiness and confidence.',
    author: 'Tharushi Wickramasinghe',
    authorDetails: {
      name: 'Rtr. Tharushi Wickramasinghe',
      role: 'Director of Professional Development (2025-26)',
      avatar: '/assets/leadership/directors/professionaldevelopmentdirector1.webp',
      socials: {
        linkedin: 'https://linkedin.com'
      }
    },
    date: 'Nov 28, 2025',
    year: '2025',
    image: '/assets/gallery/1000198160.jpg.webp',
    imageCaption: 'Interactive panel discussion during the Achieve Beyond industry mentorship forum.',
    popular: 840,
    likes: 160,
    body: `## The Changing Landscape of Student Ambition

Undergraduates today enter university during a period of unprecedented technological shift. With artificial intelligence reshaping entry-level software roles and economic headwinds testing traditional career paths, the questions students ask have matured dramatically.

They no longer ask simply *"how do I format my resume?"* They ask: *"How do I cultivate durable cognitive adaptability? How do I build an authentic personal voice when AI can generate standard text in seconds?"*

## Mentorship in Action

Through our signature initiative **Achieve Beyond**, we bridged over 200 students with senior engineering directors, startup founders, and design leads. The consistent takeaway from industry veterans was surprising: what separates top talent is rarely code syntax; it is how thoughtfully an engineer communicates trade-offs and collaborates across disciplines.

The next generation does not need a script. It needs rooms where questions are welcome, mentors are accessible, and trying something new is celebrated.`,
    content: [
      'The next generation does not need a script. It needs rooms where questions are welcome, mentors are accessible and trying something new is celebrated.',
      'Our role is not to hand people a map. It is to help them trust their own compass.'
    ]
  },
  {
    id: 'beyond-borders',
    title: 'A Local Club With a Global Point of View',
    subtitle: 'How student-led twin club partnerships with overseas Rotaract chapters unlock cross-cultural innovation.',
    category: 'International',
    tags: ['International', 'Partnerships', 'Global Service', 'Cultural Exchange'],
    readingTime: '4 min read',
    excerpt: 'How a few cross-border conversations evolved into a vibrant exchange of ideas, joint climate projects, and enduring international friendships.',
    author: 'Savin Fernando',
    authorDetails: {
      name: 'Rtr. Savin Fernando',
      role: 'Director of International Service (2025-26)',
      avatar: '/assets/leadership/directors/internationalservicesdirector.webp',
      socials: {
        linkedin: 'https://linkedin.com'
      }
    },
    date: 'Oct 15, 2025',
    year: '2025',
    image: '/assets/gallery/IMG_8232.webp',
    imageCaption: 'Virtual summit and twin-club collaboration with overseas Rotaract partners.',
    popular: 760,
    likes: 142,
    body: `## Connecting Beyond Oceans

International Service in a university club is often perceived as ceremonial—signing twin-club letters of understanding and exchanging flags during annual installations. But when pandemic restrictions forced global youth onto video links, we realized the potential for genuine, synchronous co-creation was limitless.

From joint hackathons tackling marine plastic pollution in the Indian Ocean to cultural culinary exchanges, our international partnerships have transformed how our members see their place in the wider world.

*The best collaborations leave everyone with more questions, more friends, and a broader sense of global responsibility.*`,
    content: [
      'International service begins by noticing that connection is already possible. A message, a shared challenge and a willingness to learn can travel further than we imagine.',
      'The best collaborations leave everyone with more questions, more friends and a broader sense of responsibility.'
    ]
  }
];

export const BLOG_CATEGORIES = [
  'All Stories',
  'Leadership',
  'Community',
  'Projects',
  'Culture',
  'Professional Development',
  'International'
];

let cachedSupabaseArticles: Article[] | null = null;

export function getCachedSupabaseArticles(includePrivate = false): Article[] | null {
  if (cachedSupabaseArticles === null) return null;
  return includePrivate
    ? cachedSupabaseArticles
    : cachedSupabaseArticles.filter((item) => item.visibility !== 'private');
}

export function setCachedSupabaseArticles(list: Article[] | null): void {
  cachedSupabaseArticles = list;
}

export async function fetchArticlesFromSupabase(): Promise<Article[] | null> {
  const { fetchSupabaseTable } = await import('./supabase');
  const rows = await fetchSupabaseTable('articles');
  if (rows === null) return null;

  const mapped: Article[] = rows.map((row) => {
    const sections = Array.isArray(row.sections) ? row.sections : [];
    const body = row.body ? String(row.body) : undefined;
    const isPrivate = row.visibility === 'private' || row.status === 'private';

    return {
      id: String(row.id),
      title: String(row.title || ''),
      subtitle: row.subtitle ? String(row.subtitle) : undefined,
      category: String(row.category || 'General'),
      tags: Array.isArray(row.tags) ? row.tags.map(String) : [],
      readingTime: String(row.reading_time || '5 min read'),
      excerpt: String(row.excerpt || ''),
      author: String(row.author_name || ''),
      authorDetails: {
        name: String(row.author_name || ''),
        role: String(row.author_role || ''),
        avatar: normalizeOptimizedAssetPath(String(row.author_avatar || '')),
        bio: row.author_bio ? String(row.author_bio) : undefined
      },
      date: String(row.published_date || ''),
      year: String(row.year || ''),
      image: normalizeOptimizedAssetPath(String(row.image_url || '')),
      imageCaption: row.image_caption ? String(row.image_caption) : undefined,
      popular: Number(row.popular_views || 0),
      likes: Number(row.likes || 0),
      saves: Number(row.saves || 0),
      visibility: isPrivate ? 'private' : 'public',
      body,
      sections: sections as ArticleSection[],
      content: body
        ? body
            .split(/\n\s*\n/)
            .map((p) => p.trim())
            .filter(Boolean)
        : []
    };
  });

  cachedSupabaseArticles = mapped;
  return mapped;
}

export function parseArticleTimestamp(article: Article): number {
  const parsed = Date.parse(article.date || '');
  if (!Number.isNaN(parsed)) return parsed;
  const fallbackYear = Number(article.year);
  if (!Number.isNaN(fallbackYear) && fallbackYear > 1900) {
    return Date.UTC(fallbackYear, 0, 1);
  }
  return 0;
}

export function sortArticlesLatest(list: Article[]): Article[] {
  return [...list].sort((a, b) => parseArticleTimestamp(b) - parseArticleTimestamp(a));
}

export function getArticles(includePrivate = false): Article[] {
  let list = ARTICLES;
  if (typeof window !== 'undefined') {
    try {
      const saved = localStorage.getItem('rotaract_admin_articles');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          list = parsed;
        }
      }
    } catch {
      // Fallback to static articles if localStorage is malformed
    }
  }
  const normalized = list.map((item) => ({
    ...item,
    image: normalizeOptimizedAssetPath(item.image || ''),
    authorDetails: {
      ...item.authorDetails,
      avatar: normalizeOptimizedAssetPath(item.authorDetails?.avatar || '')
    }
  }));
  return includePrivate ? normalized : normalized.filter((item) => item.visibility !== 'private');
}

export interface ArticleStats {
  popular: number;
  likes: number;
  saves: number;
}

let hasWarnedStatRpc = false;

export async function incrementArticleStat(
  articleId: string,
  field: 'views' | 'likes' | 'saves',
  delta: 1 | -1
): Promise<ArticleStats | null> {
  const applyDelta = (item: Article): Article => {
    if (item.id !== articleId) return item;
    if (field === 'views') {
      return { ...item, popular: Math.max(0, (item.popular || 0) + delta) };
    }
    if (field === 'likes') {
      return { ...item, likes: Math.max(0, (item.likes || 0) + delta) };
    }
    return { ...item, saves: Math.max(0, (item.saves || 0) + delta) };
  };

  if (cachedSupabaseArticles !== null) {
    cachedSupabaseArticles = cachedSupabaseArticles.map(applyDelta);
  }

  if (typeof window !== 'undefined') {
    try {
      const saved = localStorage.getItem('rotaract_admin_articles');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const updated = parsed.map((item: Article) => applyDelta(item));
          localStorage.setItem('rotaract_admin_articles', JSON.stringify(updated));
        }
      }
    } catch {
      // Ignore storage errors
    }
    window.dispatchEvent(new Event('rotaract_articles_updated'));
  }

  const { isSupabaseConfigured, supabase } = await import('./supabase');
  if (!isSupabaseConfigured) return null;

  const { data, error } = await supabase.rpc('increment_article_stat', {
    p_article_id: articleId,
    p_field: field,
    p_delta: delta
  });

  if (error) {
    if (!hasWarnedStatRpc) {
      hasWarnedStatRpc = true;
      console.warn(
        'Article stat sync RPC unavailable (run the saves column & increment_article_stat migration from supabase-schema.sql):',
        error.message
      );
    }
    return null;
  }

  const row = Array.isArray(data) ? data[0] : data;
  if (!row) return null;

  const stats: ArticleStats = {
    popular: Number(row.popular_views || 0),
    likes: Number(row.likes || 0),
    saves: Number(row.saves || 0)
  };

  if (cachedSupabaseArticles !== null) {
    cachedSupabaseArticles = cachedSupabaseArticles.map((item) =>
      item.id === articleId
        ? { ...item, popular: stats.popular, likes: stats.likes, saves: stats.saves }
        : item
    );
  }

  return stats;
}

export async function upsertArticleToSupabase(
  savedArticle: Article
): Promise<{ ok: boolean; error?: string }> {
  const { isSupabaseConfigured, supabase } = await import('./supabase');
  if (!isSupabaseConfigured) return { ok: true };

  const legacyPayload = {
    id: savedArticle.id,
    title: savedArticle.title,
    subtitle: savedArticle.subtitle || null,
    category: savedArticle.category,
    tags: savedArticle.tags || [],
    reading_time: savedArticle.readingTime || '5 min read',
    excerpt: savedArticle.excerpt || '',
    author_name: savedArticle.authorDetails?.name || savedArticle.author,
    author_role: savedArticle.authorDetails?.role || '',
    author_avatar: savedArticle.authorDetails?.avatar || '',
    author_bio: savedArticle.authorDetails?.bio || null,
    published_date: savedArticle.date,
    year: savedArticle.year,
    image_url: savedArticle.image,
    image_caption: savedArticle.imageCaption || null,
    popular_views: savedArticle.popular || 0,
    likes: savedArticle.likes || 0,
    sections: savedArticle.sections || [],
    status: 'published'
  };

  const { error } = await supabase.from('articles').upsert({
    ...legacyPayload,
    body: savedArticle.body || savedArticle.content.join('\n\n'),
    visibility: savedArticle.visibility || 'public',
    saves: savedArticle.saves || 0
  });
  if (!error) return { ok: true };

  const { error: retryErr } = await supabase.from('articles').upsert(legacyPayload);
  return retryErr ? { ok: false, error: retryErr.message } : { ok: true };
}

export async function toggleArticleVisibilityInSupabase(
  id: string,
  visibility: 'public' | 'private'
): Promise<{ ok: boolean; error?: string }> {
  const { isSupabaseConfigured, supabase } = await import('./supabase');
  if (!isSupabaseConfigured) return { ok: true };
  const { error } = await supabase.from('articles').update({ visibility }).eq('id', id);
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function deleteArticleFromSupabase(
  id: string
): Promise<{ ok: boolean; error?: string }> {
  const { isSupabaseConfigured, supabase } = await import('./supabase');
  if (!isSupabaseConfigured) return { ok: true };
  const { error } = await supabase.from('articles').delete().eq('id', id);
  return error ? { ok: false, error: error.message } : { ok: true };
}
