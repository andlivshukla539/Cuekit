import type { Metadata } from 'next'
import { Studio } from '@/components/cuekit/studio'

export const metadata: Metadata = {
  title: 'CueKit Studio — Package Your Next Release',
  description:
    'Turn a short film or song concept into YouTube titles, a publish-ready description, curated hashtags, and a thumbnail preview.',
}

export default function StudioPage() {
  return <Studio />
}
