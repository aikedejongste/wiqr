const QUANTITIES = [1, 2, 4, 8]

const COLOR_SCHEMES = [
  { id: 'white', label: 'Clean White', bg: '#ffffff', fg: '#1e293b', accent: '#2563eb' },
  { id: 'slate', label: 'Slate', bg: '#1e293b', fg: '#f8fafc', accent: '#60a5fa' },
  { id: 'blue', label: 'Ocean Blue', bg: '#1d4ed8', fg: '#ffffff', accent: '#93c5fd' },
  { id: 'green', label: 'Forest', bg: '#166534', fg: '#f0fdf4', accent: '#86efac' },
  { id: 'purple', label: 'Purple', bg: '#6d28d9', fg: '#faf5ff', accent: '#c4b5fd' },
  { id: 'orange', label: 'Warm Orange', bg: '#ea580c', fg: '#fff7ed', accent: '#fed7aa' },
]

export default function Configurator({ config, setConfig, price }) {
  const set = (key, value) => setConfig(prev => ({ ...prev, [key]: value }))

  return (
    <div className="space-y-6">
      {/* Network details */}
      <Section title="Network details">
        <Field label="Network name (SSID)" required>
          <input
            type="text"
            value={config.ssid}
            onChange={e => set('ssid', e.target.value)}
            placeholder="My Home WiFi"
            maxLength={32}
            className="input"
          />
        </Field>

        <Field label="Password">
          <div className="relative">
            <input
              type="text"
              value={config.password}
              onChange={e => set('password', e.target.value)}
              placeholder="Leave blank for open network"
              className="input pr-16"
            />
            {config.password && (
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">
                {config.password.length} chars
              </span>
            )}
          </div>
        </Field>

        <Field label="Encryption">
          <select
            value={config.encryption}
            onChange={e => set('encryption', e.target.value)}
            className="input"
          >
            <option value="WPA2">WPA2 (most common)</option>
            <option value="WPA3">WPA3</option>
            <option value="WEP">WEP (legacy)</option>
            <option value="nopass">None (open network)</option>
          </select>
        </Field>

        <Field label="Business / location name (optional)">
          <input
            type="text"
            value={config.businessName}
            onChange={e => set('businessName', e.target.value)}
            placeholder="e.g. The Coffee House"
            maxLength={40}
            className="input"
          />
        </Field>
      </Section>

      {/* Sticker size */}
      <Section title="Sticker size">
        <div className="grid grid-cols-2 gap-3">
          {[
            { id: 'A7', label: 'A7', dims: '74 × 105 mm', note: 'Credit-card ish, compact' },
            { id: 'A6', label: 'A6', dims: '105 × 148 mm', note: 'Postcard size, easy to read' },
          ].map(size => (
            <button
              key={size.id}
              onClick={() => set('size', size.id)}
              className={`rounded-xl border-2 p-4 text-left transition-all ${
                config.size === size.id
                  ? 'border-blue-600 bg-blue-50'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <div className="font-semibold text-slate-900">{size.label}</div>
              <div className="text-sm text-slate-500 mt-0.5">{size.dims}</div>
              <div className="text-xs text-slate-400 mt-1">{size.note}</div>
            </button>
          ))}
        </div>
      </Section>

      {/* Finish & adhesive */}
      <Section title="Material options">
        <div className="grid grid-cols-2 gap-4">
          <Field label="Finish">
            <div className="flex gap-2">
              {['matte', 'gloss'].map(f => (
                <button
                  key={f}
                  onClick={() => set('finish', f)}
                  className={`flex-1 py-2 rounded-lg border text-sm font-medium capitalize transition-all ${
                    config.finish === f
                      ? 'border-blue-600 bg-blue-50 text-blue-700'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </Field>
          <Field label="Adhesive">
            <div className="flex gap-2">
              {['permanent', 'repositionable'].map(a => (
                <button
                  key={a}
                  onClick={() => set('adhesive', a)}
                  className={`flex-1 py-2 rounded-lg border text-sm font-medium capitalize transition-all ${
                    config.adhesive === a
                      ? 'border-blue-600 bg-blue-50 text-blue-700'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                  }`}
                >
                  {a === 'repositionable' ? 'Repos.' : a}
                </button>
              ))}
            </div>
          </Field>
        </div>
      </Section>

      {/* Color scheme */}
      <Section title="Color scheme">
        <div className="grid grid-cols-3 gap-2">
          {COLOR_SCHEMES.map(scheme => (
            <button
              key={scheme.id}
              onClick={() => set('colorScheme', scheme.id)}
              className={`flex items-center gap-2 p-2.5 rounded-xl border-2 transition-all ${
                config.colorScheme === scheme.id
                  ? 'border-blue-600'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <span
                className="w-6 h-6 rounded-full flex-shrink-0 border border-black/10"
                style={{ background: scheme.bg }}
              />
              <span className="text-xs text-slate-700 font-medium leading-tight">{scheme.label}</span>
            </button>
          ))}
        </div>
      </Section>

      {/* Quantity & CTA */}
      <Section title="Quantity">
        <div className="grid grid-cols-4 gap-2">
          {QUANTITIES.map(q => (
            <button
              key={q}
              onClick={() => set('quantity', q)}
              className={`py-3 rounded-xl border-2 text-sm font-semibold transition-all ${
                config.quantity === q
                  ? 'border-blue-600 bg-blue-50 text-blue-700'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
              }`}
            >
              {q} {q === 1 ? 'sticker' : 'pack'}
            </button>
          ))}
        </div>
      </Section>

      {/* Order button */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <div className="text-sm text-slate-500">
              {config.quantity} × {config.size} sticker{config.quantity > 1 ? 's' : ''} · {config.finish} · {config.adhesive}
            </div>
            <div className="text-2xl font-bold text-slate-900 mt-0.5">${price.toFixed(2)}</div>
          </div>
          <div className="text-right text-xs text-slate-400">
            <div>Free shipping</div>
            <div>3–7 business days</div>
          </div>
        </div>
        <button
          disabled={!config.ssid}
          className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed text-white font-semibold rounded-xl transition-colors text-sm"
        >
          {config.ssid ? 'Order now →' : 'Enter a network name to continue'}
        </button>
        <p className="text-center text-xs text-slate-400 mt-2">
          Waterproof vinyl · UV-resistant · 3–5 year outdoor rating
        </p>
      </div>
    </div>
  )
}

function Section({ title, children }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
      <h2 className="font-semibold text-slate-800 text-sm uppercase tracking-wide">{title}</h2>
      {children}
    </div>
  )
}

function Field({ label, required, children }) {
  return (
    <div>
      <label className="block text-sm font-medium text-slate-700 mb-1.5">
        {label}
        {required && <span className="text-red-400 ml-0.5">*</span>}
      </label>
      {children}
    </div>
  )
}
