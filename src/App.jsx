import { useState } from 'react'
import Configurator from './components/Configurator.jsx'
import StickerPreview from './components/StickerPreview.jsx'

const DEFAULT_CONFIG = {
  ssid: '',
  password: '',
  encryption: 'WPA2',
  size: 'A7',
  quantity: 1,
  finish: 'matte',
  adhesive: 'permanent',
  colorScheme: 'white',
  businessName: '',
}

const PRICES = {
  A7: { 1: 4.99, 2: 7.99, 4: 12.99, 8: 19.99 },
  A6: { 1: 6.99, 2: 10.99, 4: 17.99, 8: 27.99 },
}

export default function App() {
  const [config, setConfig] = useState(DEFAULT_CONFIG)

  const price = PRICES[config.size][config.quantity]

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <WifiLogo className="w-8 h-8 text-blue-600" />
            <span className="text-xl font-bold text-slate-900 tracking-tight">wiqr</span>
          </div>
          <span className="text-sm text-slate-500">WiFi QR stickers, delivered</span>
        </div>
      </header>

      {/* Main */}
      <main className="max-w-6xl mx-auto px-6 py-10">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900">Create your WiFi sticker</h1>
          <p className="text-slate-500 mt-1">
            Guests scan once — no more reading out passwords. Waterproof, durable, ships in 3–7 days.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
          {/* Left: configurator */}
          <Configurator config={config} setConfig={setConfig} price={price} />

          {/* Right: live preview */}
          <div className="lg:sticky lg:top-8">
            <StickerPreview config={config} />
          </div>
        </div>
      </main>
    </div>
  )
}

function WifiLogo({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12.55a11 11 0 0 1 14.08 0" />
      <path d="M1.42 9a16 16 0 0 1 21.16 0" />
      <path d="M8.53 16.11a6 6 0 0 1 6.95 0" />
      <circle cx="12" cy="20" r="1" fill="currentColor" stroke="none" />
    </svg>
  )
}
