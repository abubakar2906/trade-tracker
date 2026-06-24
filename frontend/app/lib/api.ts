const API_URL = process.env.NEXT_PUBLIC_API_URL

/**
 * Fetches data from the backend API, automatically attaching the Clerk
 * session token for authenticated requests.
 *
 * KEY ARCHITECTURAL DECISION:
 * We use `window.Clerk.session.getToken()` instead of the React hook `useAuth()`
 * because this is a plain utility function, not a React component.
 * `getToken()` fetches a short-lived JWT from Clerk's session — it's automatically
 * refreshed and never stored in localStorage or a manually-managed cookie.
 */
export async function apiFetch(path: string, options: RequestInit = {}) {
  const baseUrl = API_URL ? API_URL.trim() : ''

  // Get the session token from Clerk
  let token: string | null = null
  if (typeof window !== 'undefined' && window.Clerk?.session) {
    token = await window.Clerk.session.getToken()
  }

  const res = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  })

  if (!res.ok) {
    const contentType = res.headers.get("content-type")
    if (contentType && contentType.includes("application/json")) {
      const errorData = await res.json()
      throw new Error(errorData.error || 'Something went wrong')
    } else {
      const textError = await res.text()
      throw new Error(`Server Error: ${res.statusText || res.status}. Response: ${textError.slice(0, 50)}...`)
    }
  }

  const contentType = res.headers.get("content-type")
  if (contentType && contentType.includes("application/json")) {
    return res.json()
  }
  return res.text()
}

// --- Broker API methods ---

export async function getBrokerAccounts() {
  return apiFetch('/api/broker')
}

export async function connectBrokerAccount(data: any) {
  return apiFetch('/api/broker/connect', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function syncBrokerAccount(id: string) {
  return apiFetch(`/api/broker/${id}/sync`, {
    method: 'POST',
  })
}

export async function deleteBrokerAccount(id: string) {
  return apiFetch(`/api/broker/${id}`, {
    method: 'DELETE',
  })
}

export async function uploadCsvTrades(file: File) {
  const formData = new FormData()
  formData.append('file', file)

  let token: string | null = null
  if (typeof window !== 'undefined' && window.Clerk?.session) {
    token = await window.Clerk.session.getToken()
  }

  const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'

  const res = await fetch(`${baseUrl}/api/import/csv`, {
    method: 'POST',
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: formData,
  })

  const data = await res.json()
  if (!res.ok) throw new Error(data.error || 'Failed to upload CSV')
  return data
}

export async function getNews() {
  return apiFetch('/api/news')
}
