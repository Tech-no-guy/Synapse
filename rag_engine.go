package main

import (
	"bytes"
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"sync"

	"github.com/google/uuid"
	"github.com/ledongthuc/pdf"
)

// DocumentChunk represents a piece of text from an ingested document
type DocumentChunk struct {
	ID        string `json:"id"`
	ProjectID string `json:"projectId"`
	Source    string `json:"source"` // original filename
	Text      string `json:"text"`
	NodeID    string `json:"nodeId"` // which node ingested this
}

var kbMu sync.RWMutex

func getKBChunksPath(projectID string) string {
	return filepath.Join(getAppDir(), "rag_"+sanitizeName(projectID)+".json")
}

// loadChunks reads and decrypts stored document chunks for a project from disk.
func loadChunks(a *App, projectID string) ([]DocumentChunk, error) {
	kbMu.RLock()
	defer kbMu.RUnlock()

	raw, err := os.ReadFile(getKBChunksPath(projectID))
	if err != nil {
		if os.IsNotExist(err) {
			return []DocumentChunk{}, nil
		}
		return nil, err
	}

	// Attempt decryption if app is available and project has a key
	data := raw
	if a != nil {
		if key, keyErr := a.getProjectKey(projectID); keyErr == nil {
			if decrypted, decErr := DecryptData(string(raw), key); decErr == nil {
				data = decrypted
			}
			// If decrypt fails, raw is likely plaintext JSON from before encryption — use as-is
		}
	}

	var chunks []DocumentChunk
	json.Unmarshal(data, &chunks)
	return chunks, nil
}

// saveChunks encrypts and writes chunks to disk for a project.
func saveChunks(a *App, projectID string, chunks []DocumentChunk) error {
	kbMu.Lock()
	defer kbMu.Unlock()

	data, err := json.MarshalIndent(chunks, "", "  ")
	if err != nil {
		return err
	}

	// Encrypt if project key is available
	var toWrite []byte
	if a != nil {
		if key, keyErr := a.getProjectKey(projectID); keyErr == nil {
			if encrypted, encErr := EncryptData(data, key); encErr == nil {
				toWrite = []byte(encrypted)
			}
		}
	}
	if toWrite == nil {
		toWrite = data // fallback: no key available
	}

	return os.WriteFile(getKBChunksPath(projectID), toWrite, 0644)
}

// IngestTextFile reads a file, splits it into chunks, and stores them for the project.
func (a *App) IngestTextFile(path string) error {
	return a.IngestTextFileForProject("global", path)
}

// IngestTextFileForProject ingests a document for a specific project.
func (a *App) IngestTextFileForProject(projectID, path string) error {
	fmt.Printf("RAG: Ingesting %s for project %s\n", path, projectID)

	ext := strings.ToLower(filepath.Ext(path))
	var content string
	var err error

	switch ext {
	case ".pdf":
		content, err = extractPDFText(path)
		if err != nil {
			return fmt.Errorf("PDF extraction failed: %v", err)
		}
	case ".txt", ".md", ".csv", ".json", ".go", ".ts", ".tsx", ".js", ".py":
		data, err := os.ReadFile(path)
		if err != nil {
			return fmt.Errorf("failed to read file: %v", err)
		}
		content = string(data)
	default:
		return fmt.Errorf("unsupported format: %s", ext)
	}

	if strings.TrimSpace(content) == "" {
		return fmt.Errorf("file has no extractable text")
	}

	rawChunks := splitIntoChunks(content, 400)
	fmt.Printf("RAG: Split %s into %d chunks\n", filepath.Base(path), len(rawChunks))

	existing, _ := loadChunks(a, projectID)

	// Remove old chunks from same source before re-ingesting
	source := filepath.Base(path)
	var filtered []DocumentChunk
	for _, c := range existing {
		if c.Source != source {
			filtered = append(filtered, c)
		}
	}

	local, _ := a.GetLocalNode()
	nodeID := local.ID

	for _, text := range rawChunks {
		filtered = append(filtered, DocumentChunk{
			ID:        uuid.New().String(),
			ProjectID: projectID,
			Source:    source,
			Text:      text,
			NodeID:    nodeID,
		})
	}

	if err := saveChunks(a, projectID, filtered); err != nil {
		return err
	}

	// Broadcast ingestion event to all mesh nodes so they can sync
	a.BroadcastSync(SyncPayload{
		Type:    "kb-ingest",
		Project: projectID,
		Data: map[string]interface{}{
			"source": source,
			"count":  len(rawChunks),
			"nodeId": nodeID,
		},
	})

	a.emitLog(fmt.Sprintf("Knowledge Base: Indexed %d chunks from '%s'", len(rawChunks), source))
	return nil
}

// QueryKnowledge performs keyword retrieval + AI-synthesized answer for a project.
func (a *App) QueryKnowledge(question string) (string, error) {
	return a.QueryKnowledgeForProject("global", question)
}

// QueryKnowledgeForProject searches the RAG store for a project and asks the AI.
func (a *App) QueryKnowledgeForProject(projectID, question string) (string, error) {
	fmt.Printf("RAG: Query [%s]: %s\n", projectID, question)

	chunks, err := loadChunks(a, projectID)
	if err != nil || len(chunks) == 0 {
		return "No documents have been indexed yet for this project. Please upload some files first.", nil
	}

	// Keyword retrieval: score every chunk by term overlap with the question
	queryTerms := tokenize(question)
	type scored struct {
		chunk DocumentChunk
		score float64
	}

	var results []scored
	for _, chunk := range chunks {
		score := keywordScore(queryTerms, chunk.Text)
		if score > 0 {
			results = append(results, scored{chunk, score})
		}
	}

	// Sort by descending score
	sort.Slice(results, func(i, j int) bool {
		return results[i].score > results[j].score
	})

	// Take top 5 most relevant chunks
	topN := 5
	if len(results) < topN {
		topN = len(results)
	}

	if topN == 0 {
		// No keyword matches — pass a sample of all chunks
		topN = 3
		if len(chunks) < topN {
			topN = len(chunks)
		}
		for i := 0; i < topN; i++ {
			results = append(results, scored{chunks[i], 0})
		}
	}

	var contextParts []string
	for i := 0; i < topN; i++ {
		contextParts = append(contextParts,
			fmt.Sprintf("[Source: %s]\n%s", results[i].chunk.Source, results[i].chunk.Text))
	}
	context := strings.Join(contextParts, "\n\n---\n\n")

	// Use AI to synthesize an answer from the retrieved chunks
	ragPrompt := fmt.Sprintf(`You are a helpful AI assistant for a collaborative software development team.
Answer the user's question based ONLY on the provided project documents.
If the answer is not in the documents, say so clearly.

USER QUESTION:
%s

PROJECT DOCUMENTS (retrieved context):
%s

INSTRUCTIONS:
- Give a clear, concise answer based on the context above
- Quote relevant parts if helpful
- Use markdown formatting
- If the answer is not found, say "I cannot find the answer to that in the project knowledge base."`, question, context)

	gateway := NewAIGateway(a)
	answer, err := gateway.CallOpenRouterWithRotation(ragPrompt)
	if err != nil {
		// Fallback: return the raw top chunks as a summary
		return fmt.Sprintf("**AI synthesis unavailable.** Here are the most relevant document excerpts:\n\n%s", context), nil
	}

	return answer, nil
}

// ListKBSources returns a list of unique document sources ingested for a project.
func (a *App) ListKBSources(projectID string) ([]map[string]interface{}, error) {
	chunks, err := loadChunks(a, projectID)
	if err != nil {
		return nil, err
	}

	seen := map[string]int{}
	for _, c := range chunks {
		seen[c.Source]++
	}

	var result []map[string]interface{}
	for source, count := range seen {
		result = append(result, map[string]interface{}{
			"source": source,
			"chunks": count,
		})
	}
	return result, nil
}

// DeleteKBSource removes all chunks from a specific document source.
func (a *App) DeleteKBSource(projectID, source string) error {
	chunks, err := loadChunks(a, projectID)
	if err != nil {
		return err
	}

	var kept []DocumentChunk
	for _, c := range chunks {
		if c.Source != source {
			kept = append(kept, c)
		}
	}

	return saveChunks(a, projectID, kept)
}

// extractPDFText reads all text from a PDF file
func extractPDFText(path string) (string, error) {
	f, r, err := pdf.Open(path)
	if err != nil {
		return "", err
	}
	defer f.Close()

	var buf bytes.Buffer
	b, err := r.GetPlainText()
	if err != nil {
		return "", err
	}
	buf.ReadFrom(b)
	return buf.String(), nil
}

// splitIntoChunks divides text into pieces of approximately maxWords words
func splitIntoChunks(text string, maxWords int) []string {
	paragraphs := strings.Split(text, "\n\n")
	var chunks []string
	var current strings.Builder
	wordCount := 0

	for _, p := range paragraphs {
		words := strings.Fields(p)
		if len(words) == 0 {
			continue
		}
		if wordCount+len(words) > maxWords && current.Len() > 0 {
			chunks = append(chunks, strings.TrimSpace(current.String()))
			current.Reset()
			wordCount = 0
		}
		if current.Len() > 0 {
			current.WriteString("\n\n")
		}
		current.WriteString(p)
		wordCount += len(words)
	}
	if current.Len() > 0 {
		chunks = append(chunks, strings.TrimSpace(current.String()))
	}
	return chunks
}

// tokenize splits text into meaningful lowercase words (stops words skipped)
func tokenize(text string) []string {
	stopWords := map[string]bool{
		"the": true, "a": true, "an": true, "is": true, "are": true,
		"was": true, "be": true, "to": true, "of": true, "and": true,
		"in": true, "it": true, "that": true, "for": true, "on": true,
		"with": true, "as": true, "do": true, "this": true, "how": true,
		"what": true, "by": true, "from": true, "at": true,
	}
	words := strings.Fields(strings.ToLower(text))
	var tokens []string
	for _, w := range words {
		w = strings.Trim(w, ".,!?;:\"'()")
		if len(w) > 2 && !stopWords[w] {
			tokens = append(tokens, w)
		}
	}
	return tokens
}

// keywordScore returns how many query terms appear in the chunk text (normalized)
func keywordScore(queryTerms []string, chunkText string) float64 {
	lower := strings.ToLower(chunkText)
	hits := 0
	for _, term := range queryTerms {
		if strings.Contains(lower, term) {
			hits++
		}
	}
	if len(queryTerms) == 0 {
		return 0
	}
	return float64(hits) / float64(len(queryTerms))
}
