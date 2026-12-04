/** Display interview dates and weekdays in Beijing time, including UTC timestamps without a zone. */
export function interviewTime(value: unknown): string {
  if (value == null || value === '') return '—'
  const raw = String(value).replace(' ', 'T')
  const date = value instanceof Date ? value : new Date(typeof value === 'number' ? value : /[zZ]|[+-]\d\d:\d\d$/.test(raw) ? raw : raw + 'Z')
  if (!Number.isFinite(date.getTime())) return String(value)
  const local = new Date(date.getTime() + 8 * 60 * 60 * 1000)
  return `${local.toISOString().slice(0, 10)} 周${'日一二三四五六'[local.getUTCDay()]} ${local.getUTCHours() < 12 ? '上午' : '下午'} ${local.toISOString().slice(11, 16)}`
}
