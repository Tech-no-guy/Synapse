package main

import (
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"time"

	wailsRuntime "github.com/wailsapp/wails/v2/pkg/runtime"
)

// Workspace handles all collaborative features within a project
type Workspace struct {
	app *App
}

func NewWorkspace(a *App) *Workspace {
	return &Workspace{app: a}
}

// AI Task Allocator: DeconstructProject calls the local LLM and returns a structured JSON task list.
func (w *Workspace) DeconstructProject(prompt string) (TaskJSON, error) {
	fmt.Printf("Workspace: Deconstructing project: %s\n", prompt)

	raw, err := w.app.DeconstructProject(prompt)
	if err != nil {
		fmt.Printf("Workspace AI Error: %v\n", err)
		return TaskJSON{}, err
	}

	// Convert raw interface{} to TaskJSON
	data, err := json.Marshal(raw)
	if err != nil {
		return TaskJSON{}, err
	}

	var result TaskJSON
	if err := json.Unmarshal(data, &result); err != nil {
		return TaskJSON{}, err
	}

	return result, nil
}

// Group Chat & AI Participant: BroadcastChatMessage broadcasts a message and handles @ai triggers.
func (w *Workspace) BroadcastChatMessage(roomID, message string) error {
	fmt.Printf("Workspace: Broadcasting to %s: %s\n", roomID, message)
	return w.app.BroadcastMessage(roomID, message)
}

// File Sharing Space: UploadArtifact handles project asset storage with encryption.
func (w *Workspace) UploadArtifact(projectName string, fileName string, data []byte, path string) error {
	fmt.Printf("Workspace: Uploading %s to %s\n", fileName, path)
	err := os.MkdirAll(filepath.Dir(path), 0755)
	if err != nil {
		return err
	}
	return w.app.WriteEncryptedFile(projectName, path, data)
}

// File Sharing Space: ListArtifacts returns metadata for shared project assets.
func (w *Workspace) ListArtifacts(projectName string) ([]FileMeta, error) {
	nodes, err := w.app.ListProjectFiles(projectName)
	if err != nil {
		return nil, err
	}

	var metas []FileMeta
	for _, node := range nodes {
		metas = append(metas, FileMeta{
			Name:       node.Name,
			Size:       node.Size,
			Path:       node.Path,
			LastEdited: time.Now().Format("02 Jan 15:04"),
			Type:       strings.ToUpper(strings.TrimPrefix(filepath.Ext(node.Name), ".")),
		})
	}
	return metas, nil
}

// Real-Time Code Editor: SyncEditorDelta broadcasts editor deltas to peers.
func (w *Workspace) SyncEditorDelta(fileID string, delta string) error {
	w.app.BroadcastSync(SyncPayload{
		Type: "editor",
		Data: map[string]string{
			"fileID": fileID,
			"delta":  delta,
		},
	})
	return nil
}

// Real-Time Code Editor: SaveCodeFile persists editor contents with encryption.
func (w *Workspace) SaveCodeFile(projectName string, relativePath string, content string) error {
	fmt.Printf("Workspace: Saving code file: %s/%s\n", projectName, relativePath)
	fullPath := resolveProjectPath(projectName, relativePath)
	err := os.MkdirAll(filepath.Dir(fullPath), 0755)
	if err != nil {
		return err
	}
	return w.app.WriteEncryptedFile(projectName, fullPath, []byte(content))
}

// ───────────────────────────────────────────────────────────────────────────
// RAG KNOWLEDGE BASE — Project-scoped document ingestion and semantic query
// ───────────────────────────────────────────────────────────────────────────

// SelectAndIngestDocument opens a native file dialog and ingests the document into the project RAG.
func (w *Workspace) SelectAndIngestDocument(projectID string) error {
	w.app.emitLog("Opening file picker for RAG ingestion...")
	path, err := wailsRuntime.OpenFileDialog(w.app.ctx, wailsRuntime.OpenDialogOptions{
		Title: "Select Document to Index",
		Filters: []wailsRuntime.FileFilter{
			{
				DisplayName: "Documents (*.txt, *.md, *.pdf, *.csv, *.json, *.go, *.ts, *.py)",
				Pattern:     "*.txt;*.md;*.pdf;*.csv;*.json;*.go;*.ts;*.tsx;*.js;*.py",
			},
		},
	})

	if err != nil {
		return err
	}
	if path == "" {
		return nil // user cancelled
	}

	return w.app.IngestTextFileForProject(projectID, path)
}

// QueryKnowledge performs a RAG search on the project's knowledge base and returns an AI-synthesized answer.
func (w *Workspace) QueryKnowledge(projectID, question string) (string, error) {
	fmt.Printf("Workspace: QueryKnowledge [%s]: %s\n", projectID, question)
	return w.app.QueryKnowledgeForProject(projectID, question)
}

// ListKBSources returns all ingested document sources for a project with chunk counts.
func (w *Workspace) ListKBSources(projectID string) ([]map[string]interface{}, error) {
	return w.app.ListKBSources(projectID)
}

// DeleteKBSource removes all chunks from a specific document from the project KB.
func (w *Workspace) DeleteKBSource(projectID, source string) error {
	return w.app.DeleteKBSource(projectID, source)
}
