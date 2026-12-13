import { Event, type IEvent } from '../models/Event';
import { isMongoDuplicateKeyError } from '../utils/validation';

export interface DemoEventSeedDefinition {
  eventCode: string;
  name: string;
  venue: string;
  city: string;
  category: string;
  description: string;
  daysAhead: number;
  hourUtc: number;
  minuteUtc: number;
  price: number;
  availableSeats: number;
  isFeatured: boolean;
  isTrending: boolean;
}

export interface DemoSeedResult {
  totalDefined: number;
  insertedCount: number;
  skippedCount: number;
  insertedCodes: string[];
  skippedCodes: string[];
}

export const DEMO_EVENTS_CATALOG: readonly DemoEventSeedDefinition[] = [
  {
    eventCode: 'SP-BLR-TEC-01',
    name: 'Craftsmanship & Systems Architecture Summit',
    venue: 'NIMHANS Convention Centre',
    city: 'Bengaluru',
    category: 'Technology',
    description:
      'Full-day engineering conference exploring distributed systems, clean software craftsmanship, observability, and practical database reliability across four curated technical tracks.',
    daysAhead: 6,
    hourUtc: 4,
    minuteUtc: 0,
    price: 1799,
    availableSeats: 160,
    isFeatured: true,
    isTrending: false,
  },
  {
    eventCode: 'SP-MUM-MUS-02',
    name: 'Monsoon Echoes: Indie & Acoustic Night',
    venue: 'Royal Opera House Auditorium',
    city: 'Mumbai',
    category: 'Music',
    description:
      'An intimate candlelit evening showcasing live acoustic duos, brass strings, and contemporary indie vocalists engineered for warm auditorium acoustics.',
    daysAhead: 8,
    hourUtc: 14,
    minuteUtc: 0,
    price: 1299,
    availableSeats: 95,
    isFeatured: true,
    isTrending: true,
  },
  {
    eventCode: 'SP-DEL-CNF-03',
    name: 'India Cloud & Platform Engineering Forum',
    venue: 'Bharat Mandapam Hall 3',
    city: 'Delhi',
    category: 'Conferences',
    description:
      'Architects, SRE leads, and platform teams share field notes on multi-region resilience, cost-efficient Kubernetes operations, and developer experience tooling.',
    daysAhead: 11,
    hourUtc: 4,
    minuteUtc: 30,
    price: 2499,
    availableSeats: 220,
    isFeatured: true,
    isTrending: false,
  },
  {
    eventCode: 'SP-CHN-MUS-04',
    name: 'Carnatic Meets Jazz: Madras Amphitheatre Live',
    venue: 'Sir Mutha Venkatasubba Rao Concert Hall',
    city: 'Chennai',
    category: 'Music',
    description:
      'Cross-genre concert blending classical ragas, electric bass, and percussion ensembles across two 75-minute live sets with a sunset foyer intermission.',
    daysAhead: 13,
    hourUtc: 13,
    minuteUtc: 30,
    price: 999,
    availableSeats: 9,
    isFeatured: false,
    isTrending: true,
  },
  {
    eventCode: 'SP-HYD-TEC-05',
    name: 'Applied AI & Security Engineering Day',
    venue: 'T-Hub Phase 2 Main Stage',
    city: 'Hyderabad',
    category: 'Technology',
    description:
      'Practitioner-led talks covering LLM evaluation pipelines, API security hardening, threat modeling, and latency optimization for modern web services.',
    daysAhead: 15,
    hourUtc: 4,
    minuteUtc: 30,
    price: 1499,
    availableSeats: 140,
    isFeatured: false,
    isTrending: true,
  },
  {
    eventCode: 'SP-CJB-WRK-06',
    name: 'Hands-On TypeScript & Automated Testing Workshop',
    venue: 'CODISSIA Learning Studio B',
    city: 'Coimbatore',
    category: 'Workshops',
    description:
      'Bring your laptop for a guided six-hour studio focused on strict TypeScript modeling, Red-Green-Refactor TDD workflows, API integration testing, and clean refactoring.',
    daysAhead: 18,
    hourUtc: 4,
    minuteUtc: 0,
    price: 799,
    availableSeats: 42,
    isFeatured: false,
    isTrending: true,
  },
  {
    eventCode: 'SP-CHN-SPT-07',
    name: 'Marina Coastal Twilight 10K & Fitness Expo',
    venue: 'Island Grounds Athletics Pavilion',
    city: 'Chennai',
    category: 'Sports',
    description:
      'Timed coastal evening community run paired with recovery coaching sessions, hydration clinics, and warm-up mobility drills overlooking the seafront.',
    daysAhead: 21,
    hourUtc: 12,
    minuteUtc: 30,
    price: 650,
    availableSeats: 280,
    isFeatured: false,
    isTrending: false,
  },
  {
    eventCode: 'SP-BLR-STR-08',
    name: 'Indiranagar Builders & Seed Pitch Night',
    venue: '91springboard Auditorium Stage',
    city: 'Bengaluru',
    category: 'Startups',
    description:
      'Eight early-stage SaaS and developer-tool founders present live product demos followed by candid architecture Q&A and open builder networking.',
    daysAhead: 24,
    hourUtc: 13,
    minuteUtc: 0,
    price: 499,
    availableSeats: 80,
    isFeatured: false,
    isTrending: false,
  },
  {
    eventCode: 'SP-MUM-ENT-09',
    name: 'After-Hours Comedy & Improv Collective',
    venue: 'Bandra Studio Theatre',
    city: 'Mumbai',
    category: 'Entertainment',
    description:
      'Saturday night showcase featuring five observational stand-up comics and a fast-paced ensemble improv finale in a 150-seat intimate theatre.',
    daysAhead: 26,
    hourUtc: 14,
    minuteUtc: 30,
    price: 699,
    availableSeats: 64,
    isFeatured: false,
    isTrending: false,
  },
  {
    eventCode: 'SP-HYD-CNF-10',
    name: 'Deccan Product Design & Systems Conference',
    venue: 'HICC Novotel Grand Ballroom',
    city: 'Hyderabad',
    category: 'Conferences',
    description:
      'Product designers, frontend architects, and UX researchers examine design token governance, inclusive accessibility audits, and interactive prototyping.',
    daysAhead: 29,
    hourUtc: 4,
    minuteUtc: 0,
    price: 2199,
    availableSeats: 190,
    isFeatured: false,
    isTrending: false,
  },
  {
    eventCode: 'SP-CJB-EDU-11',
    name: 'Data Structures & Backend Craft Bootcamp',
    venue: 'PSG Innovation Hub Hall',
    city: 'Coimbatore',
    category: 'Education',
    description:
      'Interactive weekend seminar tailored for graduating engineers and apprentices covering indexing strategies, HTTP semantics, and clean domain design.',
    daysAhead: 32,
    hourUtc: 4,
    minuteUtc: 30,
    price: 450,
    availableSeats: 110,
    isFeatured: false,
    isTrending: false,
  },
  {
    eventCode: 'SP-DEL-ENT-12',
    name: 'Capital Stage: Storytelling & Spoken Arts Gala',
    venue: 'Kamani Cultural Auditorium',
    city: 'Delhi',
    category: 'Entertainment',
    description:
      'Curated evening of theatrical monologues, bilingual spoken-word performances, and live chamber percussion under classic proscenium lighting.',
    daysAhead: 35,
    hourUtc: 13,
    minuteUtc: 30,
    price: 899,
    availableSeats: 130,
    isFeatured: false,
    isTrending: false,
  },
  {
    eventCode: 'SP-CHN-WRK-13',
    name: 'MongoDB Transactions & Schema Modeling Lab',
    venue: 'Tidel Park Seminar Wing 2',
    city: 'Chennai',
    category: 'Workshops',
    description:
      'Deep-dive practical session walking through compound indexes, atomic conditional updates, idempotent API design, and replica-set ACID transactions.',
    daysAhead: 38,
    hourUtc: 5,
    minuteUtc: 0,
    price: 1099,
    availableSeats: 36,
    isFeatured: false,
    isTrending: false,
  },
  {
    eventCode: 'SP-MUM-BUS-14',
    name: 'Modern Commerce & Fintech Leadership Forum',
    venue: 'Jio World Convention Suite 4',
    city: 'Mumbai',
    category: 'Business',
    description:
      'Executive panels and fireside dialogues covering compliant digital payments, B2B supply orchestration, and sustainable fintech unit economics.',
    daysAhead: 42,
    hourUtc: 4,
    minuteUtc: 30,
    price: 3200,
    availableSeats: 150,
    isFeatured: false,
    isTrending: false,
  },
  {
    eventCode: 'SP-HYD-STR-15',
    name: 'Cyberabad DeepTech & Climate Founders Meetup',
    venue: 'Gachibowli Makers Loft',
    city: 'Hyderabad',
    category: 'Startups',
    description:
      'Hardware-software founders and seed operators examine robotics prototyping, industrial energy telemetry, and early enterprise go-to-market lessons.',
    daysAhead: 46,
    hourUtc: 12,
    minuteUtc: 30,
    price: 599,
    availableSeats: 70,
    isFeatured: false,
    isTrending: false,
  },
  {
    eventCode: 'SP-DEL-SPT-16',
    name: 'NCR Indoor Badminton & Table Tennis Classic',
    venue: 'Siri Fort Sports Arena Court 1',
    city: 'Delhi',
    category: 'Sports',
    description:
      'Weekend regional club invitational featuring mixed doubles exhibition matches, coaching clinics, and courtside spectator seating.',
    daysAhead: 50,
    hourUtc: 11,
    minuteUtc: 30,
    price: 550,
    availableSeats: 210,
    isFeatured: false,
    isTrending: false,
  },
  {
    eventCode: 'SP-BLR-MUS-17',
    name: 'Garden City Electronic & Synth Orchestra',
    venue: 'Jayamahal Palace Pavilion',
    city: 'Bengaluru',
    category: 'Music',
    description:
      'Open-air nocturnal performance combining analog modular synthesizers, live brass, and choreographed projection lighting beneath heritage trees.',
    daysAhead: 55,
    hourUtc: 13,
    minuteUtc: 45,
    price: 1599,
    availableSeats: 175,
    isFeatured: false,
    isTrending: false,
  },
  {
    eventCode: 'SP-CJB-BUS-18',
    name: 'South India Manufacturing & SMB Digital Summit',
    venue: 'Le Meridien Convention Atrium',
    city: 'Coimbatore',
    category: 'Business',
    description:
      'Operations leaders and ERP builders share grounded case studies on factory floor automation, export logistics visibility, and team upskilling.',
    daysAhead: 60,
    hourUtc: 4,
    minuteUtc: 30,
    price: 1199,
    availableSeats: 125,
    isFeatured: false,
    isTrending: false,
  },
];

function computeFutureDate(baseTimeMs: number, def: DemoEventSeedDefinition): Date {
  const target = new Date(baseTimeMs + def.daysAhead * 86_400_000);
  target.setUTCHours(def.hourUtc, def.minuteUtc, 0, 0);
  if (target.getTime() <= baseTimeMs) {
    target.setUTCDate(target.getUTCDate() + 1);
  }
  return target;
}

/**
 * Safely inserts synthetic upcoming StagePass demo events for local/development exploration.
 * Never deletes existing events, never touches bookings or users, and skips any eventCode already present.
 */
export async function seedDemoEvents(now: Date = new Date()): Promise<DemoSeedResult> {
  const codes = DEMO_EVENTS_CATALOG.map((item) => item.eventCode);
  const existingDocs = await Event.find({ eventCode: { $in: codes } })
    .select('eventCode')
    .lean();

  const existingCodeSet = new Set(
    existingDocs.map((doc) => String(doc.eventCode).toUpperCase()),
  );

  const docsToInsert: Array<Omit<IEvent, 'createdAt' | 'updatedAt'>> = [];
  const skippedCodes: string[] = [];

  for (const item of DEMO_EVENTS_CATALOG) {
    if (existingCodeSet.has(item.eventCode)) {
      skippedCodes.push(item.eventCode);
      continue;
    }

    docsToInsert.push({
      eventCode: item.eventCode,
      name: item.name,
      venue: item.venue,
      city: item.city,
      category: item.category,
      description: item.description,
      dateTime: computeFutureDate(now.getTime(), item),
      price: item.price,
      availableSeats: item.availableSeats,
      isFeatured: item.isFeatured,
      isTrending: item.isTrending,
    });
  }

  let insertedCodes: string[] = [];
  if (docsToInsert.length > 0) {
    try {
      const inserted = await Event.insertMany(docsToInsert, { ordered: false });
      insertedCodes = inserted.map((doc) => doc.eventCode);
    } catch (error) {
      if (!isMongoDuplicateKeyError(error)) {
        throw error;
      }
      const afterInsert = await Event.find({ eventCode: { $in: codes } })
        .select('eventCode')
        .lean();
      const postCodes = new Set(afterInsert.map((doc) => String(doc.eventCode).toUpperCase()));
      insertedCodes = docsToInsert
        .map((doc) => doc.eventCode)
        .filter((code) => postCodes.has(code));
    }
  }

  return {
    totalDefined: DEMO_EVENTS_CATALOG.length,
    insertedCount: insertedCodes.length,
    skippedCount: skippedCodes.length,
    insertedCodes,
    skippedCodes,
  };
}
