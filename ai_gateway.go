package main

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strings"
	"time"
)

// The two OpenRouter API keys
const (
	defaultKey1 = "" // Enter your OpenRouter key here
	defaultKey2 = "" // Enter your OpenRouter key here
)

// The three available free models in priority order
var defaultModels = []string{
	"meta-llama/llama-3.3-70b-instruct:free",
	"nvidia/nemotron-3-super-120b-a12b:free",
	"openai/gpt-oss-120b:free",
}

type AIGateway struct {
	app *App
}

func NewAIGateway(a *App) *AIGateway {
	return &AIGateway{app: a}
}

// optimizeContext slices RawData to prevent model crashes
func (g *AIGateway) optimizeContext(task AITaskRequest, maxTokens int) string {
	maxChars := maxTokens * 3
	rawData := task.RawData
	if len(rawData) > maxChars {
		rawData = rawData[:maxChars] + "... [TRUNCATED]"
	}

	return fmt.Sprintf("SYSTEM: You are a strict data processor.\nOBJECTIVE: %s\nEXPECTED OUTPUT FORMAT: %s\nINPUT DATA:\n%s",
		task.Objective, task.ExpectedFormat, rawData)
}

// CallOpenRouterWithRotation tries all key+model combinations until one succeeds.
// It rotates through both API keys and all available models automatically.
func (g *AIGateway) CallOpenRouterWithRotation(prompt string) (string, error) {
	settings := NewSettingsEngine(g.app)
	config, _ := settings.GetGlobalConfig()

	// Build key list — user keys first, then defaults
	keys := deduplicateStrings([]string{
		config.OpenRouterKey,
		config.OpenRouterVerifierKey,
		defaultKey1,
		defaultKey2,
	})

	// Build model list — configured model first, then all defaults
	models := deduplicateStrings([]string{
		config.OpenRouterModel,
	})
	models = append(models, defaultModels...)

	var lastErr error
	for _, key := range keys {
		if key == "" {
			continue
		}
		for _, model := range models {
			if model == "" {
				continue
			}
			result, err := g.callOpenRouter(key, model, prompt)
			if err == nil && result != "" {
				fmt.Printf("AIGateway: Success with key=%.8s... model=%s\n", key, model)
				return result, nil
			}
			lastErr = err
			fmt.Printf("AIGateway: key=%.8s... model=%s failed: %v\n", key, model, err)
		}
	}

	return "", fmt.Errorf("all OpenRouter key/model combinations failed. Last: %v", lastErr)
}

// ExecuteAITask routes the task to the active provider with automatic fallback
func (g *AIGateway) ExecuteAITask(task AITaskRequest) (string, error) {
	settings := NewSettingsEngine(g.app)
	config, err := settings.GetGlobalConfig()
	if err != nil {
		return "", err
	}

	prompt := g.optimizeContext(task, config.ContextLimit)

	// Try OpenRouter with full rotation first
	result, err := g.CallOpenRouterWithRotation(prompt)
	if err == nil && result != "" {
		return result, nil
	}
	fmt.Printf("AIGateway: OpenRouter rotation failed: %v, trying Ollama\n", err)

	// Fallback: Ollama
	result, ollamaErr := g.callOllama(config.OllamaURL, prompt)
	if ollamaErr == nil && result != "" {
		return result, nil
	}

	return "", fmt.Errorf("all AI providers failed. OpenRouter: %v | Ollama: %v", err, ollamaErr)
}

func (g *AIGateway) callOllama(url string, prompt string) (string, error) {
	if !strings.HasSuffix(url, "/api/generate") {
		url = strings.TrimSuffix(url, "/") + "/api/generate"
	}

	reqBody := map[string]interface{}{
		"model":  "llama3",
		"prompt": prompt,
		"stream": false,
	}

	data, _ := json.Marshal(reqBody)
	resp, err := http.Post(url, "application/json", bytes.NewBuffer(data))
	if err != nil {
		return "", err
	}
	defer resp.Body.Close()

	body, _ := io.ReadAll(resp.Body)
	var res struct {
		Response string `json:"response"`
	}
	json.Unmarshal(body, &res)
	return res.Response, nil
}

func (g *AIGateway) callOpenRouter(apiKey string, model string, prompt string) (string, error) {
	url := "https://openrouter.ai/api/v1/chat/completions"

	if apiKey == "" {
		return "", fmt.Errorf("no API key")
	}
	if model == "" {
		model = "meta-llama/llama-3.3-70b-instruct:free"
	}

	payload := map[string]interface{}{
		"model": model,
		"messages": []interface{}{
			map[string]interface{}{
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
	req.Header.Set("Authorization", "Bearer "+apiKey)
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("HTTP-Referer", "https://synapse-collab.app")
	req.Header.Set("X-Title", "Synapse AI")

	client := &http.Client{Timeout: 120 * time.Second}
	resp, err := client.Do(req)
	if err != nil {
		return "", fmt.Errorf("network error: %v", err)
	}
	defer resp.Body.Close()

	body, _ := io.ReadAll(resp.Body)

	if resp.StatusCode == 429 {
		return "", fmt.Errorf("rate limited (429)")
	}
	if resp.StatusCode == 401 || resp.StatusCode == 403 {
		return "", fmt.Errorf("auth error (%d)", resp.StatusCode)
	}
	if resp.StatusCode != http.StatusOK {
		return "", fmt.Errorf("HTTP %d: %.200s", resp.StatusCode, string(body))
	}

	var res struct {
		Choices []struct {
			Message struct {
				Content string `json:"content"`
			} `json:"message"`
		} `json:"choices"`
		Error *struct {
			Message string `json:"message"`
			Code    int    `json:"code"`
		} `json:"error"`
	}

	if err = json.Unmarshal(body, &res); err != nil {
		return "", fmt.Errorf("parse error: %v", err)
	}
	if res.Error != nil {
		return "", fmt.Errorf("API error %d: %s", res.Error.Code, res.Error.Message)
	}
	if len(res.Choices) > 0 && res.Choices[0].Message.Content != "" {
		return res.Choices[0].Message.Content, nil
	}
	return "", fmt.Errorf("empty response body: %.200s", string(body))
}

// callHuggingFace calls the HuggingFace Inference API (OpenAI-compatible chat completions)
func (g *AIGateway) callHuggingFace(token string, model string, prompt string) (string, error) {
	if token == "" {
		return "", fmt.Errorf("huggingface token not configured")
	}
	if model == "" {
		model = "deepseek-ai/DeepSeek-R1-Distill-Qwen-32B"
	}

	fmt.Printf("AIGateway: Calling HuggingFace model: %s\n", model)

	url := "https://api-inference.huggingface.co/v1/chat/completions"

	payload := map[string]interface{}{
		"model": model,
		"messages": []map[string]string{
			{"role": "user", "content": prompt},
		},
		"max_tokens":  2048,
		"temperature": 0.7,
	}

	data, err := json.Marshal(payload)
	if err != nil {
		return "", err
	}

	req, err := http.NewRequest("POST", url, bytes.NewBuffer(data))
	if err != nil {
		return "", err
	}
	req.Header.Set("Authorization", "Bearer "+token)
	req.Header.Set("Content-Type", "application/json")

	client := &http.Client{Timeout: 120 * time.Second}
	resp, err := client.Do(req)
	if err != nil {
		return "", fmt.Errorf("huggingface request failed: %v", err)
	}
	defer resp.Body.Close()

	body, err := io.ReadAll(resp.Body)
	if err != nil {
		return "", err
	}

	fmt.Printf("AIGateway: HuggingFace response status: %d\n", resp.StatusCode)

	if resp.StatusCode != http.StatusOK {
		return "", fmt.Errorf("huggingface returned status %d: %s", resp.StatusCode, string(body))
	}

	var result struct {
		Choices []struct {
			Message struct {
				Content string `json:"content"`
			} `json:"message"`
		} `json:"choices"`
	}

	if err := json.Unmarshal(body, &result); err != nil {
		return "", fmt.Errorf("failed to parse huggingface response: %v", err)
	}

	if len(result.Choices) > 0 && result.Choices[0].Message.Content != "" {
		response := result.Choices[0].Message.Content
		if idx := strings.Index(response, "</think>"); idx != -1 {
			response = strings.TrimSpace(response[idx+len("</think>"):])
		}
		if response == "" {
			response = result.Choices[0].Message.Content
		}
		return response, nil
	}

	return "", fmt.Errorf("empty response from huggingface")
}

// TestAIConnection pings the provider to check connectivity
func (g *AIGateway) TestAIConnection(provider string) (bool, error) {
	settings := NewSettingsEngine(g.app)
	config, err := settings.GetGlobalConfig()
	if err != nil {
		return false, err
	}

	switch strings.ToLower(provider) {
	case "ollama":
		url := strings.TrimSuffix(config.OllamaURL, "/") + "/api/tags"
		resp, err := http.Get(url)
		if err != nil {
			return false, err
		}
		defer resp.Body.Close()
		return resp.StatusCode == http.StatusOK, nil
	case "openrouter":
		_, err := g.CallOpenRouterWithRotation("Say OK in one word")
		return err == nil, err
	case "huggingface", "deepseek":
		if config.HuggingFaceToken == "" {
			return false, fmt.Errorf("huggingface token missing")
		}
		_, err := g.callHuggingFace(config.HuggingFaceToken, config.HuggingFaceModel, "Say OK")
		return err == nil, err
	case "bitnet":
		return true, nil
	}
	return false, fmt.Errorf("unknown provider")
}

// deduplicateStrings returns a slice with duplicate empty or repeated strings removed
func deduplicateStrings(in []string) []string {
	seen := map[string]bool{}
	out := []string{}
	for _, s := range in {
		if s != "" && !seen[s] {
			seen[s] = true
			out = append(out, s)
		}
	}
	return out
}
