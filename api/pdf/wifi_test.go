package pdf

import "testing"

func TestBuildWifiString(t *testing.T) {
	cases := []struct {
		name       string
		ssid, pass string
		encryption string
		want       string
	}{
		{"plain WPA2", "MyWifi", "hunter2", "WPA2", `WIFI:T:WPA;S:MyWifi;P:hunter2;;`},
		{"WPA3 maps to WPA", "Net", "pw", "WPA3", `WIFI:T:WPA;S:Net;P:pw;;`},
		{"WEP stays WEP", "Old", "key", "WEP", `WIFI:T:WEP;S:Old;P:key;;`},
		{"nopass omits password", "Cafe Guest", "", "nopass", `WIFI:T:nopass;S:Cafe Guest;;`},
		{"escapes semicolon", "a;b", "p;q", "WPA2", `WIFI:T:WPA;S:a\;b;P:p\;q;;`},
		{"escapes backslash", `a\b`, `p\q`, "WPA2", `WIFI:T:WPA;S:a\\b;P:p\\q;;`},
		{"escapes comma and quote", `a,b`, `p"q`, "WPA2", `WIFI:T:WPA;S:a\,b;P:p\"q;;`},
		{"unknown encryption defaults WPA", "Net", "pw", "whatever", `WIFI:T:WPA;S:Net;P:pw;;`},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			got := BuildWifiString(tc.ssid, tc.pass, tc.encryption)
			if got != tc.want {
				t.Errorf("BuildWifiString(%q, %q, %q) = %q, want %q", tc.ssid, tc.pass, tc.encryption, got, tc.want)
			}
		})
	}
}
