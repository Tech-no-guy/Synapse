package main

import (
	"fmt"
	"os"
	"path/filepath"
	"strings"
)

func getAppDir() string {
	configDir, err := os.UserConfigDir()
	if err != nil {
		// Fallback if unable to resolve OS config path natively
		ex, _ := os.Executable()
		return filepath.Dir(ex)
	}

	appDir := filepath.Join(configDir, "Synapse")
	// Ensure the OS local workspace profile directory is generated out-of-the-box
	os.MkdirAll(appDir, 0755)

	return appDir
}

func loadEnv() {
	// Search for .env in multiple locations (most specific first)
	candidates := []string{}

	// 1. Executable directory (production install)
	if ex, err := os.Executable(); err == nil {
		candidates = append(candidates, filepath.Join(filepath.Dir(ex), ".env"))
	}

	// 2. Current working directory (wails dev / dev mode)
	if cwd, err := os.Getwd(); err == nil {
		candidates = append(candidates, filepath.Join(cwd, ".env"))
	}

	// 3. App config dir (persisted settings)
	candidates = append(candidates, filepath.Join(getAppDir(), ".env"))

	for _, envPath := range candidates {
		data, err := os.ReadFile(envPath)
		if err != nil {
			continue
		}
		fmt.Printf("loadEnv: Loading .env from: %s\n", envPath)

		lines := strings.Split(string(data), "\n")
		for _, line := range lines {
			line = strings.TrimSpace(line)
			if line == "" || strings.HasPrefix(line, "#") {
				continue
			}
			parts := strings.SplitN(line, "=", 2)
			if len(parts) == 2 {
				key := strings.TrimSpace(parts[0])
				value := strings.TrimSpace(parts[1])
				value = strings.Trim(value, `"'`+"\r")
				// Don't overwrite already-set env vars (system env takes priority)
				if os.Getenv(key) == "" {
					os.Setenv(key, value)
				}
			}
		}
		// Stop after first successful .env file
		return
	}
}

// sanitizeName replaces spaces with underscores for safe filesystem paths
func sanitizeName(name string) string {
	return strings.ReplaceAll(name, " ", "_")
}

// getEnvOrDefault returns the env variable value if set and non-empty,
// otherwise returns the hardcoded fallback default.
func getEnvOrDefault(key, fallback string) string {
	if val := os.Getenv(key); val != "" {
		return val
	}
	return fallback
}
