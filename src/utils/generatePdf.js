// Dynamic imports so jsPDF + html2canvas are only loaded on first download
async function getLibs() {
  const [{ default: jsPDF }, { default: html2canvas }] = await Promise.all([
    import('jspdf'),
    import('html2canvas'),
  ])
  return { jsPDF, html2canvas }
}

const A4 = { w: 210, h: 297 }
const STICKER_MM = {
  A7: { w: 74, h: 105 },
  A6: { w: 105, h: 148 },
}

function drawCutMark(doc, x, y) {
  const arm = 4
  const gap = 1
  doc.setDrawColor(160)
  doc.setLineWidth(0.15)
  doc.line(x - arm, y, x - gap, y)
  doc.line(x + gap, y, x + arm, y)
  doc.line(x, y - arm, x, y - gap)
  doc.line(x, y + gap, x, y + arm)
}

export async function generatePdf(stickerElement, stickerSize, ssid) {
  const mm = STICKER_MM[stickerSize]
  const cols = Math.floor(A4.w / mm.w)
  const rows = Math.floor(A4.h / mm.h)
  const marginX = (A4.w - cols * mm.w) / 2
  const marginY = (A4.h - rows * mm.h) / 2

  const { jsPDF, html2canvas } = await getLibs()

  // Wait for web fonts before capturing
  await document.fonts.ready

  const canvas = await html2canvas(stickerElement, {
    scale: 4,
    useCORS: true,
    backgroundColor: null,
    logging: false,
  })

  const imgData = canvas.toDataURL('image/png')
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' })

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const x = marginX + col * mm.w
      const y = marginY + row * mm.h
      doc.addImage(imgData, 'PNG', x, y, mm.w, mm.h)
    }
  }

  // Cut marks at every grid corner
  for (let row = 0; row <= rows; row++) {
    for (let col = 0; col <= cols; col++) {
      drawCutMark(doc, marginX + col * mm.w, marginY + row * mm.h)
    }
  }

  doc.save(`wiqr-${ssid || 'wifi'}-${stickerSize}.pdf`)
}
