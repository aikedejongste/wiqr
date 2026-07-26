const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080'

// Asks the API to generate the print-ready PDF; resolves to its public URL.
export async function generatePdf({ ssid, password, encryption, businessName, colorScheme }) {
  const res = await fetch(`${API_URL}/api/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ssid, password, encryption, businessName, colorScheme }),
  })
  if (!res.ok) {
    let message = `Request failed (${res.status})`
    try {
      const data = await res.json()
      if (data.error) message = data.error
    } catch {
      // non-JSON error body — keep the generic message
    }
    throw new Error(message)
  }
  const data = await res.json()
  return data.url
}
