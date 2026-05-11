package main

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"time"
)

// MLEngine communicates with the Python FastAPI inference server
type MLEngine struct {
	app     *App
	baseURL string
	client  *http.Client
}

func NewMLEngine(a *App) *MLEngine {
	return &MLEngine{
		app:     a,
		baseURL: "http://127.0.0.1:8787",
		client:  &http.Client{Timeout: 10 * time.Second},
	}
}

// ── Response types ─────────────────────────────────────────────

type SentimentResult struct {
	Label      string             `json:"label"`
	Confidence float64            `json:"confidence"`
	Scores     map[string]float64 `json:"scores"`
}

type DifficultyResult struct {
	Label      string             `json:"label"`
	Confidence float64            `json:"confidence"`
	Scores     map[string]float64 `json:"scores"`
}

type TagResult struct {
	Tags   []string           `json:"tags"`
	Scores map[string]float64 `json:"scores"`
}

type DurationResult struct {
	PredictedDays float64 `json:"predicted_days"`
}

type BatchSentimentItem struct {
	Text       string  `json:"text"`
	Label      string  `json:"label"`
	Confidence float64 `json:"confidence"`
}

type TeamHealthResult struct {
	Results []BatchSentimentItem `json:"results"`
	Summary map[string]float64   `json:"summary"`
}

// ── Core Methods ───────────────────────────────────────────────

// PredictSentiment analyzes the emotion of a chat message
func (m *MLEngine) PredictSentiment(text string) (*SentimentResult, error) {
	body, err := m.post("/predict/sentiment", map[string]string{"text": text})
	if err != nil {
		return nil, err
	}
	var result SentimentResult
	if err := json.Unmarshal(body, &result); err != nil {
		return nil, fmt.Errorf("parse error: %v", err)
	}
	return &result, nil
}

// PredictDifficulty predicts the difficulty level of a task
func (m *MLEngine) PredictDifficulty(title string, description string) (*DifficultyResult, error) {
	text := title + ". " + description
	body, err := m.post("/predict/difficulty", map[string]string{"text": text})
	if err != nil {
		return nil, err
	}
	var result DifficultyResult
	if err := json.Unmarshal(body, &result); err != nil {
		return nil, fmt.Errorf("parse error: %v", err)
	}
	return &result, nil
}

// PredictTags predicts domain tags for a task
func (m *MLEngine) PredictTags(title string, description string) (*TagResult, error) {
	text := title + ". " + description
	body, err := m.post("/predict/tags", map[string]string{"text": text})
	if err != nil {
		return nil, err
	}
	var result TagResult
	if err := json.Unmarshal(body, &result); err != nil {
		return nil, fmt.Errorf("parse error: %v", err)
	}
	return &result, nil
}

// PredictDuration predicts the number of days to complete a task
func (m *MLEngine) PredictDuration(title string, description string, difficulty string) (*DurationResult, error) {
	text := fmt.Sprintf("%s. %s [%s]", title, description, difficulty)
	body, err := m.post("/predict/duration", map[string]string{"text": text})
	if err != nil {
		return nil, err
	}
	var result DurationResult
	if err := json.Unmarshal(body, &result); err != nil {
		return nil, fmt.Errorf("parse error: %v", err)
	}
	return &result, nil
}

// AnalyzeTeamHealth analyzes the last N chat messages to produce team health metrics
func (m *MLEngine) AnalyzeTeamHealth(projectId string) (*TeamHealthResult, error) {
	// Grab last 50 messages from the project's chat history
	var messages []string
	if m.app.chatEngine != nil {
		history := m.app.chatEngine.GetChatHistory(projectId)
		for _, msg := range history {
			if !msg.IsAI && !msg.IsSystem {
				messages = append(messages, msg.Text)
			}
		}
	}

	if len(messages) == 0 {
		return &TeamHealthResult{
			Results: []BatchSentimentItem{},
			Summary: map[string]float64{
				"joy": 100.0, "sadness": 0, "anger": 0,
				"fear": 0, "love": 0, "surprise": 0,
			},
		}, nil
	}

	body, err := m.post("/predict/sentiment/batch", map[string]interface{}{"texts": messages})
	if err != nil {
		return nil, err
	}
	var result TeamHealthResult
	if err := json.Unmarshal(body, &result); err != nil {
		return nil, fmt.Errorf("parse error: %v", err)
	}
	return &result, nil
}

// CheckMLHealth checks if the ML inference server is running
func (m *MLEngine) CheckMLHealth() (map[string]interface{}, error) {
	resp, err := m.client.Get(m.baseURL + "/health")
	if err != nil {
		return nil, fmt.Errorf("ML server unreachable: %v", err)
	}
	defer resp.Body.Close()

	body, _ := io.ReadAll(resp.Body)
	var result map[string]interface{}
	json.Unmarshal(body, &result)
	return result, nil
}

// ── HTTP helper ────────────────────────────────────────────────

func (m *MLEngine) post(endpoint string, payload interface{}) ([]byte, error) {
	data, err := json.Marshal(payload)
	if err != nil {
		return nil, err
	}

	resp, err := m.client.Post(m.baseURL+endpoint, "application/json", bytes.NewBuffer(data))
	if err != nil {
		return nil, fmt.Errorf("ML server error: %v", err)
	}
	defer resp.Body.Close()

	body, err := io.ReadAll(resp.Body)
	if err != nil {
		return nil, err
	}

	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("ML server returned %d: %s", resp.StatusCode, string(body))
	}

	return body, nil
}
