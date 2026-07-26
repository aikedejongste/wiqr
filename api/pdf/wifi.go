package pdf

import (
	"fmt"
	"strings"
)

// BuildWifiString builds the ZXing WIFI: payload encoded in the QR code:
// WIFI:T:<auth>;S:<ssid>;P:<password>;;
// Special characters \ ; , " are backslash-escaped (mirrors the frontend
// escaping in src/components/StickerPreview.jsx).
//
// WPA2/WPA3 are mapped to T:WPA — the spec only defines WEP|WPA|nopass and
// T:WPA has the broadest scanner support.
func BuildWifiString(ssid, password, encryption string) string {
	auth := "WPA"
	switch encryption {
	case "WEP":
		auth = "WEP"
	case "nopass":
		auth = "nopass"
	}
	if auth == "nopass" {
		return fmt.Sprintf("WIFI:T:nopass;S:%s;;", escapeWifi(ssid))
	}
	return fmt.Sprintf("WIFI:T:%s;S:%s;P:%s;;", auth, escapeWifi(ssid), escapeWifi(password))
}

func escapeWifi(s string) string {
	var b strings.Builder
	for _, r := range s {
		switch r {
		case '\\', ';', ',', '"':
			b.WriteByte('\\')
		}
		b.WriteRune(r)
	}
	return b.String()
}
