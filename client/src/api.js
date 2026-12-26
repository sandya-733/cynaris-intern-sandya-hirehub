export const auth = {
  token: () => localStorage.getItem('token'),
  role: () => { try { return JSON.parse(atob(auth.token().split('.')[1])).role } catch { return null } },
  save: t => localStorage.setItem('token', t),
  clear: () => localStorage.removeItem('token')
}

export async function api(path, { method = 'GET', body, form } = {}) {
  const headers = {}
  if (auth.token()) headers.Authorization = `Bearer ${auth.token()}`
  if (body) headers['Content-Type'] = 'application/json'
  let res
  try {
    res = await fetch(`/api${path}`, { method, headers, body: form || (body && JSON.stringify(body)) })
  } catch {
    throw new Error('Cannot reach the server. Is the backend running?')
  }
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || 'Something went wrong')
  return data
}

export async function downloadResume(id) {
  const res = await fetch(`/api/applications/${id}/resume`, { headers: { Authorization: `Bearer ${auth.token()}` } })
  if (!res.ok) throw new Error('Could not open the resume')
  const link = document.createElement('a')
  link.href = URL.createObjectURL(await res.blob())
  link.download = `resume-${id}.pdf`
  link.click()
}
