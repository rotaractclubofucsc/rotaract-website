
import {
  BriefcaseBusiness as BriefcaseBusinessIcon,
  Compass as CompassIcon,
  HeartHandshake as HeartHandshakeIcon,
  Lightbulb as LightbulbIcon,
  Scale as ScaleIcon,
  UsersRound as UsersRoundIcon,
  type LucideIcon
} from
  'lucide-react';

import { normalizeOptimizedAssetPath } from './optimizeImagePath';

export interface LeadershipMember {
  id?: string;
  name: string;
  role: string;
  quote: string;
  bio: string;
  image: string;
  avenue?: string;
  committee?: 'exco' | 'directors';
  linkedin?: string;
  email?: string;
  accent: string;
}

export function normalizeLinkedinUrl(url?: string): string {
  const trimmed = url?.trim() || '';
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export const EXECUTIVE_COMMITTEE: LeadershipMember[] = [
  {
    name: 'Rtr. Shamil Shiraj',
    role: 'President',
    quote: 'The future belongs to people willing to show up for one another.',
    bio: 'A people-first leader focused on turning bold ideas into shared momentum.',
    image: '/assets/leadership/exco/president.webp',
    accent: 'navy'
  },
  {
    name: 'Rtr. Murshid Akram',
    role: 'Immediate Past President',
    quote: 'Legacy is what we make possible together.',
    bio: 'Offering wisdom, continuity, and an enduring belief in youth empowerment.',
    image: '/assets/leadership/exco/IPP.webp',
    accent: 'navy'
  },
  {
    name: 'Rtr. Kumodi Rajapura',
    role: 'Secretary',
    quote: 'Clarity makes room for creativity and seamless collaboration.',
    bio: 'The detail-led heartbeat ensuring every milestone and conversation moves forward.',
    image: '/assets/leadership/exco/secretary.webp',
    accent: 'rose'
  },
  {
    name: 'Rtr. Ponmudy Vidurshan',
    role: 'Treasurer',
    quote: 'Trust is built in transparency and stewardship.',
    bio: 'A thoughtful steward making every opportunity and resource count for the club.',
    image: '/assets/leadership/exco/treasurer.webp',
    accent: 'amber'
  },
  {
    name: 'Rtr. Roshanya Philip',
    role: 'Vice President',
    quote: 'Great teams turn care into collective action.',
    bio: 'Bringing structure, optimism, and a steady hand to every club ambition.',
    image: '/assets/leadership/exco/vicepresident1.webp',
    accent: 'gold'
  },
  {
    name: 'Rtr. Ganapathi Sadurshan',
    role: 'Vice President',
    quote: 'Strength lies in unity, shared vision, and perseverance.',
    bio: 'Empowering avenues and fostering resilience across every signature project.',
    image: '/assets/leadership/exco/vicepresident2.webp',
    accent: 'amber'
  },
  {
    name: 'Rtr. Sandini Jayawardhana',
    role: 'Assistant Secretary',
    quote: 'Belonging starts with a genuine and warm welcome.',
    bio: 'Creating thoughtful connections and streamlined secretarial workflows.',
    image: '/assets/leadership/exco/assistantsecretary1.webp',
    accent: 'violet'
  },
  {
    name: 'Rtr. Hasini Jayamali',
    role: 'Assistant Secretary',
    quote: 'Dedication turns small duties into lasting excellence.',
    bio: 'Ensuring administrative coordination and member records flow with precision.',
    image: '/assets/leadership/exco/assistantsecretary2.webp',
    accent: 'sky'
  },
  {
    name: 'Rtr. Santhosh Narayanan',
    role: 'Sergeant-at-Arms',
    quote: 'Order and mutual respect create room for great fellowship.',
    bio: 'Upholding club decorum, high energy, and timeless Rotaract traditions.',
    image: '/assets/leadership/exco/seargentatarms.webp',
    accent: 'navy'
  },
  {
    name: 'Rtr. Hansi Upekka Sithumin',
    role: 'Editor',
    quote: 'Words give wings and lasting meaning to our collective purpose.',
    bio: 'Curating literary publications and articulating club milestones with finesse.',
    image: '/assets/leadership/exco/editor1.webp',
    accent: 'rose'
  },
  {
    name: 'Rtr. Vedeshan Arulmoly',
    role: 'Editor',
    quote: 'Every story told with authenticity inspires others to lead.',
    bio: 'Capturing the heart of service through insightful storytelling and journalism.',
    image: '/assets/leadership/exco/editor2.webp',
    accent: 'gold'
  },
  {
    name: 'Rtr. Akila Prabhashwara',
    role: 'Head of Media',
    quote: 'Visual artistry turns fleeting moments into enduring movements.',
    bio: 'Directing creative media, branding aesthetics, and multi-channel visual impact.',
    image: '/assets/leadership/exco/headofmedia.webp',
    accent: 'cyan'
  }
];

export const DIRECTORS: LeadershipMember[] = [
  {
    name: 'Rtr. Dasuni De Silva',
    role: 'Avenue Co-Director',
    avenue: 'Club Service',
    quote: 'Every member deserves a place to truly belong.',
    bio: 'Building fellowship through experiences that stay with people forever.',
    image: '/assets/leadership/directors/clubservicesdirector1.webp',
    accent: 'navy'
  },
  {
    name: 'Rtr. Nuha Fawzer',
    role: 'Avenue Co-Director',
    avenue: 'Club Service',
    quote: 'Fellowship is the foundation that holds all our service together.',
    bio: 'Cultivating an inviting, family-like culture across every club event.',
    image: '/assets/leadership/directors/clubservicesdirector2.webp',
    accent: 'sky'
  },
  {
    name: 'Rtr. Oshani Premachandra',
    role: 'Avenue Co-Director',
    avenue: 'Community Service',
    quote: 'Impact starts with genuine compassion close to home.',
    bio: 'Guiding grassroots action with deep empathy and sustainable solutions.',
    image: '/assets/leadership/directors/communityservicesdirector1.webp',
    accent: 'rose'
  },
  {
    name: 'Rtr. Nadeeka Kaduwela',
    role: 'Avenue Co-Director',
    avenue: 'Community Service',
    quote: 'Hands that serve touch lives that inspire our society.',
    bio: 'Mobilizing volunteer power to uplift underprivileged communities across Sri Lanka.',
    image: '/assets/leadership/directors/communityservicesdirector2.webp',
    accent: 'amber'
  },
  {
    name: 'Rtr. Sashik Thivanka',
    role: 'Avenue Co-Director',
    avenue: 'Professional Development',
    quote: 'Leadership is discovered and refined by doing.',
    bio: 'Opening doors to corporate mentors, essential skills, and brave new beginnings.',
    image: '/assets/leadership/directors/professionaldevelopmentdirector1.webp',
    accent: 'violet'
  },
  {
    name: 'Rtr. Yasuru Sandeepa',
    role: 'Avenue Co-Director',
    avenue: 'Professional Development',
    quote: 'Potential needs a platform to grow into excellence.',
    bio: 'Empowering undergraduates with industry readiness and professional networking.',
    image: '/assets/leadership/directors/professionaldevelopmentdirector2.webp',
    accent: 'gold'
  },
  {
    name: 'Rtr. Ashini Dasanayaka',
    role: 'Avenue Co-Director',
    avenue: 'Public Relations',
    quote: 'We are the stories we share and the hope we kindle.',
    bio: 'Crafting captivating public narratives that elevate the club’s voice and prestige.',
    image: '/assets/leadership/directors/publicrelationsdirector1.webp',
    accent: 'fuchsia'
  },
  {
    name: 'Rtr. Isum Hansana',
    role: 'Avenue Co-Director',
    avenue: 'Public Relations',
    quote: 'Stories move hearts and inspire communities to care.',
    bio: 'Amplifying public resonance and digital branding across diverse platforms.',
    image: '/assets/leadership/directors/publicrelationsdirector2.webp',
    accent: 'rose'
  },
  {
    name: 'Rtr. Hansika Edirisinghe',
    role: 'Avenue Director',
    avenue: 'International Service',
    quote: 'Friendship and meaningful service have no borders.',
    bio: 'Fostering global partnerships and cross-cultural exchanges across the world.',
    image: '/assets/leadership/directors/internationalservicesdirector.webp',
    accent: 'sky'
  },
  {
    name: 'Rtr. Isuru Udayanga',
    role: 'Avenue Director',
    avenue: 'Digital Services',
    quote: 'Great technology and design make human impact easier to feel.',
    bio: 'Building modern web architectures and digital tools for the club ecosystem.',
    image: '/assets/leadership/directors/digitalservicesdirector.webp',
    accent: 'cyan'
  },
  {
    name: 'Rtr. Oshadha Dhananjaya',
    role: 'Avenue Co-Director',
    avenue: 'Sports & Recreation',
    quote: 'Joy and sportsmanship build the strongest team bonds.',
    bio: 'Sparking energy, athletic spirit, and mental wellness through active events.',
    image: '/assets/leadership/directors/sportsandrecreationalactivitiesdirector1.webp',
    accent: 'orange'
  },
  {
    name: 'Rtr. Siyumi Vihansha',
    role: 'Avenue Co-Director',
    avenue: 'Sports & Recreation',
    quote: 'Passion on the field translates to resilience everywhere in life.',
    bio: 'Encouraging healthy living, tournament excitement, and team bonding.',
    image: '/assets/leadership/directors/sportsandrecreationalactivitiesdirector2.webp',
    accent: 'amber'
  },
  {
    name: 'Rtr. Chanuki Perera',
    role: 'Avenue Co-Director',
    avenue: 'Finance',
    quote: 'Transparency and integrity create enduring confidence.',
    bio: 'Ensuring financial accuracy, strategic fundraising, and budget stability.',
    image: '/assets/leadership/directors/financedirector1.webp',
    accent: 'amber'
  },
  {
    name: 'Rtr. Dulki Savindya',
    role: 'Avenue Co-Director',
    avenue: 'Finance',
    quote: 'Thoughtful stewardship turns ambitious plans into reality.',
    bio: 'Managing financial resources with precision, foresight, and accountability.',
    image: '/assets/leadership/directors/financedirector2.webp',
    accent: 'gold'
  }
];


export const LEADERSHIP_VALUES: { title: string; text: string; icon: LucideIcon; }[] = [
  { title: 'Service Above Self', text: 'We lead with generosity, not ego.', icon: HeartHandshakeIcon },
  { title: 'Leadership', text: 'We grow through responsibility and action.', icon: CompassIcon },
  { title: 'Fellowship', text: 'We turn individual energy into shared strength.', icon: UsersRoundIcon },
  { title: 'Integrity', text: 'We make choices that earn lasting trust.', icon: ScaleIcon },
  { title: 'Innovation', text: 'We stay curious about what could work better.', icon: LightbulbIcon },
  { title: 'Community Impact', text: 'We measure success by the good that remains.', icon: BriefcaseBusinessIcon }];


export const LEADERSHIP_MILESTONES = [
  { date: 'Aug 2025', title: 'Installation Ceremony', text: 'A new board takes the pledge to lead the 2025/26 term with purpose.' },
  { date: 'Sep 2025', title: 'Leadership Lab', text: 'Executive committee and directors align around club culture, goals and service.' },
  { date: 'Dec 2025', title: 'First 100 days', text: 'Four signature initiatives prove how far coordinated care can travel.' },
  { date: 'May 2026', title: 'Annual Showcase', text: 'The team celebrates the stories, partnerships and lives behind a year of impact.' }];

export async function fetchLeadershipFromSupabase(): Promise<LeadershipMember[] | null> {
  const { fetchSupabaseRows } = await import('./supabase');
  const rows = await fetchSupabaseRows('leadership_members');
  if (!rows.length) return null;

  const localMembers = getLeadershipMembers();
  const byId = new Map<string, LeadershipMember>();
  const byName = new Map<string, LeadershipMember>();
  localMembers.forEach((m) => {
    if (m.id) byId.set(m.id, m);
    byName.set(m.name.trim().toLowerCase(), m);
  });

  return rows
    .slice()
    .sort((a, b) => Number(a.order_index || 0) - Number(b.order_index || 0))
    .map((row) => {
      const id = String(row.id);
      const name = String(row.name || '');
      const localFallback = byId.get(id) || byName.get(name.trim().toLowerCase());
      const linkedinRaw = row.linkedin_url
        ? String(row.linkedin_url)
        : row.linkedin
          ? String(row.linkedin)
          : localFallback?.linkedin;
      const emailRaw = row.email ? String(row.email) : localFallback?.email;

      return {
        id,
        name,
        role: String(row.role || ''),
        quote: String(row.quote || ''),
        bio: String(row.bio || ''),
        image: normalizeOptimizedAssetPath(String(row.image_url || '')),
        avenue: row.avenue ? String(row.avenue) : undefined,
        committee: row.committee === 'directors' ? 'directors' : 'exco',
        linkedin: linkedinRaw?.trim() || undefined,
        email: emailRaw?.trim() || undefined,
        accent: 'navy'
      };
    });
}

export function getLeadershipMembers(): LeadershipMember[] {
  const defaults: LeadershipMember[] = [
    ...EXECUTIVE_COMMITTEE.map((m, idx) => ({
      ...m,
      id: m.id || `exco-${idx + 1}`,
      committee: 'exco' as const
    })),
    ...DIRECTORS.map((m, idx) => ({
      ...m,
      id: m.id || `dir-${idx + 1}`,
      committee: 'directors' as const
    }))
  ];
  if (typeof window === 'undefined') return defaults;
  try {
    const saved = localStorage.getItem('rotaract_admin_leadership');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((m: LeadershipMember, idx: number) => ({
          ...m,
          id: m.id || `leader-${idx + 1}`,
          image: normalizeOptimizedAssetPath(m.image || ''),
          committee: m.committee || (m.avenue ? 'directors' : 'exco'),
          linkedin: m.linkedin?.trim() || undefined,
          email: m.email?.trim() || undefined
        }));
      }
    }
  } catch {
    // Fallback
  }
  return defaults;
}

export async function upsertLeadershipMemberToSupabase(
  member: LeadershipMember,
  orderIndex = 0
): Promise<{ ok: boolean; error?: string }> {
  const { isSupabaseConfigured, supabase } = await import('./supabase');
  if (!isSupabaseConfigured) return { ok: true };

  const legacyPayload = {
    id: member.id || `leader-${Date.now()}`,
    name: member.name,
    role: member.role,
    avenue: member.avenue || null,
    committee: member.committee || 'directors',
    image_url: member.image,
    quote: member.quote,
    bio: member.bio,
    linkedin_url: member.linkedin || null,
    order_index: orderIndex
  };

  const { error } = await supabase.from('leadership_members').upsert({
    ...legacyPayload,
    email: member.email || null
  });
  if (!error) return { ok: true };

  const { error: retryErr } = await supabase.from('leadership_members').upsert(legacyPayload);
  return retryErr ? { ok: false, error: retryErr.message } : { ok: true };
}

export async function syncLeadershipOrderToSupabase(
  list: LeadershipMember[]
): Promise<{ ok: boolean; error?: string }> {
  const { isSupabaseConfigured, supabase } = await import('./supabase');
  if (!isSupabaseConfigured || !list.length) return { ok: true };
  const rows = list.map((m, idx) => ({
    id: m.id || `leader-${idx + 1}`,
    name: m.name,
    role: m.role,
    avenue: m.avenue || null,
    committee: m.committee || 'directors',
    image_url: m.image,
    quote: m.quote,
    bio: m.bio,
    linkedin_url: m.linkedin || null,
    email: m.email || null,
    order_index: idx
  }));
  const { error } = await supabase.from('leadership_members').upsert(rows);
  if (!error) return { ok: true };
  const legacyRows = rows.map(({ email: _e, ...rest }) => rest);
  const { error: retryErr } = await supabase.from('leadership_members').upsert(legacyRows);
  return retryErr ? { ok: false, error: retryErr.message } : { ok: true };
}

export async function deleteLeadershipMemberFromSupabase(
  id: string
): Promise<{ ok: boolean; error?: string }> {
  const { isSupabaseConfigured, supabase } = await import('./supabase');
  if (!isSupabaseConfigured) return { ok: true };
  const { error } = await supabase.from('leadership_members').delete().eq('id', id);
  return error ? { ok: false, error: error.message } : { ok: true };
}