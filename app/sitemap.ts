import { MetadataRoute } from 'next'
import { CONTENT_REGISTRY, type ContentNode } from '@/lib/content-registry'
import { LESSON_TEMPLATE_UPDATED } from '@/lib/content-seo'
import { INTERVIEW_PROMPTS } from '@/lib/interview-sessions'
import { SITE_URL } from '@/lib/site-config'

type Hub = { path: string; section?: ContentNode['section']; priority: number; changeFrequency: 'weekly' | 'monthly' }

// Hubs list their section's lessons, so a hub changes when its newest lesson does. Google only
// trusts <lastmod> on sites whose dates are accurate: never stamp a page with the build time.
const HUBS: Hub[] = [
  { path: '', priority: 1, changeFrequency: 'weekly' },
  { path: '/fundamentals', section: 'fundamentals', priority: 0.9, changeFrequency: 'weekly' },
  { path: '/genai', section: 'genai', priority: 0.9, changeFrequency: 'weekly' },
  { path: '/ml-systems', section: 'ml-systems', priority: 0.9, changeFrequency: 'weekly' },
  { path: '/technology', section: 'technology', priority: 0.9, changeFrequency: 'weekly' },
  { path: '/case-studies', section: 'case-studies', priority: 0.8, changeFrequency: 'weekly' },
  { path: '/practice', section: 'practice', priority: 0.8, changeFrequency: 'weekly' },
  { path: '/reference', section: 'reference', priority: 0.7, changeFrequency: 'monthly' },
  { path: '/tools', section: 'tools', priority: 0.7, changeFrequency: 'monthly' },
]

// Pages outside the content registry. They have no tracked edit date, so they send no <lastmod>
// rather than a guessed one.
const STANDALONE_PATHS = [
  '/learn',
  '/quiz',
  '/gym',
  ...INTERVIEW_PROMPTS.map(prompt => `/gym/${encodeURIComponent(prompt.id)}`),
  '/patterns',
  '/workshop',
  '/workshop/system-design',
  '/workshop/architecture-decisions',
  '/roadmap',
  '/privacy',
]

const lessonUpdated = (node: ContentNode) =>
  node.seo.lastModified > LESSON_TEMPLATE_UPDATED ? node.seo.lastModified : LESSON_TEMPLATE_UPDATED

export default function sitemap(): MetadataRoute.Sitemap {
  const active = CONTENT_REGISTRY.filter(content => content.status === 'active')
  const newest = (nodes: ContentNode[]) =>
    new Date(Math.max(...nodes.map(node => lessonUpdated(node).getTime())))

  const hubPages: MetadataRoute.Sitemap = HUBS.map(hub => ({
    url: `${SITE_URL}${hub.path}`,
    lastModified: newest(hub.section ? active.filter(node => node.section === hub.section) : active),
    changeFrequency: hub.changeFrequency,
    priority: hub.priority,
  }))

  const contentPages: MetadataRoute.Sitemap = active.map(content => ({
    url: `${SITE_URL}${content.path}`,
    lastModified: lessonUpdated(content),
    changeFrequency: content.seo.changeFreq,
    priority: content.seo.priority,
  }))

  const standalonePages: MetadataRoute.Sitemap = STANDALONE_PATHS.map(path => ({
    url: `${SITE_URL}${path}`,
  }))

  return [...hubPages, ...standalonePages, ...contentPages]
}
