import { NextResponse } from 'next/server'

const RESOURCE_ID = '9ef84268-d588-465a-a308-a864a43d0070'
const BASE_URL = `https://api.data.gov.in/resource/${RESOURCE_ID}`

export const revalidate = 1800

type AgmarknetRow = {
  state: string
  district: string
  market: string
  commodity: string
  variety: string
  arrival_date: string
  min_price: string
  max_price: string
  modal_price: string
}

export async function GET(req: Request) {
  const url = new URL(req.url)
  const state = url.searchParams.get('state') || ''
  const district = url.searchParams.get('district') || ''
  const commodity = url.searchParams.get('commodity') || ''
  const limit = url.searchParams.get('limit') || '100'

  const apiKey = process.env.AGMARKNET_API_KEY
  if (!apiKey) {
    return NextResponse.json({ error: 'AGMARKNET_API_KEY not configured' }, { status: 500 })
  }

  const params = new URLSearchParams({
    'api-key': apiKey,
    format: 'json',
    limit,
  })

  // data.gov.in quirk: state is indexed as state.keyword, others as plain field
  if (state) params.append('filters[state.keyword]', state)
  if (district) params.append('filters[district]', district)
  if (commodity) params.append('filters[commodity]', commodity)

  const fetchUrl = `${BASE_URL}?${params.toString()}`

  try {
    const res = await fetch(fetchUrl, { next: { revalidate: 1800 } })
    if (!res.ok) {
      const text = await res.text()
      return NextResponse.json(
        { error: `Agmarknet returned ${res.status}`, detail: text.slice(0, 500) },
        { status: 502 }
      )
    }
    const data = await res.json()
    const rows: AgmarknetRow[] = data.records || []

    const normalized = rows.map((r) => ({
      state: (r.state || '').trim(),
      district: (r.district || '').trim(),
      market: (r.market || '').trim(),
      commodity: (r.commodity || '').trim(),
      variety: (r.variety || '').trim(),
      arrival_date: r.arrival_date,
      min_price: Number(r.min_price) || 0,
      max_price: Number(r.max_price) || 0,
      modal_price: Number(r.modal_price) || 0,
    }))

    return NextResponse.json({
      count: data.count || normalized.length,
      total: data.total || normalized.length,
      rows: normalized,
    })
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown error'
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}