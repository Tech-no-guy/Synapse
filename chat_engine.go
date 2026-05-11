package main

import (
	"fmt"
	"strings"
	"sync"
	"time"

	wailsRuntime "github.com/wailsapp/wails/v2/pkg/runtime"
)

// ChatEngine handles local history and AI responses for specific rooms/projects
type ChatEngine struct {
	app         *App
	chatHistory []ChatMessage
	chatMu      sync.RWMutex
}

func NewChatEngine(a *App) *ChatEngine {
	return &ChatEngine{
		app:         a,
		chatHistory: []ChatMessage{},
	}
}

// GetChatHistory returns messages for a specific room (project)
func (c *ChatEngine) GetChatHistory(room string) []ChatMessage {
	c.chatMu.RLock()
	defer c.chatMu.RUnlock()
	
	var history []ChatMessage
	for _, msg := range c.chatHistory {
		if msg.Room == room {
			history = append(history, msg)
		}
	}
	return history
}

func (c *ChatEngine) SendChatMessage(sender string, text string, room string) error {
	humanMsg := ChatMessage{
		ID:         fmt.Sprintf("msg_%d", time.Now().UnixNano()),
		SenderName: sender,
		Text:       text,
		Timestamp:  time.Now().Unix(),
		IsAI:       false,
		IsSystem:   false,
		Room:       room,
	}

	c.chatMu.Lock()
	c.chatHistory = append(c.chatHistory, humanMsg)
	c.chatMu.Unlock()

	// Emit to local frontend (only once — BroadcastSync sends to peers only)
	wailsRuntime.EventsEmit(c.app.ctx, "on-new-message", humanMsg)

	// Broadcast to remote peers only (not locally)
	c.app.BroadcastToRemotePeers(SyncPayload{
		Type: "chat",
		Data: humanMsg,
	})

	// Check for @ai trigger
	if strings.Contains(strings.ToLower(text), "@ai") {
		go c.handleAIResponse(text, room)
	}

	return nil
}

// ReceiveChatMessage adds a message from a peer to local history
func (c *ChatEngine) ReceiveChatMessage(msg ChatMessage) {
	c.chatMu.Lock()
	c.chatHistory = append(c.chatHistory, msg)
	if len(c.chatHistory) > 500 {
		c.chatHistory = c.chatHistory[len(c.chatHistory)-500:]
	}
	c.chatMu.Unlock()

	// Emit to local frontend
	wailsRuntime.EventsEmit(c.app.ctx, "on-new-message", msg)
}

func (c *ChatEngine) handleAIResponse(userText string, room string) {
	// Artificial delay to make it feel natural
	time.Sleep(500 * time.Millisecond)

	c.chatMu.RLock()
	// Get context for this room (last 10 messages)
	var roomHistory []ChatMessage
	for i := len(c.chatHistory) - 1; i >= 0 && len(roomHistory) < 10; i-- {
		if c.chatHistory[i].Room == room {
			roomHistory = append([]ChatMessage{c.chatHistory[i]}, roomHistory...)
		}
	}
	c.chatMu.RUnlock()

	var contextBuilder strings.Builder
	for _, msg := range roomHistory {
		role := "User"
		if msg.IsAI {
			role = "Synapse AI"
		}
		contextBuilder.WriteString(fmt.Sprintf("%s: %s\n", role, msg.Text))
	}

	systemPrompt := "You are Synapse AI, an expert software architect participating in a team group chat. Answer the user's question concisely based on the chat context."

	// Use AIGateway
	aiTask := AITaskRequest{
		Objective:      systemPrompt,
		ExpectedFormat: "A concise, helpful reply.",
		RawData:        fmt.Sprintf("Recent Conversation:\n%s\n\nNewest Message: %s", contextBuilder.String(), userText),
	}

	gateway := NewAIGateway(c.app)
	aiResponse, err := gateway.ExecuteAITask(aiTask)

	if err != nil {
		fmt.Printf("AI Gateway Error (falling back to predefined response): %v\n", err)
		aiResponse = GetFallbackChatResponse()
	}

	aiMsg := ChatMessage{
		ID:         fmt.Sprintf("ai_%d", time.Now().UnixNano()),
		SenderName: "Synapse AI",
		Text:       aiResponse,
		Timestamp:  time.Now().Unix(),
		IsAI:       true,
		IsSystem:   false,
		Room:       room,
	}

	c.chatMu.Lock()
	c.chatHistory = append(c.chatHistory, aiMsg)
	c.chatMu.Unlock()

	// Emit to local frontend
	wailsRuntime.EventsEmit(c.app.ctx, "on-new-message", aiMsg)

	// Broadcast to remote peers only
	c.app.BroadcastToRemotePeers(SyncPayload{
		Type: "chat",
		Data: aiMsg,
	})
}

func (c *ChatEngine) emitSystemError(err string) {
	sysMsg := ChatMessage{
		ID:         fmt.Sprintf("sys_%d", time.Now().UnixNano()),
		SenderName: "System",
		Text:       err,
		Timestamp:  time.Now().Unix(),
		IsAI:       false,
		IsSystem:   true,
	}
	wailsRuntime.EventsEmit(c.app.ctx, "on-new-message", sysMsg)
}
