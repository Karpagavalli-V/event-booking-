import categoryConferencesImg from '../assets/category-conferences.jpg';
import categoryEntertainmentImg from '../assets/category-entertainment.jpg';
import categoryMusicImg from '../assets/category-music.jpg';
import categorySportsImg from '../assets/category-sports.jpg';
import categoryStartupsImg from '../assets/category-startups.jpg';
import categoryTechImg from '../assets/category-tech.jpg';
import categoryWorkshopsImg from '../assets/category-workshops.jpg';

export interface PosterTheme {
  label: string;
  surfaceClass: string;
  accentHex: string;
  secondaryHex: string;
  motif:
    | 'music'
    | 'tech'
    | 'conference'
    | 'workshop'
    | 'comedy'
    | 'sports'
    | 'business'
    | 'education'
    | 'general';
}

export interface FeaturedCategoryItem {
  id: string;
  title: string;
  filterValue: string;
  description: string;
  image: string;
  accentLabel: string;
}

export const FEATURED_CATEGORIES: FeaturedCategoryItem[] = [
  {
    id: 'music',
    title: 'Music & Concerts',
    filterValue: 'Music',
    description: 'Live arena tours, acoustic evenings, and late-night festival sets.',
    image: categoryMusicImg,
    accentLabel: 'Live Sound',
  },
  {
    id: 'tech',
    title: 'Technology',
    filterValue: 'Technology',
    description: 'Engineering summits, AI keynotes, and interactive developer meetups.',
    image: categoryTechImg,
    accentLabel: 'Builders & Code',
  },
  {
    id: 'conferences',
    title: 'Conferences',
    filterValue: 'Conferences',
    description: 'Leadership forums, fireside discussions, and industry symposiums.',
    image: categoryConferencesImg,
    accentLabel: 'Keynote Stages',
  },
  {
    id: 'workshops',
    title: 'Workshops',
    filterValue: 'Workshops',
    description: 'Hands-on studios, design sprints, and collaborative craft sessions.',
    image: categoryWorkshopsImg,
    accentLabel: 'Interactive Labs',
  },
  {
    id: 'entertainment',
    title: 'Entertainment',
    filterValue: 'Entertainment',
    description: 'Stand-up showcases, intimate theatre acts, and curated nightlife.',
    image: categoryEntertainmentImg,
    accentLabel: 'After Dark',
  },
];

export const DISCOVERY_CATEGORIES: FeaturedCategoryItem[] = [
  {
    id: 'disc-music',
    title: 'Music',
    filterValue: 'Music',
    description: 'Symphonic nights, acoustic sets, and indie concerts.',
    image: categoryMusicImg,
    accentLabel: 'Concerts',
  },
  {
    id: 'disc-tech',
    title: 'Technology',
    filterValue: 'Technology',
    description: 'Systems architecture, cloud, and AI builder days.',
    image: categoryTechImg,
    accentLabel: 'Engineering',
  },
  {
    id: 'disc-workshops',
    title: 'Workshops',
    filterValue: 'Workshops',
    description: 'Hands-on coding, database, and craft studios.',
    image: categoryWorkshopsImg,
    accentLabel: 'Labs',
  },
  {
    id: 'disc-conferences',
    title: 'Conferences',
    filterValue: 'Conferences',
    description: 'Design forums, SRE talks, and executive stages.',
    image: categoryConferencesImg,
    accentLabel: 'Summits',
  },
  {
    id: 'disc-sports',
    title: 'Sports',
    filterValue: 'Sports',
    description: 'Evening city runs, racquet classics, and fitness.',
    image: categorySportsImg,
    accentLabel: 'Arenas',
  },
  {
    id: 'disc-entertainment',
    title: 'Entertainment',
    filterValue: 'Entertainment',
    description: 'Comedy collectives, theatre, and spoken arts.',
    image: categoryEntertainmentImg,
    accentLabel: 'Live Arts',
  },
];

export const DISCOVERY_CITIES = [
  'Chennai',
  'Bengaluru',
  'Coimbatore',
  'Hyderabad',
  'Mumbai',
  'Delhi',
] as const;

export function getCategoryPhotography(category: string): string {
  const normalized = category.trim().toLowerCase();
  if (/music|concert|jazz|dj|fest|band|acoustic|synth/.test(normalized)) {
    return categoryMusicImg;
  }
  if (/tech|software|code|ai|cloud|dev|cyber|hack/.test(normalized)) {
    return categoryTechImg;
  }
  if (/sport|run|marathon|badminton|cricket|fitness|arena|stadium/.test(normalized)) {
    return categorySportsImg;
  }
  if (/startup|founder|pitch|venture|business|fintech|commerce|smb/.test(normalized)) {
    return categoryStartupsImg;
  }
  if (/conf|summit|keynote|leadership|forum/.test(normalized)) {
    return categoryConferencesImg;
  }
  if (/workshop|bootcamp|class|studio|design|craft|education|seminar|lab/.test(normalized)) {
    return categoryWorkshopsImg;
  }
  if (/comedy|standup|theatre|drama|night|entertain|storytelling/.test(normalized)) {
    return categoryEntertainmentImg;
  }
  return categoryConferencesImg;
}

const CATEGORY_THEMES: Record<PosterTheme['motif'], PosterTheme> = {
  music: {
    label: 'Live Music & Concerts',
    surfaceClass: 'from-[#2a1222] via-[#171226] to-[#111118]',
    accentHex: '#f43f5e',
    secondaryHex: '#f59e0b',
    motif: 'music',
  },
  tech: {
    label: 'Tech & Engineering',
    surfaceClass: 'from-[#132238] via-[#131828] to-[#111118]',
    accentHex: '#38bdf8',
    secondaryHex: '#818cf8',
    motif: 'tech',
  },
  conference: {
    label: 'Summits & Keynotes',
    surfaceClass: 'from-[#271b12] via-[#1c1619] to-[#111118]',
    accentHex: '#f59e0b',
    secondaryHex: '#fb7185',
    motif: 'conference',
  },
  workshop: {
    label: 'Hands-On Workshop',
    surfaceClass: 'from-[#112622] via-[#121922] to-[#111118]',
    accentHex: '#34d399',
    secondaryHex: '#2dd4bf',
    motif: 'workshop',
  },
  comedy: {
    label: 'Comedy & Nightlife',
    surfaceClass: 'from-[#2a162a] via-[#1b1322] to-[#111118]',
    accentHex: '#e879f9',
    secondaryHex: '#f43f5e',
    motif: 'comedy',
  },
  sports: {
    label: 'Sports & Arenas',
    surfaceClass: 'from-[#142620] via-[#131b26] to-[#111118]',
    accentHex: '#22c55e',
    secondaryHex: '#38bdf8',
    motif: 'sports',
  },
  business: {
    label: 'Startups & Business',
    surfaceClass: 'from-[#241c13] via-[#171722] to-[#111118]',
    accentHex: '#f59e0b',
    secondaryHex: '#10b981',
    motif: 'business',
  },
  education: {
    label: 'Learning & Seminars',
    surfaceClass: 'from-[#162235] via-[#151824] to-[#111118]',
    accentHex: '#60a5fa',
    secondaryHex: '#34d399',
    motif: 'education',
  },
  general: {
    label: 'Featured Experience',
    surfaceClass: 'from-[#23151d] via-[#161622] to-[#111118]',
    accentHex: '#fb7185',
    secondaryHex: '#fbbf24',
    motif: 'general',
  },
};

export function getPosterTheme(category: string): PosterTheme {
  const normalized = category.trim().toLowerCase();
  if (/music|concert|jazz|dj|fest|band|acoustic|synth/.test(normalized)) {
    return CATEGORY_THEMES.music;
  }
  if (/tech|software|code|ai|cloud|dev|cyber|hack/.test(normalized)) {
    return CATEGORY_THEMES.tech;
  }
  if (/sport|run|marathon|badminton|cricket|fitness|arena/.test(normalized)) {
    return CATEGORY_THEMES.sports;
  }
  if (/startup|founder|pitch|venture|business|fintech|commerce/.test(normalized)) {
    return CATEGORY_THEMES.business;
  }
  if (/education|bootcamp|seminar|learn|academy/.test(normalized)) {
    return CATEGORY_THEMES.education;
  }
  if (/conf|summit|keynote|leadership|forum/.test(normalized)) {
    return CATEGORY_THEMES.conference;
  }
  if (/workshop|class|studio|design|craft|lab/.test(normalized)) {
    return CATEGORY_THEMES.workshop;
  }
  if (/comedy|standup|theatre|drama|night|entertain|storytelling/.test(normalized)) {
    return CATEGORY_THEMES.comedy;
  }
  return CATEGORY_THEMES.general;
}

export function formatShortDateChip(isoDate: string): { month: string; day: string } {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return { month: 'TBD', day: '--' };
  }
  return {
    month: parsed.toLocaleString('en-US', { month: 'short' }).toUpperCase(),
    day: String(parsed.getDate()).padStart(2, '0'),
  };
}
