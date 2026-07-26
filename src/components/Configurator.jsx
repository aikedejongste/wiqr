import { COLOR_SCHEMES } from '../colorSchemes.js'

export default function Configurator({ config, setConfig }) {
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
              maxLength={63}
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
