package main

import (
	"encoding/json"
	"os"
	"path/filepath"
	"strings"
	"sync"
)

type SettingsEngine struct {
	app *App
	mu  sync.RWMutex
}

func NewSettingsEngine(a *App) *SettingsEngine {
	return &SettingsEngine{app: a}
}

func (s *SettingsEngine) GetGlobalConfig() (AIConfig, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()

	configPath := filepath.Join(getAppDir(), "config.json")
	var config struct {
		AI AIConfig `json:"ai"`
	}

	data, err := os.ReadFile(configPath)
	if err != nil && !os.IsNotExist(err) {
		return AIConfig{}, err
	}

	if err == nil {
		json.Unmarshal(data, &config)
	}

	// Always set defaults for empty/missing fields (handles both missing file AND missing ai section)
	if config.AI.ActiveProvider == "" {
		config.AI.ActiveProvider = "openrouter"
	}
	if config.AI.OllamaURL == "" {
		config.AI.OllamaURL = "http://localhost:11434"
	}
	if config.AI.OllamaModel == "" {
		config.AI.OllamaModel = "llama3"
	}
	if config.AI.BitNetModel == "" {
		config.AI.BitNetModel = "bitnet-1.58b"
	}
	if config.AI.OpenRouterURL == "" {
		config.AI.OpenRouterURL = "https://openrouter.ai/api/v1"
	}
	if config.AI.OpenRouterModel == "" || config.AI.OpenRouterModel == "deepseek/deepseek-r1" {
		config.AI.OpenRouterModel = "meta-llama/llama-3.3-70b-instruct:free"
	}
	if config.AI.OpenRouterVerifierModel == "" {
		config.AI.OpenRouterVerifierModel = "nvidia/nemotron-3-super-120b-a12b:free"
	}
	// Default API keys — baked in so the app works out of the box.
	// User can override these at any time via Settings → AI Providers.
	if config.AI.OpenRouterKey == "" {
		if v := os.Getenv("OPENROUTER_API_KEY"); v != "" {
			config.AI.OpenRouterKey = v
		} else {
			config.AI.OpenRouterKey = "" 
		}
	}
	if config.AI.OpenRouterVerifierKey == "" {
		if v := os.Getenv("OPENROUTER_VERIFIER_KEY"); v != "" {
			config.AI.OpenRouterVerifierKey = v
		} else {
			config.AI.OpenRouterVerifierKey = "" 
		}
	}
	if config.AI.HuggingFaceToken == "" {
		config.AI.HuggingFaceToken = os.Getenv("HF_TOKEN")
	}
	if config.AI.HuggingFaceModel == "" {
		config.AI.HuggingFaceModel = "deepseek-ai/DeepSeek-R1-Distill-Qwen-32B"
	}
	if config.AI.ContextLimit == 0 {
		config.AI.ContextLimit = 4096
	}
	if config.AI.NetworkPort == 0 {
		config.AI.NetworkPort = 8080
	}
	if config.AI.StoragePath == "" {
		config.AI.StoragePath = "./synapse_data"
	}

	return config.AI, nil
}

func (s *SettingsEngine) SaveGlobalConfig(newConfig AIConfig) error {
	s.mu.Lock()
	defer s.mu.Unlock()

	configPath := filepath.Join(getAppDir(), "config.json")

	// Read existing to preserve other fields (like user profile)
	data, err := os.ReadFile(configPath)
	var fullConfig map[string]interface{}
	if err == nil {
		json.Unmarshal(data, &fullConfig)
	} else {
		fullConfig = make(map[string]interface{})
	}

	fullConfig["ai"] = newConfig

	newData, err := json.MarshalIndent(fullConfig, "", "  ")
	if err != nil {
		return err
	}

	if err := os.WriteFile(configPath, newData, 0644); err != nil {
		return err
	}

	// Also persist key settings to .env for env-based fallback loading
	s.writeEnv(newConfig)
	return nil
}

// writeEnv persists important AI configuration fields to the local .env file.
func (s *SettingsEngine) writeEnv(cfg AIConfig) {
	// Search for .env in the same locations loadEnv checks
	envPath := ""
	if ex, err := os.Executable(); err == nil {
		envPath = filepath.Join(filepath.Dir(ex), ".env")
	}
	if cwd, err := os.Getwd(); err == nil {
		candidate := filepath.Join(cwd, ".env")
		if _, err := os.Stat(candidate); err == nil {
			envPath = candidate // prefer cwd if file exists there
		}
	}
	if envPath == "" {
		envPath = filepath.Join(getAppDir(), ".env")
	}

	lines := []string{
		"OPENROUTER_API_KEY=" + cfg.OpenRouterKey,
		"OPENROUTER_VERIFIER_KEY=" + cfg.OpenRouterVerifierKey,
		"OPENROUTER_GENERATOR_MODEL=" + cfg.OpenRouterModel,
		"OPENROUTER_VERIFIER_MODEL=" + cfg.OpenRouterVerifierModel,
		"OLLAMA_HOST=" + cfg.OllamaURL,
		"HF_TOKEN=" + cfg.HuggingFaceToken,
	}

	content := strings.Join(lines, "\n") + "\n"
	os.WriteFile(envPath, []byte(content), 0644)
}

