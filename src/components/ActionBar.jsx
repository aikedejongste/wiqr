import { useState } from 'react'
import { generatePdf } from '../utils/api.js'

export default function ActionBar({ config }) {
  const [status, setStatus] = useState('idle') // 'idle' | 'loading' | 'done' | 'error'
  const [url, setUrl] = useState(null)
  const [errorMsg, setErrorMsg] = useState('')

  async function handleDownload() {
    if (!config.ssid || status === 'loading') return
    setStatus('loading')
    setErrorMsg('')
    try {
      const pdfUrl = await generatePdf(config)
      setUrl(pdfUrl)
      setStatus('done')
      // Cross-origin `download` attributes are ignored, so open in a new tab
      // and keep a persistent link below as backup.
      window.open(pdfUrl, '_blank', 'noopener')
    } catch (e) {
      setErrorMsg(e.message || 'Something went wrong')
      setStatus('error')
    }
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
      <div className="flex flex-col sm:flex-row gap-3">
        <button
          onClick={handleDownload}
          disabled={!config.ssid || status === 'loading'}
          className="flex-1 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed text-white font-semibold text-sm transition-colors flex items-center justify-center gap-2"
        >
          {status === 'loading' ? (
            <>
              <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeOpacity="0.25" />
                <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
              </svg>
              Generating…
            </>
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

        <button
          disabled
          title="Coming soon"
          className="flex-1 py-3.5 rounded-xl border-2 border-slate-200 bg-slate-100 text-slate-400 font-semibold text-sm cursor-not-allowed flex items-center justify-center gap-2"
        >
          Order printed stickers
          <span className="text-[10px] font-bold uppercase tracking-wide bg-slate-200 text-slate-500 px-1.5 py-0.5 rounded">
            Coming soon
          </span>
        </button>
      </div>

      {status === 'done' && url && (
        <p className="text-sm text-slate-500 text-center">
          Your PDF is ready —{' '}
          <a href={url} target="_blank" rel="noopener noreferrer" className="text-blue-600 font-medium hover:underline break-all">
            open the download link
          </a>
        </p>
      )}
      {status === 'error' && (
        <p className="text-sm text-red-500 text-center">{errorMsg}</p>
      )}
    </div>
  )
}
