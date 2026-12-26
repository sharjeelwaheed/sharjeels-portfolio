import { SOCIAL_LINKS } from '@/utils/constants'

/* Every cover is a real screenshot or asset from the project
   (see public/work/). Each needs x.webp AND x-900.webp. */
export type ProjectId = 'haqooqi' | 'caffero' | 'eduplan' | 'aurio' | 'design'

export type Project = {
  id: ProjectId
  name: string
  category: string
  desc: string
  tags: string[]
  url: string
  cta: string
  /** aspect = width / height of the artwork */
  main: { src: string; alt: string; aspect: number }
}

export const PROJECTS: Project[] = [
  {
    id: 'haqooqi',
    name: 'Haqooqi Madadgar',
    category: 'AI legal assistant',
    desc: 'Free legal help for people in Pakistan. Ask in Urdu, English or Roman Urdu and it answers from Pakistani law, helps with documents and explains how the courts work.',
    tags: ['AI assistant', 'Urdu and English', 'Legal documents'],
    url: 'https://haqooqi-madadgar.vercel.app/',
    cta: 'Visit live site',
    main: { src: '/work/haqooqi.webp', alt: 'Haqooqi Madadgar cover: AI legal help in Urdu, Punjabi and English', aspect: 1.6 },
  },
  {
    id: 'caffero',
    name: 'Caffero',
    category: 'Café website and shop',
    desc: 'A café site with a full menu, product pages, store locations, rewards and a cart.',
    tags: ['Menu and products', 'Store locations', 'Cart'],
    url: 'https://caffero-coffee.web.app/',
    cta: 'Visit live site',
    main: { src: '/work/caffero.webp', alt: 'Caffero home page: Always Fresh, Always Delicious', aspect: 1.6 },
  },
  {
    id: 'eduplan',
    name: 'EduPlan AI',
    category: 'Lesson planner for teachers',
    desc: 'Describe your class and get a structured lesson plan built on Bloom’s Taxonomy, ready to export as a PDF.',
    tags: ['AI generation', '5 teaching styles', 'PDF export'],
    // TODO: replace with the live EduPlan AI URL
    url: `${SOCIAL_LINKS.github}/eduplan-ai`,
    cta: 'View on GitHub',
    main: { src: '/work/eduplan.webp', alt: 'EduPlan AI home page: Build Perfect Lesson Plans', aspect: 1.6 },
  },
  {
    id: 'aurio',
    name: 'Aurio',
    category: 'Music app concept',
    desc: 'A concept for a music streaming app: eight key screens and a prototype you can click through.',
    tags: ['Mobile app', 'Design system', 'Prototype'],
    url: 'https://sharjeel-portfolio-neon.vercel.app/Aurio%20Case%20Study.html',
    cta: 'Read case study',
    main: { src: '/work/aurio.webp', alt: 'Aurio case study: The future of music listening experience', aspect: 1.6 },
  },
  {
    id: 'design',
    name: 'Design portfolio',
    category: 'Interfaces, posters and branding',
    desc: 'My design work in one place: interfaces, posters, brand identities and editorial pieces.',
    tags: ['UI/UX', 'Branding', 'Posters'],
    url: 'https://sharjeel-portfolio-neon.vercel.app/',
    cta: 'Visit portfolio',
    main: { src: '/work/uxfolio.webp', alt: 'Design portfolio poster: The code is always writing a new story', aspect: 1.6 },
  },
]
