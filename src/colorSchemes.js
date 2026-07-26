// Single source of the color schemes for the frontend. The API owns a
// matching palette (api/pdf/pdf.go) — the backend only accepts the id.
export const COLOR_SCHEMES = [
  { id: 'white', label: 'Clean White', bg: '#ffffff', fg: '#1e293b', accent: '#2563eb' },
  { id: 'slate', label: 'Slate', bg: '#1e293b', fg: '#f8fafc', accent: '#60a5fa' },
  { id: 'blue', label: 'Ocean Blue', bg: '#1d4ed8', fg: '#ffffff', accent: '#93c5fd' },
  { id: 'green', label: 'Forest', bg: '#166534', fg: '#f0fdf4', accent: '#86efac' },
  { id: 'purple', label: 'Purple', bg: '#6d28d9', fg: '#faf5ff', accent: '#c4b5fd' },
  { id: 'orange', label: 'Warm Orange', bg: '#ea580c', fg: '#fff7ed', accent: '#fed7aa' },
]

export function getScheme(id) {
  return COLOR_SCHEMES.find(s => s.id === id) || COLOR_SCHEMES[0]
}
