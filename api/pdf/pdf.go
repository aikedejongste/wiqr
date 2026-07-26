package pdf

import (
	"bytes"
	"fmt"

	"github.com/go-pdf/fpdf"
	qrcode "github.com/skip2/go-qrcode"
)

// RGB is a plain 0-255 color triple.
type RGB struct{ R, G, B int }

// Scheme mirrors the frontend color schemes in src/colorSchemes.js.
type Scheme struct {
	Label  string
	BG     RGB
	FG     RGB
	Accent RGB
}

// Palette is the server-side source of truth for allowed color schemes.
// The frontend only sends the scheme ID.
var Palette = map[string]Scheme{
	"white":  {"Clean White", RGB{255, 255, 255}, RGB{30, 41, 59}, RGB{37, 99, 235}},
	"slate":  {"Slate", RGB{30, 41, 59}, RGB{248, 250, 252}, RGB{96, 165, 250}},
	"blue":   {"Ocean Blue", RGB{29, 78, 216}, RGB{255, 255, 255}, RGB{147, 197, 253}},
	"green":  {"Forest", RGB{22, 101, 52}, RGB{240, 253, 244}, RGB{134, 239, 172}},
	"purple": {"Purple", RGB{109, 40, 217}, RGB{250, 245, 255}, RGB{196, 181, 253}},
	"orange": {"Warm Orange", RGB{234, 88, 12}, RGB{255, 247, 237}, RGB{254, 215, 170}},
}

// Request holds the validated sticker parameters.
type Request struct {
	SSID         string
	Password     string
	Encryption   string // WPA2 | WPA3 | WEP | nopass
	BusinessName string
	ColorScheme  string
}

// Page geometry in mm: one A4 page, 2×2 grid of A6 cells.
const (
	pageW = 210.0
	pageH = 297.0
	cellW = 105.0
	cellH = 148.0
	cols  = 2
	rows  = 2

	sidePad = 8.0 // horizontal cell padding
)

// Generate renders the print-ready PDF: an A4 page with four identical A6
// stickers and crop marks, all vector.
func Generate(req Request) ([]byte, error) {
	scheme, ok := Palette[req.ColorScheme]
	if !ok {
		scheme = Palette["white"]
	}

	payload := BuildWifiString(req.SSID, req.Password, req.Encryption)
	qr, err := qrcode.New(payload, qrcode.Medium)
	if err != nil {
		return nil, fmt.Errorf("encode qr: %w", err)
	}
	modules := qr.Bitmap() // includes the 4-module quiet zone border

	doc := fpdf.New("P", "mm", "A4", "")
	doc.SetAutoPageBreak(false, 0)
	doc.SetMargins(0, 0, 0)
	doc.AddPage()

	marginX := (pageW - cols*cellW) / 2 // 0
	marginY := (pageH - rows*cellH) / 2 // 0.5

	for row := 0; row < rows; row++ {
		for col := 0; col < cols; col++ {
			drawSticker(doc, marginX+float64(col)*cellW, marginY+float64(row)*cellH, req, scheme, modules)
		}
	}

	for row := 0; row <= rows; row++ {
		for col := 0; col <= cols; col++ {
			drawCropMark(doc, marginX+float64(col)*cellW, marginY+float64(row)*cellH)
		}
	}

	var buf bytes.Buffer
	if err := doc.Output(&buf); err != nil {
		return nil, fmt.Errorf("write pdf: %w", err)
	}
	return buf.Bytes(), nil
}

// drawSticker draws one A6 cell with origin (x, y).
func drawSticker(doc *fpdf.Fpdf, x, y float64, req Request, s Scheme, modules [][]bool) {
	tr := doc.UnicodeTranslatorFromDescriptor("")
	contentW := cellW - 2*sidePad
	nopass := req.Encryption == "nopass"

	// Background
	setFill(doc, s.BG)
	doc.Rect(x, y, cellW, cellH, "F")

	cy := y + 10

	// Business / location name
	if req.BusinessName != "" {
		doc.SetFont("Helvetica", "B", 15)
		setText(doc, s.Accent)
		doc.SetXY(x+sidePad, cy)
		doc.CellFormat(contentW, 7, fitText(doc, tr(req.BusinessName), contentW, 15, 9), "", 0, "C", false, 0, "")
		cy += 10
	}

	// WiFi icon (concentric arcs + dot)
	drawWifiIcon(doc, x+cellW/2, cy+11.5, s.Accent)
	cy += 15

	// "Scan to connect"
	doc.SetFont("Helvetica", "B", 8)
	setText(doc, mix(s.FG, s.BG, 0.7))
	doc.SetXY(x+sidePad, cy)
	doc.CellFormat(contentW, 4, spaced("SCAN TO CONNECT"), "", 0, "C", false, 0, "")
	cy += 7

	// Footer height depends on whether a password row is shown
	footerH := 24.5 // divider + network row + password row
	if nopass {
		footerH = 20.0 // divider + network row + open-network note
	}
	footerTop := y + cellH - 8 - footerH

	// QR block: white box (quiet zone is part of the module bitmap), centered
	// in the space between header and footer.
	qrBox := footerTop - cy - 4
	if qrBox > 64 {
		qrBox = 64
	}
	qx := x + (cellW-qrBox)/2
	qy := cy + (footerTop-cy-qrBox)/2
	setFill(doc, RGB{255, 255, 255})
	doc.RoundedRect(qx, qy, qrBox, qrBox, 3, "1234", "F")
	n := len(modules)
	module := qrBox / float64(n)
	setFill(doc, RGB{0, 0, 0})
	for r, rowBits := range modules {
		for c, dark := range rowBits {
			if dark {
				// +0.02 bleed avoids hairline seams between modules in some viewers
				doc.Rect(qx+float64(c)*module, qy+float64(r)*module, module+0.02, module+0.02, "F")
			}
		}
	}

	// Footer
	fy := footerTop
	setDraw(doc, mix(s.FG, s.BG, 0.15))
	doc.SetLineWidth(0.3)
	doc.Line(x+sidePad, fy, x+cellW-sidePad, fy)
	fy += 2

	fy = drawInfoRow(doc, tr, x, fy, contentW, "NETWORK", tr(req.SSID), "Helvetica", s)
	if nopass {
		doc.SetFont("Helvetica", "", 8.5)
		setText(doc, s.Accent)
		doc.SetXY(x+sidePad, fy+1)
		doc.CellFormat(contentW, 4, tr("Open network · no password needed"), "", 0, "C", false, 0, "")
	} else {
		drawInfoRow(doc, tr, x, fy, contentW, "PASSWORD", tr(req.Password), "Courier", s)
	}
}

// drawInfoRow draws a muted uppercase label plus a value line; returns the y
// below the row.
func drawInfoRow(doc *fpdf.Fpdf, tr func(string) string, x, fy, contentW float64, label, value, valueFont string, s Scheme) float64 {
	doc.SetFont("Helvetica", "B", 6.5)
	setText(doc, mix(s.FG, s.BG, 0.5))
	doc.SetXY(x+sidePad, fy)
	doc.CellFormat(contentW, 3.5, spaced(label), "", 0, "L", false, 0, "")
	fy += 3.7

	doc.SetFont(valueFont, "B", 11)
	setText(doc, s.FG)
	doc.SetXY(x+sidePad, fy)
	doc.CellFormat(contentW, 5, fitText(doc, value, contentW, 11, 6), "", 0, "L", false, 0, "")
	return fy + 6.5
}

func drawWifiIcon(doc *fpdf.Fpdf, cx, cy float64, c RGB) {
	setDraw(doc, c)
	doc.SetLineWidth(1.6)
	doc.SetLineCapStyle("round")
	for _, r := range []float64{4.2, 7.2, 10.2} {
		doc.Arc(cx, cy, r, r, 0, 45, 135, "D")
	}
	doc.SetLineCapStyle("")
	setFill(doc, c)
	doc.Circle(cx, cy, 1.4, "F")
}

// drawCropMark is a port of drawCutMark from the old src/utils/generatePdf.js.
func drawCropMark(doc *fpdf.Fpdf, x, y float64) {
	const arm, gap = 4.0, 1.0
	doc.SetDrawColor(160, 160, 160)
	doc.SetLineWidth(0.15)
	doc.Line(x-arm, y, x-gap, y)
	doc.Line(x+gap, y, x+arm, y)
	doc.Line(x, y-arm, x, y-gap)
	doc.Line(x, y+gap, x, y+arm)
}

// fitText shrinks the current font (down to minSize) until s fits maxW, then
// truncates with an ellipsis as a last resort. The font stays at the reduced
// size, so callers must set the font again afterwards if they reuse it.
func fitText(doc *fpdf.Fpdf, s string, maxW, size, minSize float64) string {
	for doc.GetStringWidth(s) > maxW && size > minSize {
		size -= 0.5
		doc.SetFontSize(size)
	}
	if doc.GetStringWidth(s) <= maxW {
		return s
	}
	for len(s) > 1 && doc.GetStringWidth(s+"...") > maxW {
		s = s[:len(s)-1]
	}
	return s + "..."
}

// spaced letter-spaces a short label ("SCAN" -> "S C A N").
func spaced(s string) string {
	var b []rune
	for i, r := range s {
		if i > 0 {
			b = append(b, ' ')
		}
		b = append(b, r)
	}
	return string(b)
}

// mix blends a toward b: t=1 is pure a, t=0 is pure b. Used instead of
// alpha transparency (matches the preview's CSS opacity effects).
func mix(a, b RGB, t float64) RGB {
	f := func(x, y int) int { return int(float64(x)*t + float64(y)*(1-t) + 0.5) }
	return RGB{f(a.R, b.R), f(a.G, b.G), f(a.B, b.B)}
}

func setFill(doc *fpdf.Fpdf, c RGB) { doc.SetFillColor(c.R, c.G, c.B) }
func setDraw(doc *fpdf.Fpdf, c RGB) { doc.SetDrawColor(c.R, c.G, c.B) }
func setText(doc *fpdf.Fpdf, c RGB) { doc.SetTextColor(c.R, c.G, c.B) }
