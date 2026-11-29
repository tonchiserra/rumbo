// The app only uses the publishable key. A secret key is never written to any file.

/**
 * @param {unknown} data JSON output of `supabase projects api-keys`
 * @returns {string}
 */
export function pickPublishableKey(data) {
  const list = Array.isArray(data) ? data : Array.isArray(data?.keys) ? data.keys : []
  const key = list
    .map((item) => item?.api_key)
    .find((value) => typeof value === 'string' && value.startsWith('sb_publishable_'))
  if (!key) throw new Error('Could not find the project publishable key (sb_publishable_...)')
  return key
}
