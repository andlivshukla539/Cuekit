import { LandingHero } from '@/components/cuekit/landing-hero'
import { SiteHeader } from '@/components/cuekit/studio-header'

export default function Page() {
  return (
    <div className="min-h-dvh">
      <SiteHeader variant="landing" />
      <LandingHero />
    </div>
  )
}
