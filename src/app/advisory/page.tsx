import ComingSoon from '../_soon'

export default function Page() {
  return (
    <ComingSoon
      title="Advisory Hub"
      tagline="Vetted fertilizers, pesticides, seeds, and growth boosters — ranked for your crops."
      features={[
        'Fertilizer guide with cost per acre and expected yield',
        'Pesticide and medicine catalogue with safety ratings',
        'Seed and sapling listings from verified vendors',
        'Compare pool — side-by-side product comparison',
        'Personalised recommendations from your Mentor and Sahay AI',
      ]}
    />
  )
}
