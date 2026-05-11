package main

import (
	"context"
	"sync"
)

// UserProfile defines the user's identity
type UserProfile struct {
	FullName      string `json:"fullName"`
	DisplayName   string `json:"displayName"`
	Role          string `json:"role"`
	WorkspaceName string `json:"workspaceName"`
	Alias         string `json:"alias"`
	Password      string `json:"password"`
	Port          int    `json:"port"`
}

type AIConfig struct {
	ActiveProvider          string `json:"activeProvider"` // "ollama", "bitnet", "openrouter"
	OllamaURL               string `json:"ollamaUrl"`
	OllamaModel             string `json:"ollamaModel"`
	BitNetPath              string `json:"bitNetPath"`
	BitNetModel             string `json:"bitNetModel"`
	OpenRouterKey           string `json:"openRouterKey"`
	OpenRouterVerifierKey   string `json:"openRouterVerifierKey"`
	OpenRouterURL           string `json:"openRouterUrl"`
	OpenRouterModel         string `json:"openRouterModel"`         // Generator model
	OpenRouterVerifierModel string `json:"openRouterVerifierModel"` // Verifier/corrector model
	HuggingFaceToken        string `json:"huggingFaceToken"`
	HuggingFaceModel        string `json:"huggingFaceModel"`
	ContextLimit            int    `json:"contextLimit"`
	NetworkPort             int    `json:"networkPort"`
	AutoDiscovery           bool   `json:"autoDiscovery"`
	StoragePath             string `json:"storagePath"`
	AutoCleanup             bool   `json:"autoCleanup"`
	EncryptionKey           string `json:"encryptionKey"`
}

type AITaskRequest struct {
	Objective      string `json:"objective"`
	ExpectedFormat string `json:"expectedFormat"`
	RawData        string `json:"rawData"`
}

type DiscoveredNode struct {
	ID            string `json:"id"`
	DisplayName   string `json:"displayName"`
	Role          string `json:"role"`
	WorkspaceName string `json:"workspaceName"`
	IPAddress     string `json:"ipAddress"`
	Port          int    `json:"port"`
	LastSeen      int64  `json:"lastSeen"`
}

type FileNode struct {
	Name     string     `json:"name"`
	Path     string     `json:"path"`
	IsDir    bool       `json:"isDir"`
	Size     int64      `json:"size"`
	Children []FileNode `json:"children,omitempty"`
}

type ProjectTask struct {
	ID            string   `json:"id"`
	Title         string   `json:"title"`
	Description   string   `json:"description"`
	AssigneeID    string   `json:"assigneeId"`
	Status        string   `json:"status"` // "Pending", "In Progress", "Review", "Completed", "Done"
	RequiredFiles []string `json:"requiredFiles"`
}

type ActivityLog struct {
	Action    string `json:"action"`
	User      string `json:"user"`
	Timestamp int64  `json:"timestamp"`
}

type Project struct {
	Name        string        `json:"name"`
	Description string        `json:"description"`
	LeadID      string        `json:"leadId"`
	MemberIDs   []string      `json:"memberIds"`
	Tasks       []ProjectTask `json:"tasks"`
	Logs        []ActivityLog `json:"logs"`
	Progress    float64       `json:"progress"`   // 0.0 to 1.0
	LastSynced  string        `json:"lastSynced"` // e.g. "2 mins ago"
}

type RecentDocument struct {
	Name       string `json:"name"`
	Project    string `json:"project"`
	LastEdited string `json:"lastEdited"`
	Size       string `json:"size"`
}

type SystemUsage struct {
	CPU    float64 `json:"cpu"`
	RAM    float64 `json:"ram"`
	Mesh   float64 `json:"mesh"`
	UpTime string  `json:"uptime"`
}

type GlobalStats struct {
	TotalWorkspaces int              `json:"totalWorkspaces"`
	AssignedTasks   int              `json:"assignedTasks"`
	LocalPeers      int              `json:"localPeers"`
	RecentDocs      []RecentDocument `json:"recentDocs"`
	Usage           SystemUsage      `json:"usage"`
}

type App struct {
	ctx             context.Context
	discoveredNodes map[string]DiscoveredNode
	nodesMu         sync.RWMutex
	aiProvider      string
	aiApiKey        string
	localPort       int
	chatEngine      *ChatEngine
	taskEngine      *TaskEngine   // If needed
	editorEngine    *EditorEngine // If needed
	mlEngine        *MLEngine     // ML inference engine
}

type SyncPayload struct {
	Type      string      `json:"type"` // "chat", "file", "task", "notification", "editor"
	Sender    string      `json:"sender"`
	Project   string      `json:"project,omitempty"`
	Data      interface{} `json:"data"`
	Timestamp int64       `json:"timestamp"`
}

type TaskJSON struct {
	Tasks []ProjectTask `json:"tasks"`
}

type FileMeta struct {
	Name       string `json:"name"`
	Size       int64  `json:"size"`
	Path       string `json:"path"`
	LastEdited string `json:"lastEdited"`
	Type       string `json:"type"`
}

type FileSyncPayload struct {
	Name    string `json:"name"`
	Content []byte `json:"content"`
}

type ChatMessage struct {
	ID         string `json:"id"`
	SenderName string `json:"senderName"`
	Text       string `json:"text"`
	Timestamp  int64  `json:"timestamp"`
	IsAI       bool   `json:"isAI"`
	IsSystem   bool   `json:"isSystem"`
	Room       string `json:"room"` // empty for global, else projectName
}

type Article struct {
	ID        string `json:"id"`
	ProjectID string `json:"projectId"`
	Title     string `json:"title"`
	Content   string `json:"content"`
	Category  string `json:"category"`
	Author    string `json:"author"`
	CreatedAt int64  `json:"createdAt"`
	UpdatedAt int64  `json:"updatedAt"`
}
