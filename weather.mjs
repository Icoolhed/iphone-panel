// The weather where you say, from Open-Meteo (https://open-meteo.com, CC BY 4.0). Only the name of the place is sent.
const get = async url => { const r = await fetch(url, { signal: AbortSignal.timeout(8000) }); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json() }
const places = new Map()

export default async function weather(city) {
  if (!places.has(city)) {
    const found = (await get(`https://geocoding-api.open-meteo.com/v1/search?count=1&name=${encodeURIComponent(city)}`)).results?.[0]
    if (!found) throw new Error('no such place')
    places.set(city, found)
  }
  const { latitude, longitude, name } = places.get(city)
  const w = await get(`https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m&daily=temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=1`)
  return { name, now: Math.round(w.current.temperature_2m), high: Math.round(w.daily.temperature_2m_max[0]), low: Math.round(w.daily.temperature_2m_min[0]) }
}
