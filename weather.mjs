// The weather where you say, from Open-Meteo (https://open-meteo.com, CC BY 4.0). Only the name of the place and its position are sent.
const get = async url => { const r = await fetch(url, { signal: AbortSignal.timeout(8000) }); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json() }
const places = new Map(), round = n => Math.round(n) + 0

export default async function weather(city) {
  if (!places.has(city)) {
    const found = (await get(`https://geocoding-api.open-meteo.com/v1/search?count=1&name=${encodeURIComponent(city)}`)).results?.[0]
    if (!found) throw new Error('no such place')
    places.set(city, found)
  }
  const { latitude, longitude, name } = places.get(city), at = `latitude=${latitude}&longitude=${longitude}`
  const [w, air] = await Promise.all([
    get(`https://api.open-meteo.com/v1/forecast?${at}&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m&hourly=temperature_2m&daily=temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max&wind_speed_unit=ms&timeformat=unixtime&timezone=auto&forecast_days=6&forecast_hours=25`),
    get(`https://air-quality-api.open-meteo.com/v1/air-quality?${at}&current=european_aqi`).catch(() => null),
  ])
  const d = w.daily
  return {
    name, zone: w.timezone, now: round(w.current.temperature_2m), feels: round(w.current.apparent_temperature), code: w.current.weather_code, wind: round(w.current.wind_speed_10m),
    high: round(d.temperature_2m_max[0]), low: round(d.temperature_2m_min[0]), rain: d.precipitation_probability_max[0], sunrise: d.sunrise[0], sunset: d.sunset[0], air: air?.current.european_aqi ?? null,
    hours: w.hourly.time.map((t, i) => [t, w.hourly.temperature_2m[i]]), days: d.time.map((t, i) => [t, round(d.temperature_2m_max[i]), round(d.temperature_2m_min[i])]),
  }
}
