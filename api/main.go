package main

import (
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"errors"
	"log"
	"net/http"
	"os"
	"strings"
	"unicode/utf8"

	"github.com/aikedejongste/wifiqr/api/pdf"
	"github.com/aikedejongste/wifiqr/api/storage"
)

type config struct {
	Port           string
	StorageMode    string // local | bunny
	DataDir        string
	PublicBaseURL  string
	BunnyZone      string
	BunnyKey       string
	BunnyEndpoint  string
	AllowedOrigins []string
}

func loadConfig() config {
	cfg := config{
		Port:          env("PORT", "8080"),
		StorageMode:   env("STORAGE_MODE", "local"),
		DataDir:       env("DATA_DIR", "./data"),
		PublicBaseURL: os.Getenv("PUBLIC_BASE_URL"),
		BunnyZone:     os.Getenv("BUNNY_STORAGE_ZONE"),
		BunnyKey:      os.Getenv("BUNNY_STORAGE_KEY"),
		BunnyEndpoint: env("BUNNY_STORAGE_ENDPOINT", "storage.bunnycdn.com"),
	}
	for _, o := range strings.Split(env("ALLOWED_ORIGINS", "http://localhost:5173"), ",") {
		if o = strings.TrimSpace(o); o != "" {
			cfg.AllowedOrigins = append(cfg.AllowedOrigins, o)
		}
	}
	switch cfg.StorageMode {
	case "local":
		if cfg.PublicBaseURL == "" {
			cfg.PublicBaseURL = "http://localhost:" + cfg.Port + "/files"
		}
	case "bunny":
		if cfg.BunnyZone == "" || cfg.BunnyKey == "" || cfg.PublicBaseURL == "" {
			log.Fatal("bunny mode requires BUNNY_STORAGE_ZONE, BUNNY_STORAGE_KEY and PUBLIC_BASE_URL")
		}
	default:
		log.Fatalf("unknown STORAGE_MODE %q (want local or bunny)", cfg.StorageMode)
	}
	return cfg
}

func env(key, def string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return def
}

type server struct {
	store storage.Storage
}

type generateRequest struct {
	SSID         string `json:"ssid"`
	Password     string `json:"password"`
	Encryption   string `json:"encryption"`
	BusinessName string `json:"businessName"`
	ColorScheme  string `json:"colorScheme"`
}

func (r *generateRequest) validate() error {
	r.SSID = strings.TrimSpace(r.SSID)
	if r.SSID == "" {
		return errors.New("ssid is required")
	}
	if utf8.RuneCountInString(r.SSID) > 32 {
		return errors.New("ssid must be at most 32 characters")
	}
	if utf8.RuneCountInString(r.Password) > 63 {
		return errors.New("password must be at most 63 characters")
	}
	if r.Encryption == "" {
		r.Encryption = "WPA2"
	}
	switch r.Encryption {
	case "WPA2", "WPA3", "WEP", "nopass":
	default:
		return errors.New("encryption must be one of WPA2, WPA3, WEP, nopass")
	}
	if utf8.RuneCountInString(r.BusinessName) > 40 {
		return errors.New("businessName must be at most 40 characters")
	}
	if r.ColorScheme == "" {
		r.ColorScheme = "white"
	}
	if _, ok := pdf.Palette[r.ColorScheme]; !ok {
		return errors.New("unknown colorScheme")
	}
	return nil
}

func (s *server) handleGenerate(w http.ResponseWriter, r *http.Request) {
	r.Body = http.MaxBytesReader(w, r.Body, 4<<10)
	var req generateRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid JSON body")
		return
	}
	if err := req.validate(); err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}

	data, err := pdf.Generate(pdf.Request{
		SSID:         req.SSID,
		Password:     req.Password,
		Encryption:   req.Encryption,
		BusinessName: req.BusinessName,
		ColorScheme:  req.ColorScheme,
	})
	if err != nil {
		log.Printf("generate pdf: %v", err)
		writeError(w, http.StatusInternalServerError, "failed to generate PDF")
		return
	}

	url, err := s.store.Save(randomName()+".pdf", data)
	if err != nil {
		log.Printf("store pdf: %v", err)
		writeError(w, http.StatusInternalServerError, "failed to store PDF")
		return
	}

	writeJSON(w, http.StatusOK, map[string]string{"url": url})
}

// randomName returns 16 random bytes as 32 hex chars — unguessable, which is
// what makes the public URL private-ish.
func randomName() string {
	var b [16]byte
	if _, err := rand.Read(b[:]); err != nil {
		panic(err) // crypto/rand failure is not recoverable
	}
	return hex.EncodeToString(b[:])
}

func writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(v)
}

func writeError(w http.ResponseWriter, status int, msg string) {
	writeJSON(w, status, map[string]string{"error": msg})
}

// withCORS allows the configured frontend origins to call the API.
func withCORS(allowed []string, next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		origin := r.Header.Get("Origin")
		for _, a := range allowed {
			if a == origin {
				w.Header().Set("Access-Control-Allow-Origin", origin)
				w.Header().Add("Vary", "Origin")
				break
			}
		}
		if r.Method == http.MethodOptions {
			w.Header().Set("Access-Control-Allow-Methods", "POST, OPTIONS")
			w.Header().Set("Access-Control-Allow-Headers", "Content-Type")
			w.WriteHeader(http.StatusNoContent)
			return
		}
		next.ServeHTTP(w, r)
	})
}

func main() {
	cfg := loadConfig()

	var store storage.Storage
	if cfg.StorageMode == "bunny" {
		store = storage.Bunny{
			Endpoint: cfg.BunnyEndpoint,
			Zone:     cfg.BunnyZone,
			Key:      cfg.BunnyKey,
			BaseURL:  strings.TrimRight(cfg.PublicBaseURL, "/"),
		}
	} else {
		store = storage.Local{
			Dir:     cfg.DataDir,
			BaseURL: strings.TrimRight(cfg.PublicBaseURL, "/"),
		}
	}

	s := &server{store: store}
	mux := http.NewServeMux()
	mux.HandleFunc("POST /api/generate", s.handleGenerate)
	mux.HandleFunc("GET /healthz", func(w http.ResponseWriter, _ *http.Request) {
		w.WriteHeader(http.StatusOK)
	})
	if cfg.StorageMode == "local" {
		mux.Handle("GET /files/", http.StripPrefix("/files/", http.FileServer(http.Dir(cfg.DataDir))))
	}

	log.Printf("listening on :%s (storage=%s)", cfg.Port, cfg.StorageMode)
	if err := http.ListenAndServe(":"+cfg.Port, withCORS(cfg.AllowedOrigins, mux)); err != nil {
		log.Fatal(err)
	}
}
