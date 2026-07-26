package storage

import "testing"

func TestNormalizeEndpoint(t *testing.T) {
	cases := []struct{ in, want string }{
		{"storage.bunnycdn.com", "storage.bunnycdn.com"},
		{"https://de-s3.storage.bunnycdn.com", "de-s3.storage.bunnycdn.com"},
		{"https://de-s3.storage.bunnycdn.com/", "de-s3.storage.bunnycdn.com"},
		{"http://storage.bunnycdn.com", "storage.bunnycdn.com"},
		{"https//de-s3.storage.bunnycdn.com", "de-s3.storage.bunnycdn.com"},
		{" storage.bunnycdn.com ", "storage.bunnycdn.com"},
	}
	for _, tc := range cases {
		if got := NormalizeEndpoint(tc.in); got != tc.want {
			t.Errorf("NormalizeEndpoint(%q) = %q, want %q", tc.in, got, tc.want)
		}
	}
}
