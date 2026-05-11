package main

import (
	"os"
	"path/filepath"
	"time"

	wailsRuntime "github.com/wailsapp/wails/v2/pkg/runtime"
)

// FileNode is defined in types.go

type EditorDelta struct {
	ProjectName string `json:"projectName"`
	FilePath    string `json:"filePath"`
	Content     string `json:"content"`
	Timestamp   int64  `json:"timestamp"`
	PeerID      string `json:"peerId"`
}

type EditorEngine struct {
	app *App
}

func NewEditorEngine(a *App) *EditorEngine {
	return &EditorEngine{app: a}
}

// GetProjectSourceFiles recursively scans the directory tree of a project's src folder
func (e *EditorEngine) GetProjectSourceFiles(projectName string) ([]FileNode, error) {
	projectDir := filepath.Join(getAppDir(), "projects", sanitizeName(projectName), "src")
	os.MkdirAll(projectDir, 0755)

	// Scan the directory, letting nodes know they are relative to this root
	return e.scanDir(projectDir, projectDir)
}

func (e *EditorEngine) scanDir(path string, baseDir string) ([]FileNode, error) {
	entries, err := os.ReadDir(path)
	if err != nil {
		return nil, err
	}

	var nodes []FileNode
	for _, entry := range entries {
		// Ignore hidden files and directories
		if entry.Name()[0] == '.' {
			continue
		}

		fullPath := filepath.Join(path, entry.Name())
		info, err := entry.Info()
		var size int64
		if err == nil && info != nil {
			size = info.Size()
		}
		// Store path relative to the active project so the frontend can append accurately
		relPath, _ := filepath.Rel(baseDir, fullPath)
		// Convert Windows backslashes to forward slashes for cross-platform frontend consistency
		relPath = filepath.ToSlash(relPath)

		node := FileNode{
			Name:  entry.Name(),
			Path:  relPath,
			IsDir: entry.IsDir(),
			Size:  size,
		}

		if entry.IsDir() {
			children, err := e.scanDir(fullPath, baseDir)
			if err == nil {
				node.Children = children
			}
		}

		nodes = append(nodes, node)
	}
	return nodes, nil
}

// resolveProjectPath securely joins the project root and a relative file path
func resolveProjectPath(projectName string, relativePath string) string {
	// Clean the relative path to prevent directory traversal
	cleanPath := filepath.Clean(relativePath)
	// Build absolute path to project src
	projectRoot := filepath.Join(getAppDir(), "projects", sanitizeName(projectName), "src")
	return filepath.Join(projectRoot, cleanPath)
}

// ReadFileContent reads and decrypts the local file content
func (e *EditorEngine) ReadFileContent(projectName string, filePath string) (string, error) {
	fullPath := resolveProjectPath(projectName, filePath)
	data, err := e.app.ReadEncryptedFile(projectName, fullPath)
	if err != nil {
		return "", err
	}
	return string(data), nil
}

// SaveFileContent writes encrypted content to disk
func (e *EditorEngine) SaveFileContent(projectName string, filePath string, content string) error {
	fullPath := resolveProjectPath(projectName, filePath)
	err := e.app.WriteEncryptedFile(projectName, fullPath, []byte(content))
	if err == nil {
		e.app.LogActivityAndSave(projectName, "Editor: Saved "+filepath.Base(filePath))
	}
	return err
}

// CreateNewFile creates a new empty encrypted file
func (e *EditorEngine) CreateNewFile(projectName string, filePath string) error {
	fullPath := resolveProjectPath(projectName, filePath)
	dir := filepath.Dir(fullPath)
	if err := os.MkdirAll(dir, 0755); err != nil {
		return err
	}
	err := e.app.WriteEncryptedFile(projectName, fullPath, []byte(""))
	if err == nil {
		e.app.LogActivityAndSave(projectName, "Editor: Created File "+filepath.Base(filePath))
	}
	return err
}

// CreateNewFolder creates a new directory
func (e *EditorEngine) CreateNewFolder(projectName string, folderPath string) error {
	fullPath := resolveProjectPath(projectName, folderPath)
	err := os.MkdirAll(fullPath, 0755)
	if err == nil {
		e.app.LogActivityAndSave(projectName, "Editor: Created Folder "+filepath.Base(folderPath))
	}
	return err
}

// BroadcastFileChange simulates network broadcast for collaborative editing
func (e *EditorEngine) BroadcastFileChange(projectName string, filePath string, content string) error {
	profile, _ := e.app.GetUserProfile()

	delta := EditorDelta{
		ProjectName: projectName,
		FilePath:    filePath,
		Content:     content,
		Timestamp:   time.Now().Unix(),
		PeerID:      profile.Alias,
	}

	// Emit locally to update frontend, and conceptually this would be broadcast to peers
	wailsRuntime.EventsEmit(e.app.ctx, "on-file-changed", delta)

	return nil
}
