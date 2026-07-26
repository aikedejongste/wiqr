package main

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"

	"github.com/aikedejongste/wifiqr/api/storage"
)

func newTestServer(t *testing.T) (*server, string) {
	t.Helper()
	dir := t.TempDir()
	return &server{store: storage.Local{Dir: dir, BaseURL: "http://test/files"}}, dir
}

func post(t *testing.T, s *server, body string) *httptest.ResponseRecorder {
	t.Helper()
	req := httptest.NewRequest(http.MethodPost, "/api/generate", strings.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	rec := httptest.NewRecorder()
	s.handleGenerate(rec, req)
	return rec
}

func TestGenerateValidation(t *testing.T) {
	s, _ := newTestServer(t)
	cases := []struct {
		name string
		body string
	}{
		{"missing ssid", `{"password":"pw","encryption":"WPA2","colorScheme":"blue"}`},
		{"ssid too long", `{"ssid":"` + strings.Repeat("x", 33) + `"}`},
		{"bad encryption", `{"ssid":"Net","encryption":"ROT13"}`},
		{"bad colorScheme", `{"ssid":"Net","colorScheme":"neon"}`},
		{"invalid json", `{not json`},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			rec := post(t, s, tc.body)
			if rec.Code != http.StatusBadRequest {
				t.Errorf("status = %d, want 400 (body: %s)", rec.Code, rec.Body.String())
			}
			var resp map[string]string
			if err := json.Unmarshal(rec.Body.Bytes(), &resp); err != nil || resp["error"] == "" {
				t.Errorf("expected {\"error\": ...} body, got %s", rec.Body.String())
			}
		})
	}
}

func TestGenerateHappyPath(t *testing.T) {
	s, dir := newTestServer(t)
	rec := post(t, s, `{"ssid":"Test;Cafe","password":"p,w\"d","encryption":"WPA2","businessName":"The Coffee House","colorScheme":"blue"}`)
	if rec.Code != http.StatusOK {
		t.Fatalf("status = %d, want 200 (body: %s)", rec.Code, rec.Body.String())
	}

	var resp map[string]string
	if err := json.Unmarshal(rec.Body.Bytes(), &resp); err != nil {
		t.Fatalf("invalid JSON response: %v", err)
	}
	url := resp["url"]
	if !strings.HasPrefix(url, "http://test/files/") || !strings.HasSuffix(url, ".pdf") {
		t.Fatalf("unexpected url %q", url)
	}
	name := strings.TrimPrefix(url, "http://test/files/")
	if len(name) != 32+len(".pdf") {
		t.Errorf("expected 32-hex filename, got %q", name)
	}

	data, err := os.ReadFile(filepath.Join(dir, name))
	if err != nil {
		t.Fatalf("stored file missing: %v", err)
	}
	if !bytes.HasPrefix(data, []byte("%PDF-")) {
		t.Errorf("stored file is not a PDF (starts with %q)", data[:8])
	}
}
