import ComingSoon from '../_soon'

export default function Page() {
  return (
    <ComingSoon
      title="Farmer Social"
      tagline="Share wins, ask questions, learn from other farmers in your Panchayat and beyond."
      features={[
        'Feed of posts from farmers in your region',
        'Expert posts from verified Mentors tagged EXPERT',
        'Groups by crop (Wheat Node, Organic Gurus, Mandi Daily)',
        'Direct messages to other farmers and mentors',
        'Write and share your own success stories and problems',
      ]}
    />
  )
}
