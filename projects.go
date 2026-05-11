package main

import (
	"encoding/json"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"runtime"
	"strings"
	"time"

	wailsRuntime "github.com/wailsapp/wails/v2/pkg/runtime"
)

// CreateProject saves a new project configuration
func (a *App) CreateProject(name, description string, memberIDs []string) error {
	// Generate encryption key
	key, err := GenerateRandomKey()
	if err != nil {
		return fmt.Errorf("failed to generate encryption key: %v", err)
	}

	// Save key locally
	if err := a.saveProjectKey(name, key); err != nil {
		return fmt.Errorf("failed to save encryption key: %v", err)
	}

	profile, errProfile := a.GetUserProfile()
	leadID := profile.Alias
	if errProfile != nil || leadID == "" {
		leadID = "System Node"
	}

	project := Project{
		Name:        name,
		Description: description,
		LeadID:      leadID,
		MemberIDs:   memberIDs,
	}
	a.appendLog(&project, "Project Initialized")

	projectsDir := filepath.Join(getAppDir(), "projects")
	projectPath := filepath.Join(projectsDir, sanitizeName(name))
	os.MkdirAll(projectPath, 0755)
	os.MkdirAll(filepath.Join(projectPath, "src"), 0755)
	os.MkdirAll(filepath.Join(projectPath, "assets"), 0755)

	data, err := json.MarshalIndent(project, "", "  ")
	if err != nil {
		return err
	}

	// Encrypt the project data
	encryptedData, err := EncryptData(data, key)
	if err != nil {
		return fmt.Errorf("failed to encrypt project data: %v", err)
	}

	filename := fmt.Sprintf("%s.json", sanitizeName(name))
	err = os.WriteFile(filepath.Join(projectsDir, filename), []byte(encryptedData), 0644)
	if err == nil {
		a.BroadcastToRemotePeers(SyncPayload{
			Type:    "project_key",
			Project: name,
			Data:    key,
		})

		a.BroadcastSync(SyncPayload{
			Type:    "project",
			Project: name,
			Data:    project,
		})
		a.BroadcastNotification("New Project", fmt.Sprintf("Project '%s' created (Encrypted)", name))
		a.emitLog(fmt.Sprintf("Project '%s' created with new encryption key.", name))
	}
	return err
}

// ListProjects returns a list of all project names
func (a *App) ListProjects() ([]string, error) {
	projectsDir := filepath.Join(getAppDir(), "projects")
	if _, err := os.Stat(projectsDir); os.IsNotExist(err) {
		return []string{}, nil
	}

	files, err := os.ReadDir(projectsDir)
	if err != nil {
		return nil, err
	}

	var projects []string
	for _, file := range files {
		if !file.IsDir() && filepath.Ext(file.Name()) == ".json" {
			projects = append(projects, file.Name()[:len(file.Name())-5])
		}
	}
	return projects, nil
}

// GetProject returns the details of a specific project
func (a *App) GetProject(name string) (Project, error) {
	configPath := filepath.Join(getAppDir(), "projects", fmt.Sprintf("%s.json", sanitizeName(name)))
	var project Project

	data, err := os.ReadFile(configPath)
	if err != nil {
		return project, fmt.Errorf("could not read project config: %v", err)
	}

	// Check if the data is encrypted
	if strings.HasPrefix(string(data), "AESGCM:") {
		key, err := a.getProjectKey(name)
		if err != nil {
			return project, fmt.Errorf("failed to retrieve decryption key: %v", err)
		}

		decryptedData, err := DecryptData(string(data), key)
		if err != nil {
			return project, fmt.Errorf("failed to decrypt project data: %v", err)
		}
		data = decryptedData
	}

	err = json.Unmarshal(data, &project)
	if err != nil {
		return project, fmt.Errorf("could not parse project config: %v", err)
	}

	return project, nil
}

// saveProjectSecure wraps the logic to serialize a project, encrypt it using its dedicated AES key, and store it natively minimizing plaintext leakage.
func (a *App) saveProjectSecure(project Project) error {
	projectsDir := filepath.Join(getAppDir(), "projects")
	data, err := json.MarshalIndent(project, "", "  ")
	if err != nil {
		return err
	}

	key, err := a.getProjectKey(project.Name)
	if err == nil {
		encryptedData, err := EncryptData(data, key)
		if err == nil {
			data = []byte(encryptedData)
		}
	} else {
		fmt.Printf("Warning: saving project '%s' WITHOUT encryption: %v\n", project.Name, err)
	}

	filename := fmt.Sprintf("%s.json", sanitizeName(project.Name))
	return os.WriteFile(filepath.Join(projectsDir, filename), data, 0644)
}

// SaveProjectTasks updates the tasks for a specific project
func (a *App) SaveProjectTasks(name string, tasks []ProjectTask) error {
	project, err := a.GetProject(name)
	if err != nil {
		return err
	}

	project.Tasks = tasks
	a.appendLog(&project, "Project Tasks Updated")

	err = a.saveProjectSecure(project)
	if err == nil {
		a.BroadcastSync(SyncPayload{
			Type:    "task",
			Project: name,
			Data:    tasks,
		})
		a.BroadcastNotification("Tasks Updated", fmt.Sprintf("Tasks for project '%s' updated", name))
	}
	return err
}

// UpdateTaskStatus changes the status of a specific task in a project
func (a *App) UpdateTaskStatus(projectName, taskID, status string) error {
	project, err := a.GetProject(projectName)
	if err != nil {
		return err
	}

	for i, t := range project.Tasks {
		if t.ID == taskID {
			project.Tasks[i].Status = status
			a.appendLog(&project, fmt.Sprintf("Task '%s' marked as %s", t.Title, status))
			break
		}
	}

	// We can't just call SaveProjectTasks because it will append "Project Tasks Updated",
	// so we will manually save it here.

	err = a.saveProjectSecure(project)
	if err == nil {
		a.BroadcastSync(SyncPayload{
			Type:    "task",
			Project: projectName,
			Data:    project.Tasks,
		})
	}
	return err
}

// UploadProjectFile opens a file dialog and copies the file to the project assets
func (a *App) UploadProjectFile(projectName string) (string, error) {
	selection, err := wailsRuntime.OpenFileDialog(a.ctx, wailsRuntime.OpenDialogOptions{
		Title: "Select File to Upload to Project",
	})
	if err != nil || selection == "" {
		return "", err
	}

	projectsDir := filepath.Join(getAppDir(), "projects", sanitizeName(projectName), "assets")
	os.MkdirAll(projectsDir, 0755)

	destPath := filepath.Join(projectsDir, filepath.Base(selection))

	// Copy and Encrypt File
	src, err := os.Open(selection)
	if err != nil {
		return "", err
	}
	defer src.Close()

	data, err := io.ReadAll(src)
	if err != nil {
		return "", err
	}

	if err := a.WriteEncryptedFile(projectName, destPath, data); err != nil {
		return "", err
	}

	a.LogActivityAndSave(projectName, fmt.Sprintf("File Uploaded: %s", filepath.Base(selection)))

	a.BroadcastNotification("File Uploaded", fmt.Sprintf("New file '%s' added to project '%s'", filepath.Base(selection), projectName))

	encryptedContent, _ := os.ReadFile(destPath)
	a.BroadcastSync(SyncPayload{
		Type:    "file",
		Project: projectName,
		Data: FileSyncPayload{
			Name:    filepath.Base(selection),
			Content: encryptedContent,
		},
	})

	return filepath.Base(selection), nil
}

// ListProjectFiles returns a tree structure of project assets
func (a *App) ListProjectFiles(projectName string) ([]FileNode, error) {
	assetsDir := filepath.Join(getAppDir(), "projects", sanitizeName(projectName), "assets")
	if _, err := os.Stat(assetsDir); os.IsNotExist(err) {
		return []FileNode{}, nil
	}

	return a.walkDir(assetsDir)
}

func (a *App) walkDir(path string) ([]FileNode, error) {
	files, err := os.ReadDir(path)
	if err != nil {
		return nil, err
	}

	var nodes []FileNode
	for _, f := range files {
		fullPath := filepath.Join(path, f.Name())
		info, err := f.Info()
		var size int64
		if err == nil {
			size = info.Size()
		}

		node := FileNode{
			Name:  f.Name(),
			Path:  fullPath,
			IsDir: f.IsDir(),
			Size:  size,
		}

		if f.IsDir() {
			children, _ := a.walkDir(fullPath)
			node.Children = children
		}
		nodes = append(nodes, node)
	}

	return nodes, nil
}

// GetGlobalStats calculates high-level metrics for the dashboard
func (a *App) GetGlobalStats() (GlobalStats, error) {
	stats := GlobalStats{}

	// Count projects
	projects, _ := a.ListProjects()
	stats.TotalWorkspaces = len(projects)

	// Count assigned tasks
	totalPending := 0
	var recentDocs []RecentDocument

	for _, pName := range projects {
		p, err := a.GetProject(pName)
		if err == nil {
			for _, t := range p.Tasks {
				if t.Status == "Pending" || t.Status == "In Progress" {
					totalPending++
				}
			}

			// Find recent files in this project
			assetsDir := filepath.Join(getAppDir(), "projects", sanitizeName(pName), "assets")
			files, _ := os.ReadDir(assetsDir)
			for _, f := range files {
				if !f.IsDir() {
					info, _ := f.Info()
					recentDocs = append(recentDocs, RecentDocument{
						Name:       f.Name(),
						Project:    pName,
						LastEdited: info.ModTime().Format("02 Jan 15:04"),
						Size:       fmt.Sprintf("%.1f KB", float64(info.Size())/1024),
					})
				}
			}
		}
	}
	stats.AssignedTasks = totalPending

	// Sort and limit recent docs
	// (Simpler: just take the last 5 for now)
	if len(recentDocs) > 5 {
		stats.RecentDocs = recentDocs[len(recentDocs)-5:]
	} else {
		stats.RecentDocs = recentDocs
	}

	// Count peers
	a.nodesMu.RLock()
	stats.LocalPeers = len(a.discoveredNodes)
	a.nodesMu.RUnlock()

	// Hardware Stats
	var m runtime.MemStats
	runtime.ReadMemStats(&m)
	stats.Usage = SystemUsage{
		CPU:  15.0, // Mock
		RAM:  float64(m.Alloc) / 1024 / 1024,
		Mesh: 0.8, // Mock latency/health
	}

	return stats, nil
}

// GetActiveProjects returns all projects with calculated progress
func (a *App) GetActiveProjects() ([]Project, error) {
	projectNames, err := a.ListProjects()
	if err != nil {
		return nil, err
	}

	var activeProjects []Project
	for _, name := range projectNames {
		p, err := a.GetProject(name)
		if err == nil {
			// Calculate progress
			if len(p.Tasks) > 0 {
				completed := 0
				for _, t := range p.Tasks {
					if t.Status == "Completed" {
						completed++
					}
				}
				p.Progress = float64(completed) / float64(len(p.Tasks))
			} else {
				p.Progress = 0
			}
			p.LastSynced = "Just now" // Mock for now
			activeProjects = append(activeProjects, p)
		}
	}

	return activeProjects, nil
}

// ClearAllProjects deletes the projects directory.
// Used when creating a new identity and choosing not to keep old projects.
// ClearAllProjects deletes the projects directory.
// Used when creating a new identity and choosing not to keep old projects.
func (a *App) ClearAllProjects() error {
	projectsDir := filepath.Join(getAppDir(), "projects")
	err := os.RemoveAll(projectsDir)
	if err != nil {
		return fmt.Errorf("failed to clear projects directory: %v", err)
	}

	// Recreate the empty projects directory
	err = os.MkdirAll(projectsDir, 0755)
	if err != nil {
		return fmt.Errorf("failed to recreate projects directory: %v", err)
	}

	a.BroadcastNotification("System Reset", "All local projects have been cleared for new identity.")
	return nil
}

// DeleteProject permanently removes a single project and its associated data
func (a *App) DeleteProject(name string) error {
	projectsDir := filepath.Join(getAppDir(), "projects")
	safeName := sanitizeName(name)

	// 1. Delete encrypted metadata JSON
	jsonPath := filepath.Join(projectsDir, safeName+".json")
	os.Remove(jsonPath)

	// 2. Delete asset/source folders
	projectPath := filepath.Join(projectsDir, safeName)
	os.RemoveAll(projectPath)

	// 3. Delete RAG chunks
	ragPath := filepath.Join(getAppDir(), fmt.Sprintf("rag_%s.json", safeName))
	os.Remove(ragPath)

	// 4. Clean up key in keys.json
	keysPath := filepath.Join(getAppDir(), "keys.json")
	if data, err := os.ReadFile(keysPath); err == nil {
		var keys map[string]string
		if err := json.Unmarshal(data, &keys); err == nil {
			delete(keys, name)
			if updated, err := json.MarshalIndent(keys, "", "  "); err == nil {
				os.WriteFile(keysPath, updated, 0644)
			}
		}
	}

	a.emitLog(fmt.Sprintf("Project '%s' permanently deleted from local node.", name))
	return nil
}

func (a *App) appendLog(p *Project, action string) {
	profile, _ := a.GetUserProfile()
	userName := "System Node"
	if profile.DisplayName != "" {
		userName = profile.DisplayName
	}
	logEntry := ActivityLog{
		Action:    action,
		User:      userName,
		Timestamp: time.Now().Unix(),
	}
	p.Logs = append([]ActivityLog{logEntry}, p.Logs...)
	if len(p.Logs) > 50 {
		p.Logs = p.Logs[:50]
	}
}

// LogActivityAndSave is an exported helper to allow various sub-engines (Editor, Task, etc) 
// to automatically capture actions within a project repository and encrypt them.
func (a *App) LogActivityAndSave(projectName string, action string) error {
	project, err := a.GetProject(projectName)
	if err != nil {
		return err
	}
	a.appendLog(&project, action)
	projectsDir := filepath.Join(getAppDir(), "projects")
	data, err := json.MarshalIndent(project, "", "  ")
	if err != nil {
		return err
	}
	key, err := a.getProjectKey(projectName)
	if err == nil {
		encryptedData, err := EncryptData(data, key)
		if err == nil {
			data = []byte(encryptedData)
		}
	}
	filename := fmt.Sprintf("%s.json", sanitizeName(projectName))
	err = os.WriteFile(filepath.Join(projectsDir, filename), data, 0644)
	if err == nil && len(project.Logs) > 0 {
		a.BroadcastSync(SyncPayload{
			Type:    "log",
			Project: projectName,
			Data:    project.Logs[0],
		})
	}
	return err
}

// ReadEncryptedFile reads an AES-GCM encrypted file off the disk layer
func (a *App) ReadEncryptedFile(projectName string, filePath string) ([]byte, error) {
	key, err := a.getProjectKey(projectName)
	if err != nil {
		return nil, err
	}

	data, err := os.ReadFile(filePath)
	if err != nil {
		return nil, err
	}

	decrypted, err := DecryptData(string(data), key)
	if err != nil {
		return nil, fmt.Errorf("failed to decrypt %s: %v", filepath.Base(filePath), err)
	}
	return decrypted, nil
}

// WriteEncryptedFile scrambles data into an AES-GCM string representation before physically saving
func (a *App) WriteEncryptedFile(projectName string, filePath string, data []byte) error {
	key, err := a.getProjectKey(projectName)
	if err != nil {
		return err
	}

	encrypted, err := EncryptData(data, key)
	if err != nil {
		return fmt.Errorf("failed to encrypt %s: %v", filepath.Base(filePath), err)
	}

	return os.WriteFile(filePath, []byte(encrypted), 0644)
}


