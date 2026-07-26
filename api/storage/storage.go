package storage

import (
	"bytes"
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"time"
)

// Storage persists a generated PDF and returns its public URL.
type Storage interface {
	Save(name string, data []byte) (string, error)
}

// Local writes files to a directory on disk (dev mode); they are served back
// by the API's own /files/ route.
type Local struct {
	Dir     string
	BaseURL string
}

func (l Local) Save(name string, data []byte) (string, error) {
	if err := os.MkdirAll(l.Dir, 0o755); err != nil {
		return "", err
	}
	if err := os.WriteFile(filepath.Join(l.Dir, name), data, 0o644); err != nil {
		return "", err
	}
	return l.BaseURL + "/" + name, nil
}

// NormalizeEndpoint makes a pasted endpoint safe to use as a bare hostname:
// it strips an accidental scheme prefix (including the mangled "https//"
// some copy-pastes produce) and any trailing slash.
func NormalizeEndpoint(endpoint string) string {
	e := strings.TrimSpace(endpoint)
	for _, prefix := range []string{"https://", "http://", "https//", "http//"} {
		if strings.HasPrefix(e, prefix) {
			e = e[len(prefix):]
			break
		}
	}
	return strings.TrimSuffix(e, "/")
}

// Bunny uploads to Bunny.net Storage via HTTP PUT; the public URL is served
// by the Pull Zone connected to the storage zone.
type Bunny struct {
	Endpoint string // e.g. storage.bunnycdn.com (region-specific)
	Zone     string // storage zone name
	Key      string // storage zone AccessKey (password)
	BaseURL  string // public Pull Zone base URL
	Client   *http.Client
}

func (b Bunny) Save(name string, data []byte) (string, error) {
	client := b.Client
	if client == nil {
		client = &http.Client{Timeout: 30 * time.Second}
	}
	url := fmt.Sprintf("https://%s/%s/%s", NormalizeEndpoint(b.Endpoint), b.Zone, name)
	req, err := http.NewRequest(http.MethodPut, url, bytes.NewReader(data))
	if err != nil {
		return "", err
	}
	req.Header.Set("AccessKey", b.Key)
	req.Header.Set("Content-Type", "application/pdf")

	resp, err := client.Do(req)
	if err != nil {
		return "", fmt.Errorf("bunny upload: %w", err)
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusCreated {
		body, _ := io.ReadAll(io.LimitReader(resp.Body, 512))
		return "", fmt.Errorf("bunny upload: status %d: %s", resp.StatusCode, body)
	}
	return b.BaseURL + "/" + name, nil
}
