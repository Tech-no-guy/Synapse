package main

import (
	"context"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"time"

	wailsRuntime "github.com/wailsapp/wails/v2/pkg/runtime"
)

// NewApp creates a new App application struct
func NewApp() *App {
	return &App{
		discoveredNodes: make(map[string]DiscoveredNode),
	}
}

// startup is called when the app starts. The context is saved
// so we can call the runtime methods
func (a *App) startup(ctx context.Context) {
	a.ctx = ctx
	loadEnv()

	// Ensure core data pipelines exist locally natively
	appDir := getAppDir()
	os.MkdirAll(filepath.Join(appDir, "projects"), 0755)
	
	configPath := filepath.Join(appDir, "config.json")
	if stat, err := os.Stat(configPath); os.IsNotExist(err) || stat.Size() == 0 {
	    os.WriteFile(configPath, []byte("{}"), 0644)
	}

	// Start P2P systems in background
	go a.startUDPDiscovery()
	go a.startBroadcasting()
	go a.startLocalNetworkServer()

	// Start Vitals Heartbeat
	go a.startHeartbeat()

	a.emitLog("Synapse Node Initialized. Local Mesh Active.")
}

// GetUserProfile reads the local config file
func (a *App) GetUserProfile() (UserProfile, error) {
	configPath := filepath.Join(getAppDir(), "config.json")
	var profile UserProfile

	data, err := os.ReadFile(configPath)
	if err != nil {
		return profile, fmt.Errorf("could not read config: %v", err)
	}

	err = json.Unmarshal(data, &profile)
	if err != nil {
		return profile, fmt.Errorf("could not parse config: %v", err)
	}

	return profile, nil
}

// SaveUserProfile saves the user details to the config file
func (a *App) SaveUserProfile(fullName, displayName, role, workspaceName, alias, password string) error {
	profile := UserProfile{
		FullName:      fullName,
		DisplayName:   displayName,
		Role:          role,
		WorkspaceName: workspaceName,
		Alias:         alias,
		Password:      password,
	}

	configPath := filepath.Join(getAppDir(), "config.json")
	
	// Open and carefully merge so we do NOT destruct the 'ai' config key!
	data, err := os.ReadFile(configPath)
	var fullConfig map[string]interface{}
	if err == nil {
		json.Unmarshal(data, &fullConfig)
	} else {
		fullConfig = make(map[string]interface{})
	}

	profData, _ := json.Marshal(profile)
	var profMap map[string]interface{}
	json.Unmarshal(profData, &profMap)

	for k, v := range profMap {
		fullConfig[k] = v
	}

	mergedData, err := json.MarshalIndent(fullConfig, "", "  ")
	if err != nil {
		return err
	}

	return os.WriteFile(configPath, mergedData, 0644)
}

// OpenConfigDir opens the local directory in the system file explorer
func (a *App) OpenConfigDir() error {
	path, err := filepath.Abs(getAppDir())
	if err != nil {
		return err
	}

	var cmd *exec.Cmd
	switch runtime.GOOS {
	case "windows":
		cmd = exec.Command("explorer", path)
	case "darwin":
		cmd = exec.Command("open", path)
	default: // linux
		cmd = exec.Command("xdg-open", path)
	}

	return cmd.Run()
}

// OpenFile opens a file using the system's default application
func (a *App) OpenFile(path string) error {
	var cmd *exec.Cmd
	switch runtime.GOOS {
	case "windows":
		cmd = exec.Command("rundll32", "url.dll,FileProtocolHandler", path)
	case "darwin":
		cmd = exec.Command("open", path)
	default: // linux
		cmd = exec.Command("xdg-open", path)
	}
	return cmd.Run()
}

// DownloadFile decrypts a project file and saves the plaintext to a user-chosen location.
// This is the only sanctioned way to export readable content from the encrypted store.
func (a *App) DownloadFile(projectName string, relativePath string) error {
	// Resolve the full encrypted path
	fullPath := resolveProjectPath(projectName, relativePath)

	// Decrypt the file content
	plaintext, err := a.ReadEncryptedFile(projectName, fullPath)
	if err != nil {
		// If it's an asset file, try the assets path instead
		assetsPath := filepath.Join(getAppDir(), "projects", sanitizeName(projectName), "assets", filepath.Base(relativePath))
		plaintext, err = a.ReadEncryptedFile(projectName, assetsPath)
		if err != nil {
			return fmt.Errorf("could not decrypt file '%s': %v", filepath.Base(relativePath), err)
		}
	}

	// Open a save dialog so the user picks where to export
	destPath, err := wailsRuntime.SaveFileDialog(a.ctx, wailsRuntime.SaveDialogOptions{
		Title:           "Export Decrypted File",
		DefaultFilename: filepath.Base(relativePath),
	})
	if err != nil || destPath == "" {
		return nil // user cancelled
	}

	if err := os.WriteFile(destPath, plaintext, 0644); err != nil {
		return fmt.Errorf("failed to write export file: %v", err)
	}

	a.emitLog(fmt.Sprintf("Exported '%s' to %s", filepath.Base(relativePath), destPath))
	return nil
}

// emitLog broadcasts a system log message to the frontend
func (a *App) emitLog(message string) {
	if a.ctx == nil {
		return
	}
	timestamp := time.Now().Format("03:04 PM")
	wailsRuntime.EventsEmit(a.ctx, "system-log", fmt.Sprintf("%s - %s", timestamp, message))
}

// startHeartbeat monitors Ollama and Network status
func (a *App) startHeartbeat() {
	ticker := time.NewTicker(3 * time.Second)
	startTime := time.Now()

	for range ticker.C {
		if a.ctx == nil {
			continue
		}

		// Check Ollama
		aiStatus := "Offline"
		resp, err := http.Get("http://localhost:11434")
		if err == nil {
			aiStatus = "Llama ... (Local)"
			resp.Body.Close()
		}

		// Resource Monitoring
		var m runtime.MemStats
		runtime.ReadMemStats(&m)
		ramUsed := float64(m.Alloc) / 1024 / 1024 // MB

		uptimeSeconds := int(time.Since(startTime).Seconds())
		uptimeStr := fmt.Sprintf("%dh %dm %ds", uptimeSeconds/3600, (uptimeSeconds%3600)/60, uptimeSeconds%60)

		// Broadcast vitals
		wailsRuntime.EventsEmit(a.ctx, "system-vitals", map[string]interface{}{
			"aiStatus":  aiStatus,
			"netStatus": "UDP Port 8080",
			"cpu":       fmt.Sprintf("%d%%", 15), // Mock CPU
			"ram":       fmt.Sprintf("%.1f MB", ramUsed),
			"uptime":    uptimeStr,
		})
	}
}

// CreateNewFile wraps EditorEngine to expose it to frontend
func (a *App) CreateNewFile(projectName string, filePath string) error {
	engine := NewEditorEngine(a)
	return engine.CreateNewFile(projectName, filePath)
}

// CreateNewFolder wraps EditorEngine to expose it to frontend
func (a *App) CreateNewFolder(projectName string, folderPath string) error {
	engine := NewEditorEngine(a)
	return engine.CreateNewFolder(projectName, folderPath)
}

// getProjectKey retrieves a key from keys.json
func (a *App) getProjectKey(projectName string) ([]byte, error) {
	keysPath := filepath.Join(getAppDir(), "keys.json")
	data, err := os.ReadFile(keysPath)
	if err != nil {
		return nil, err
	}

	var keys map[string]string
	if err := json.Unmarshal(data, &keys); err != nil {
		return nil, err
	}

	keyB64, ok := keys[sanitizeName(projectName)]
	if !ok {
		return nil, fmt.Errorf("no key found for project: %s", projectName)
	}

	return base64.StdEncoding.DecodeString(keyB64)
}

// saveProjectKey stores a key in keys.json
func (a *App) saveProjectKey(projectName string, key []byte) error {
	keysPath := filepath.Join(getAppDir(), "keys.json")
	
	var keys map[string]string
	data, err := os.ReadFile(keysPath)
	if err == nil {
		json.Unmarshal(data, &keys)
	}
	
	if keys == nil {
		keys = make(map[string]string)
	}

	keys[sanitizeName(projectName)] = base64.StdEncoding.EncodeToString(key)
	
	newData, err := json.MarshalIndent(keys, "", "  ")
	if err != nil {
		return err
	}

	return os.WriteFile(keysPath, newData, 0644)
}

// ImportProjectKey allows a user to manually add a key shared by a teammate
func (a *App) ImportProjectKey(projectName, keyBase64 string) error {
	key, err := base64.StdEncoding.DecodeString(keyBase64)
	if err != nil {
		return fmt.Errorf("invalid base64 key: %v", err)
	}

	if len(key) != 32 {
		return fmt.Errorf("invalid key length: expected 32 bytes, got %d", len(key))
	}

	err = a.saveProjectKey(projectName, key)
	if err == nil {
		a.emitLog(fmt.Sprintf("Imported encryption key for project: %s", projectName))
	}
	return err
}
