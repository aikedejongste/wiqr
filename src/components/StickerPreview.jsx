import { useRef, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { generatePdf } from '../utils/generatePdf.js'

const COLOR_SCHEMES = {
  white:  { bg: '#ffffff', fg: '#1e293b', accent: '#2563eb', label: 'Clean White' },
  slate:  { bg: '#1e293b', fg: '#f8fafc', accent: '#60a5fa', label: 'Slate' },
  blue:   { bg: '#1d4ed8', fg: '#ffffff', accent: '#93c5fd', label: 'Ocean Blue' },
  green:  { bg: '#166534', fg: '#f0fdf4', accent: '#86efac', label: 'Forest' },
  purple: { bg: '#6d28d9', fg: '#faf5ff', accent: '#c4b5fd', label: 'Purple' },
  orange: { bg: '#ea580c', fg: '#fff7ed', accent: '#fed7aa', label: 'Warm Orange' },
}

// WiFi QR format: WIFI:T:<auth>;S:<ssid>;P:<password>;;
function buildWifiString({ ssid, password, encryption }) {
  if (!ssid) return 'WIFI:T:WPA;S:Your Network;P:YourPassword;;'
  const auth = encryption === 'nopass' ? 'nopass' : encryption
  const escaped = (s) => s.replace(/[\\;,"]/g, c => `\\${c}`)
  return `WIFI:T:${auth};S:${escaped(ssid)};P:${escaped(password)};;`
}

// A7 = 74×105mm → preview at ~2.5× → 185×262px
// A6 = 105×148mm → preview at ~2× → 210×296px
const SIZE_PX = {
  A7: { w: 185, h: 262 },
  A6: { w: 210, h: 296 },
}

// How many stickers tile onto one A4 sheet
const STICKERS_PER_A4 = { A7: 4, A6: 4 }

export default function StickerPreview({ config }) {
  const scheme = COLOR_SCHEMES[config.colorScheme] || COLOR_SCHEMES.white
  const wifiString = buildWifiString(config)
  const { w, h } = SIZE_PX[config.size]
  const qrSize = Math.round(Math.min(w * 0.62, h * 0.46))

  const ssidDisplay = config.ssid || 'Your Network'
  const passwordDisplay = config.encryption === 'nopass'
    ? 'Open network'
    : (config.password || '••••••••••••')

  const isA6 = config.size === 'A6'
  const cardRef = useRef(null)
  const [pdfState, setPdfState] = useState('idle') // 'idle' | 'loading' | 'done'

  async function handleDownload() {
    if (!cardRef.current || pdfState === 'loading') return
    setPdfState('loading')
    try {
      await generatePdf(cardRef.current, config.size, config.ssid)
      setPdfState('done')
      setTimeout(() => setPdfState('idle'), 2500)
    } catch (e) {
      console.error(e)
      setPdfState('idle')
    }
  }

  const perPage = STICKERS_PER_A4[config.size]

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold text-slate-800">Live preview</h2>
        <span className="text-xs bg-slate-100 text-slate-500 px-2 py-1 rounded-full">
          {config.size} · {isA6 ? '105×148mm' : '74×105mm'}
        </span>
      </div>

      {/* Preview card */}
      <div className="flex justify-center">
        <div
          ref={cardRef}
          style={{
            width: w,
            height: h,
            background: scheme.bg,
            borderRadius: 16,
            overflow: 'hidden',
            boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)',
            fontFamily: 'Inter, system-ui, sans-serif',
            display: 'flex',
            flexDirection: 'column',
            padding: '14px 12px 12px',
            boxSizing: 'border-box',
          }}
        >
          {/* Header */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3, flexShrink: 0 }}>
            {config.businessName && (
              <div
                style={{
                  color: scheme.accent,
                  fontSize: isA6 ? 13 : 11,
                  fontWeight: 700,
                  lineHeight: 1.2,
                  maxWidth: w - 24,
                  overflow: 'hidden',
                  whiteSpace: 'nowrap',
                  textOverflow: 'ellipsis',
                  textAlign: 'center',
                }}
              >
                {config.businessName}
              </div>
            )}

            <WifiIcon size={isA6 ? 26 : 20} color={scheme.accent} />

            <div
              style={{
                color: scheme.fg,
                opacity: 0.7,
                fontSize: isA6 ? 8.5 : 7,
                fontWeight: 600,
                letterSpacing: '0.12em',
                textTransform: 'uppercase',
              }}
            >
              Scan to connect
            </div>
          </div>

          {/* QR code — fills remaining vertical space */}
          <div
            style={{
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '6px 0',
            }}
          >
            <div
              style={{
                background: '#ffffff',
                borderRadius: 10,
                padding: 8,
                flexShrink: 0,
                lineHeight: 0,
              }}
            >
              <QRCodeSVG
                value={wifiString}
                size={qrSize}
                fgColor="#000000"
                bgColor="#ffffff"
                level="M"
                includeMargin={false}
              />
            </div>
          </div>

          {/* Footer */}
          <div style={{ flexShrink: 0 }}>
            <Divider color={scheme.fg} />
            <InfoRow
              label="Network"
              value={ssidDisplay}
              scheme={scheme}
              size={config.size}
            />
            {config.encryption !== 'nopass' && (
              <InfoRow
                label="Password"
                value={passwordDisplay}
                scheme={scheme}
                size={config.size}
                isPassword
              />
            )}
            {config.encryption === 'nopass' && (
              <div
                style={{
                  color: scheme.accent,
                  fontSize: isA6 ? 8.5 : 7,
                  textAlign: 'center',
                  marginTop: 4,
                }}
              >
                Open network · no password needed
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Preview notes */}
      <div className="text-xs text-slate-400 text-center space-y-0.5">
        <p>Preview is approximate · printed at 300 DPI minimum</p>
        <p>
          {config.finish === 'matte' ? 'Matte' : 'Gloss'} finish ·{' '}
          {config.adhesive === 'permanent' ? 'Permanent' : 'Repositionable'} adhesive ·{' '}
          Waterproof vinyl
        </p>
      </div>

      {/* PDF download */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm font-medium text-slate-800">Print-ready PDF</div>
            <div className="text-xs text-slate-400 mt-0.5">
              A4 sheet · {perPage} stickers · crop marks included
            </div>
          </div>
          <span className="text-xs bg-slate-100 text-slate-500 px-2 py-1 rounded-full">
            {config.size === 'A6' ? '2 × 2' : '2 × 2'} grid
          </span>
        </div>
        <button
          onClick={handleDownload}
          disabled={!config.ssid || pdfState === 'loading'}
          className="w-full py-2.5 rounded-xl border-2 border-slate-800 bg-slate-800 hover:bg-slate-700 disabled:bg-slate-200 disabled:border-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed text-white text-sm font-semibold transition-colors flex items-center justify-center gap-2"
        >
          {pdfState === 'loading' ? (
            <>
              <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeOpacity="0.25" />
                <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
              </svg>
              Generating…
            </>
          ) : pdfState === 'done' ? (
            'Downloaded!'
          ) : (
            <>
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              {config.ssid ? 'Download PDF' : 'Enter a network name first'}
            </>
          )}
        </button>
      </div>
    </div>
  )
}

function InfoRow({ label, value, scheme, size, isPassword }) {
  const fontSize = size === 'A6' ? 8.5 : 7
  const valueFontSize = size === 'A6' ? 10.5 : 8.5

  return (
    <div style={{ marginTop: 5 }}>
      <div style={{ color: scheme.fg, opacity: 0.5, fontSize, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
        {label}
      </div>
      <div
        style={{
          color: scheme.fg,
          fontSize: valueFontSize,
          fontWeight: 600,
          letterSpacing: isPassword ? '0.05em' : '0',
          fontFamily: isPassword ? 'monospace' : 'inherit',
          wordBreak: 'break-all',
          lineHeight: 1.3,
          marginTop: 1,
        }}
      >
        {value}
      </div>
    </div>
  )
}

function Divider({ color }) {
  return (
    <div style={{ height: 1, background: color, opacity: 0.15, marginBottom: 3 }} />
  )
}

function WifiIcon({ size, color }) {
  return (
    <svg
      width={size}
      height={size * 0.75}
      viewBox="0 0 24 18"
      fill="none"
    >
      <path
        d="M12 13.5C12.8284 13.5 13.5 14.1716 13.5 15C13.5 15.8284 12.8284 16.5 12 16.5C11.1716 16.5 10.5 15.8284 10.5 15C10.5 14.1716 11.1716 13.5 12 13.5Z"
        fill={color}
      />
      <path
        d="M7.76 10.26C8.88 9.14 10.36 8.5 12 8.5C13.64 8.5 15.12 9.14 16.24 10.26"
        stroke={color}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M4.93 7.43C6.79 5.57 9.27 4.5 12 4.5C14.73 4.5 17.21 5.57 19.07 7.43"
        stroke={color}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M2.1 4.6C4.74 1.96 8.19 0.5 12 0.5C15.81 0.5 19.26 1.96 21.9 4.6"
        stroke={color}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  )
}
