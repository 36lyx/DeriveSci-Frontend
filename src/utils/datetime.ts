import dayjs from 'dayjs'
import relativeTime from 'dayjs/plugin/relativeTime'
import utc from 'dayjs/plugin/utc'
import 'dayjs/locale/zh-cn'

dayjs.extend(relativeTime)
dayjs.extend(utc)
dayjs.locale('zh-cn')

export function parseTime(iso: string | null | undefined) {
  if (!iso) return null
  const date = dayjs(iso)
  return date.isValid() ? date : null
}

/** Absolute local time, e.g. 2026-08-02 23:45:12 */
export function formatAbsoluteTime(iso: string | null | undefined) {
  const date = parseTime(iso)
  if (!date) return iso || '—'
  return date.format('YYYY-MM-DD HH:mm:ss')
}

/** Relative time in Chinese, e.g. 3 个月前 */
export function formatRelativeTime(iso: string | null | undefined) {
  const date = parseTime(iso)
  if (!date) return iso || '—'
  return date.fromNow()
}
