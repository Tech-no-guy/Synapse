package main

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"time"
)

// SetAIProvider updates the active AI provider
func (a *App) SetAIProvider(provider string, apiKey string) {
	a.aiProvider = provider
	a.aiApiKey = apiKey
	fmt.Printf("AI Provider set to: %s\n", provider)
}

// GenerateText routes generation through the AIGateway
func (a *App) GenerateText(prompt string, context string) (string, error) {
	gateway := NewAIGateway(a)
	task := AITaskRequest{
		Objective:      prompt,
		ExpectedFormat: "A helpful, concise response.",
		RawData:        context,
	}
	return gateway.ExecuteAITask(task)
}

// DeconstructProject uses AI to return structured JSON tasks
func (a *App) DeconstructProject(prompt string) (interface{}, error) {
	aiPrompt := fmt.Sprintf(`Analyze the following project description and break it down into a list of actionable tasks.
Project Description: %s

Return a JSON object with a "tasks" key containing an array of task objects.
Each task object MUST have:
- "id": a unique short string ID (e.g., "task-1")
- "title": a concise title
- "description": a brief detail of the task
- "status": set to "Pending"
- "assigneeId": set to an empty string ""

Strictly return valid JSON only. No conversational filler or markdown blocks.`, prompt)

	resp, err := a.GenerateText(aiPrompt, "Project Architect Mode")
	if err != nil {
		return nil, err
	}

	// Robust cleaning of AI output to extract JSON
	start := strings.Index(resp, "{")
	end := strings.LastIndex(resp, "}")
	if start == -1 || end == -1 || end < start {
		// Try array format if object fails
		start = strings.Index(resp, "[")
		end = strings.LastIndex(resp, "]")
		if start == -1 || end == -1 || end < start {
			return nil, fmt.Errorf("could not find valid JSON in AI response: %s", resp)
		}
	}

	cleanJSON := resp[start : end+1]
	var result interface{}
	err = json.Unmarshal([]byte(cleanJSON), &result)
	return result, err
}

// AskOllama sends a prompt to the local Ollama instance
func (a *App) AskOllama(prompt string) (string, error) {
	url := "http://localhost:11434/api/generate"
	model := "gemma2:2b" // Use available model

	fmt.Printf("Calling Ollama (Model: %s)...\n", model)

	requestBody, err := json.Marshal(map[string]interface{}{
		"model":  model,
		"prompt": prompt,
		"stream": false,
	})
	if err != nil {
		return "", err
	}

	resp, err := http.Post(url, "application/json", bytes.NewBuffer(requestBody))
	if err != nil {
		fmt.Printf("Ollama Connection Error: %v\n", err)
		return "", fmt.Errorf("failed to connect to Ollama: %v", err)
	}
	defer resp.Body.Close()

	body, err := io.ReadAll(resp.Body)
	if err != nil {
		return "", err
	}

	if resp.StatusCode != http.StatusOK {
		fmt.Printf("Ollama Error Response: %s\n", string(body))
		return "", fmt.Errorf("ollama returned error: %s", string(body))
	}

	var ollamaResponse struct {
		Response string `json:"response"`
	}
	err = json.Unmarshal(body, &ollamaResponse)
	if err != nil {
		return "", err
	}

	return ollamaResponse.Response, nil
}

// AskOpenRouter handles direct queries to the OpenRouter API
func (a *App) AskOpenRouter(prompt string) (string, error) {
	settings := NewSettingsEngine(a)
	config, err := settings.GetGlobalConfig()
	if err != nil {
		return "", err
	}

	if config.OpenRouterKey == "" {
		return "", fmt.Errorf("open router key not configured")
	}

	fmt.Printf("Calling OpenRouter API (Key: %s...)\n", config.OpenRouterKey[:10])

	url := "https://openrouter.ai/api/v1/chat/completions"

	payload := map[string]interface{}{
		"model": "alpindale/goliath-120b",
		"messages": []map[string]interface{}{
			{
				"role":    "user",
				"content": prompt,
			},
		},
	}

	data, _ := json.Marshal(payload)
	req, err := http.NewRequest("POST", url, bytes.NewBuffer(data))
	if err != nil {
		return "", err
	}

	req.Header.Set("Authorization", "Bearer "+config.OpenRouterKey)
	req.Header.Set("Content-Type", "application/json")

	client := &http.Client{Timeout: 60 * time.Second}
	resp, err := client.Do(req)
	if err != nil {
		return "", err
	}
	defer resp.Body.Close()

	body, _ := io.ReadAll(resp.Body)
	var res struct {
		Choices []struct {
			Message struct {
				Content string `json:"content"`
			} `json:"message"`
		} `json:"choices"`
	}

	err = json.Unmarshal(body, &res)
	if err != nil {
		return "", fmt.Errorf("failed to parse openrouter response: %v", err)
	}

	if len(res.Choices) > 0 {
		return res.Choices[0].Message.Content, nil
	}

	return "", fmt.Errorf("empty response from openrouter")
}

// GetAIConfig reads the AI configuration from config.json or environment variables
func (a *App) GetAIConfig() (AIConfig, error) {
	configPath := filepath.Join(getAppDir(), "config.json")
	var config struct {
		AI AIConfig `json:"ai"`
	}

	data, err := os.ReadFile(configPath)
	if err == nil {
		json.Unmarshal(data, &config)
	}

	// Fallback to environment variables if not set in config
	if config.AI.OpenRouterKey == "" {
		config.AI.OpenRouterKey = os.Getenv("OPENROUTER_API_KEY")
	}
	if config.AI.HuggingFaceToken == "" {
		config.AI.HuggingFaceToken = os.Getenv("HF_TOKEN")
	}

	// Set sensible defaults
	if config.AI.ContextLimit == 0 {
		config.AI.ContextLimit = 4096
	}
	if config.AI.OllamaURL == "" {
		config.AI.OllamaURL = "http://localhost:11434"
	}
	if config.AI.ActiveProvider == "" {
		config.AI.ActiveProvider = "openrouter"
	}
	if config.AI.HuggingFaceModel == "" {
		config.AI.HuggingFaceModel = "deepseek-ai/DeepSeek-R1-Distill-Qwen-32B"
	}

	return config.AI, nil
}

// SaveAIConfig updates only the AI configuration in config.json
func (a *App) SaveAIConfig(openRouterKey string) error {
	configPath := filepath.Join(getAppDir(), "config.json")

	// Read existing config to preserve other fields
	data, _ := os.ReadFile(configPath)
	var fullConfig map[string]interface{}
	json.Unmarshal(data, &fullConfig)
	if fullConfig == nil {
		fullConfig = make(map[string]interface{})
	}

	// Ensure the "ai" key exists and is a map
	aiConfigMap, ok := fullConfig["ai"].(map[string]interface{})
	if !ok {
		aiConfigMap = make(map[string]interface{})
	}

	// Update specific fields
	aiConfigMap["openRouterKey"] = openRouterKey
	// The instruction implies setting active provider to gemini, but the function is about OpenRouterKey.
	// Assuming the intent is to update the OpenRouterKey and potentially other fields.
	// For now, only updating openRouterKey as per the explicit instruction.
	// If "gemini" is to be the active provider, it should be set explicitly.
	// The original code had hardcoded values, let's try to preserve existing if possible,
	// or set sensible defaults if they are not present.
	if _, ok := aiConfigMap["activeProvider"]; !ok {
		aiConfigMap["activeProvider"] = "openrouter" // Default if not set
	}
	if _, ok := aiConfigMap["ollamaURL"]; !ok {
		aiConfigMap["ollamaURL"] = "http://localhost:11434"
	}
	if _, ok := aiConfigMap["contextLimit"]; !ok {
		aiConfigMap["contextLimit"] = 4096
	}

	fullConfig["ai"] = aiConfigMap

	newData, err := json.MarshalIndent(fullConfig, "", "  ")
	if err != nil {
		return err
	}

	return os.WriteFile(configPath, newData, 0644)
}

// TestOllama checks if the Ollama server is reachable
func (a *App) TestOllama() (string, error) {
	url := "http://localhost:11434/api/tags"
	resp, err := http.Get(url)
	if err != nil {
		return "Ollama Offline", fmt.Errorf("could not connect to Ollama: %v", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode == http.StatusOK {
		return "Ollama Online", nil
	}
	return "Ollama Error", fmt.Errorf("ollama returned status %d", resp.StatusCode)
}
