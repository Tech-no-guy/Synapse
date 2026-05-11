package main

import (
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"sync"

	"github.com/google/uuid"
)

type Peer struct {
	ID   string `json:"id"`
	Name string `json:"name"`
	Role string `json:"role"`
}

type SubTask struct {
	Title       string `json:"title"`
	IsCompleted bool   `json:"isCompleted"`
}

type Task struct {
	ID            string    `json:"id"`
	Title         string    `json:"title"`
	Description   string    `json:"description"`
	Assignee      Peer      `json:"assignee"`
	Difficulty    string    `json:"difficulty"` // "Low", "Medium", "High"
	Status        string    `json:"status"`     // "Backlog", "InProgress", "Review", "Done"
	SubTasks      []SubTask `json:"subTasks"`
	RequiredFiles []string  `json:"requiredFiles"`
}

type TaskEngine struct {
	app    *App
	tasks  map[string]Task
	taskMu sync.RWMutex
}

func NewTaskEngine(a *App) *TaskEngine {
	return &TaskEngine{
		app:   a,
		tasks: make(map[string]Task),
	}
}

func (t *TaskEngine) GetLocalTeam() []Peer {
	nodes := t.app.GetAvailableNodes()
	local, _ := t.app.GetLocalNode()

	var team []Peer
	// Add self
	team = append(team, Peer{
		ID:   local.ID,
		Name: local.DisplayName,
		Role: local.Role,
	})

	// Add discovered peers
	for _, n := range nodes {
		team = append(team, Peer{
			ID:   n.ID,
			Name: n.DisplayName,
			Role: n.Role,
		})
	}

	return team
}

func (t *TaskEngine) DeconstructProject(prompt string, team []Peer) ([]Task, error) {
	teamJSON, _ := json.Marshal(team)

	generationPrompt := fmt.Sprintf(`You are a senior project architect. Your ONLY job is to output a JSON array.

TEAM MEMBERS (assign tasks ONLY to these people by name):
%s

PROJECT PROMPT:
%s

OUTPUT RULES - STRICTLY FOLLOW ALL OF THESE:
1. Output ONLY a raw JSON array. No markdown. No explanations. No intro text.
2. Start your response with [ and end with ]
3. Each object in the array must have EXACTLY these keys:
   - "title": short task name (string)
   - "description": what to do (string)
   - "assignee_name": must EXACTLY match one of the names in TEAM MEMBERS above
   - "difficulty": must be exactly "Low", "Medium", or "High"
   - "subtasks": array of strings (step-by-step breakdown)
   - "required_files": array of file paths like ["src/main.go", "frontend/App.tsx"]

EXAMPLE OUTPUT FORMAT:
[
  {
    "title": "Setup Authentication",
    "description": "Implement JWT-based login and registration",
    "assignee_name": "Alice",
    "difficulty": "Medium",
    "subtasks": ["Create login endpoint", "Add JWT middleware", "Build registration form"],
    "required_files": ["backend/auth.go", "frontend/Login.tsx"]
  }
]`, string(teamJSON), prompt)

	fmt.Printf("TaskEngine: Calling OpenRouter with rotation for task generation...\n")

	gateway := &AIGateway{app: t.app}
	aiResponse, err := gateway.CallOpenRouterWithRotation(generationPrompt)
	if err != nil {
		fmt.Printf("AI Gateway Error (falling back to predefined templates): %v\n", err)
		aiResponse = GetFallbackTasksJSON(team)
	} else {
		fmt.Printf("TaskEngine: Raw AI response length: %d chars\n", len(aiResponse))
	}

	cleanJSON := extractJSON(aiResponse)
	if cleanJSON == "" || cleanJSON == "[]" {
		fmt.Printf("TaskEngine: AI returned invalid JSON. Using fallback.\n")
		cleanJSON = GetFallbackTasksJSON(team)
	}
	fmt.Printf("TaskEngine: Extracted JSON: %.500s\n", cleanJSON)

	type AIDeconstructedTask struct {
		Title         string   `json:"title"`
		Description   string   `json:"description"`
		AssigneeName  string   `json:"assignee_name"`
		Difficulty    string   `json:"difficulty"`
		Subtasks      []string `json:"subtasks"`
		RequiredFiles []string `json:"required_files"`
	}

	var aiTasks []AIDeconstructedTask
	if err := json.Unmarshal([]byte(cleanJSON), &aiTasks); err != nil {
		return nil, fmt.Errorf("JSON parse failed: %v\nRaw response: %.500s", err, aiResponse)
	}

	var finalTasks []Task
	t.taskMu.Lock()
	defer t.taskMu.Unlock()

	for _, aiTask := range aiTasks {
		var assignee Peer
		for _, member := range team {
			if strings.EqualFold(member.Name, aiTask.AssigneeName) {
				assignee = member
				break
			}
		}
		if assignee.ID == "" && len(team) > 0 {
			assignee = team[0]
		}

		var subtasks []SubTask
		for _, st := range aiTask.Subtasks {
			subtasks = append(subtasks, SubTask{Title: st, IsCompleted: false})
		}

		difficulty := aiTask.Difficulty
		if difficulty != "Low" && difficulty != "Medium" && difficulty != "High" {
			difficulty = "Medium"
		}

		task := Task{
			ID:            uuid.New().String(),
			Title:         aiTask.Title,
			Description:   aiTask.Description,
			Assignee:      assignee,
			Difficulty:    difficulty,
			Status:        "Backlog",
			SubTasks:      subtasks,
			RequiredFiles: aiTask.RequiredFiles,
		}

		t.tasks[task.ID] = task
		finalTasks = append(finalTasks, task)
	}

	return finalTasks, nil
}

// extractJSON pulls the first valid JSON array out of a raw AI response string.
func extractJSON(raw string) string {
	// Strip <think> tags (DeepSeek quirk)
	if i := strings.Index(raw, "</think>"); i != -1 {
		raw = raw[i+len("</think>"):]
	}

	// Strip markdown code fences
	if i := strings.Index(raw, "```json"); i != -1 {
		raw = raw[i+7:]
		if j := strings.Index(raw, "```"); j != -1 {
			raw = raw[:j]
		}
	} else if i := strings.Index(raw, "```"); i != -1 {
		raw = raw[i+3:]
		if j := strings.Index(raw, "```"); j != -1 {
			raw = raw[:j]
		}
	}

	// Anchor to first [ and last ]
	if i := strings.Index(raw, "["); i != -1 {
		raw = raw[i:]
	}
	if i := strings.LastIndex(raw, "]"); i != -1 {
		raw = raw[:i+1]
	}

	return strings.TrimSpace(raw)
}




// ScaffoldProjectTasks finalizes tasks to the project and pushes AES-GCM scaffolding directories natively.
func (t *TaskEngine) ScaffoldProjectTasks(projectName string, tasks []Task) error {
	var projectTasks []ProjectTask
	for _, task := range tasks {
		// Ensure stable UUIDs
		if task.ID == "" {
			task.ID = uuid.New().String()
		}
		
		projectTasks = append(projectTasks, ProjectTask{
			ID:            task.ID,
			Title:         task.Title,
			Description:   task.Description,
			AssigneeID:    task.Assignee.ID,
			Status:        "Pending",
			RequiredFiles: task.RequiredFiles,
		})
	}

	if projectName != "" {
		if err := t.app.SaveProjectTasks(projectName, projectTasks); err != nil {
			return fmt.Errorf("could not save project tasks: %v", err)
		}
		
		// Map out structural scaffolding on physical disk
		projectsDir := filepath.Join(getAppDir(), "projects")
		srcDir := filepath.Join(projectsDir, sanitizeName(projectName), "src")
		
		for _, task := range tasks {
			for _, reqFile := range task.RequiredFiles {
				cleanPath := filepath.Clean(reqFile)
				fullPath := filepath.Join(srcDir, cleanPath)
				dir := filepath.Dir(fullPath)
				
				if err := os.MkdirAll(dir, 0755); err == nil {
					t.app.WriteEncryptedFile(projectName, fullPath, []byte(""))
				}
			}
		}
	}
	return nil
}

func (t *TaskEngine) UpdateTaskStatus(projectName string, taskID string, newStatus string) error {
	t.taskMu.Lock()
	defer t.taskMu.Unlock()

	task, ok := t.tasks[taskID]
	if ok {
		task.Status = newStatus
		t.tasks[taskID] = task
	}

	// Update natively
	if projectName != "" {
		return t.app.UpdateTaskStatus(projectName, taskID, newStatus)
	}

	return nil
}

func (t *TaskEngine) UpdateTaskAssignee(projectName string, taskID string, peerID string) error {
	t.taskMu.Lock()
	defer t.taskMu.Unlock()

	task, ok := t.tasks[taskID]
	if !ok {
		return fmt.Errorf("task not found: %s", taskID)
	}

	// Find the peer in the real team
	team := t.GetLocalTeam()
	var newAssignee Peer
	for _, p := range team {
		if p.ID == peerID {
			newAssignee = p
			break
		}
	}

	if newAssignee.ID == "" {
		return fmt.Errorf("peer not found: %s", peerID)
	}

	task.Assignee = newAssignee
	t.tasks[taskID] = task

	// Update natively
	if projectName != "" {
		project, err := t.app.GetProject(projectName)
		if err == nil {
			for i, pt := range project.Tasks {
				if pt.ID == taskID {
					project.Tasks[i].AssigneeID = newAssignee.ID
					break
				}
			}
			t.app.SaveProjectTasks(projectName, project.Tasks)
		}
	}

	return nil
}

// SubmitTask saves the user's mapped file work and updates the task status to Review
func (t *TaskEngine) SubmitTask(projectName string, taskID string, filesData map[string]string) error {
	project, err := t.app.GetProject(projectName)
	if err != nil {
		return err
	}

	var targetTask *ProjectTask
	for i, task := range project.Tasks {
		if task.ID == taskID {
			targetTask = &project.Tasks[i]
			break
		}
	}

	if targetTask == nil {
		return fmt.Errorf("task %s not found in project %s", taskID, projectName)
	}

	// Save to project src folder
	projectsDir := filepath.Join(getAppDir(), "projects")
	srcDir := filepath.Join(projectsDir, sanitizeName(projectName), "src")
	os.MkdirAll(srcDir, 0755)

	for filePath, content := range filesData {
		clean := filepath.Clean(filePath)
		fullPath := filepath.Join(srcDir, clean)
		os.MkdirAll(filepath.Dir(fullPath), 0755)
		if err := t.app.WriteEncryptedFile(projectName, fullPath, []byte(content)); err != nil {
			fmt.Printf("SubmitTask Warning: failed to save %s: %v\n", filePath, err)
		} else {
			// Broadcast the file creation via Sync
			t.app.BroadcastSync(SyncPayload{
				Type:    "file",
				Project: projectName,
				Data: FileSyncPayload{
					Name:    filepath.Join("src", clean),
					Content: []byte(content),
				},
			})
		}
	}

	// Update task status to Review per Lead review mechanics
	targetTask.Status = "Review"

	// Save project state
	err = t.app.SaveProjectTasks(projectName, project.Tasks)
	if err != nil {
		return err
	}
	t.app.LogActivityAndSave(projectName, "Task Submitted for Review: "+targetTask.Title)

	return nil
}
