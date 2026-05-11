package main

import (
	"bytes"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"net"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"time"

	wailsRuntime "github.com/wailsapp/wails/v2/pkg/runtime"
)

// startLocalNetworkServer listens for incoming data from peers
func (a *App) startLocalNetworkServer() {
	mux := http.NewServeMux()

	mux.HandleFunc("/api/sync", func(w http.ResponseWriter, r *http.Request) {
		if r.Method == http.MethodPost {
			var payload SyncPayload
			if err := json.NewDecoder(r.Body).Decode(&payload); err != nil {
				w.WriteHeader(http.StatusBadRequest)
				return
			}

			fmt.Printf("Sync Received: %s from %s\n", payload.Type, payload.Sender)

			// Forward to frontend
			wailsRuntime.EventsEmit(a.ctx, "sync-event", payload)

			// Handle specific types if server-side logic is needed
			switch payload.Type {
			case "notification":
				wailsRuntime.EventsEmit(a.ctx, "show-notification", payload.Data)
			case "chat":
				var msg ChatMessage
				msgJson, _ := json.Marshal(payload.Data)
				json.Unmarshal(msgJson, &msg)
				if a.chatEngine != nil {
					a.chatEngine.ReceiveChatMessage(msg)
				}
			case "project", "task", "file", "project_key":
				a.persistSyncData(payload)
			}

			w.WriteHeader(http.StatusOK)
		}
	})

	// Compatibility handlers for old versions
	mux.HandleFunc("/sync", func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusMovedPermanently)
	})

	mux.HandleFunc("/chat", func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusMovedPermanently)
	})

	// Try ports starting from 8080
	port := 8080
	for {
		addr := fmt.Sprintf(":%d", port)
		listener, err := net.Listen("tcp", addr)
		if err == nil {
			a.localPort = port
			fmt.Printf("Local server listening on %s\n", addr)
			a.emitLog(fmt.Sprintf("Network Server active on port %d", port))
			http.Serve(listener, mux)
			return
		}
		port++
		if port > 8090 {
			a.emitLog("Network Error: Could not find open port for sync server.")
			return
		}
	}
}

// BroadcastSync sends a payload to all discovered peers AND emits locally
func (a *App) BroadcastSync(payload SyncPayload) {
	if a.ctx == nil {
		return
	}

	payload.Sender = "Me" // Will be replaced by receiver-side logic if needed
	payload.Timestamp = time.Now().Unix()

	profile, _ := a.GetUserProfile()
	payload.Sender = profile.DisplayName

	nodes := a.GetAvailableNodes()
	jsonData, _ := json.Marshal(payload)

	// Emit locally
	wailsRuntime.EventsEmit(a.ctx, "sync-event", payload)

	for _, node := range nodes {
		go func(n DiscoveredNode) {
			url := fmt.Sprintf("http://%s:%d/api/sync", n.IPAddress, n.Port)
			client := http.Client{Timeout: 2 * time.Second}
			client.Post(url, "application/json", bytes.NewBuffer(jsonData))
		}(node)
	}
}

// BroadcastToRemotePeers sends a payload to all discovered peers WITHOUT emitting locally
// Use this when the caller already handles local UI updates to avoid duplicate messages
func (a *App) BroadcastToRemotePeers(payload SyncPayload) {
	if a.ctx == nil {
		return
	}

	profile, _ := a.GetUserProfile()
	payload.Sender = profile.DisplayName
	payload.Timestamp = time.Now().Unix()

	nodes := a.GetAvailableNodes()
	jsonData, _ := json.Marshal(payload)

	for _, node := range nodes {
		go func(n DiscoveredNode) {
			url := fmt.Sprintf("http://%s:%d/api/sync", n.IPAddress, n.Port)
			client := http.Client{Timeout: 2 * time.Second}
			client.Post(url, "application/json", bytes.NewBuffer(jsonData))
		}(node)
	}
}

// BroadcastNotification sends a system-wide alert to all peers
func (a *App) BroadcastNotification(title, message string) {
	payload := SyncPayload{
		Type: "notification",
		Data: map[string]string{
			"title":   title,
			"message": message,
		},
	}
	a.BroadcastSync(payload)
}

func (a *App) persistSyncData(payload SyncPayload) {
	projectsDir := filepath.Join(getAppDir(), "projects")
	os.MkdirAll(projectsDir, 0755)

	switch payload.Type {
	case "project_key":
		keyJson, _ := json.Marshal(payload.Data)
		var keyStr string
		if err := json.Unmarshal(keyJson, &keyStr); err == nil {
			if keyBytes, err2 := base64.StdEncoding.DecodeString(keyStr); err2 == nil {
				a.saveProjectKey(payload.Project, keyBytes)
				a.emitLog(fmt.Sprintf("Acquired root AES encryption key for '%s' vault.", payload.Project))
			}
		}

	case "project":
		projectJson, _ := json.Marshal(payload.Data)
		var project Project
		json.Unmarshal(projectJson, &project)
		a.saveProjectSecure(project)
		a.emitLog(fmt.Sprintf("Synced project '%s' securely from %s", payload.Project, payload.Sender))

	case "task":
		project, err := a.GetProject(payload.Project)
		if err == nil {
			tasksJson, _ := json.Marshal(payload.Data)
			json.Unmarshal(tasksJson, &project.Tasks)
			a.saveProjectSecure(project)
			a.emitLog(fmt.Sprintf("Synced tasks natively encrypted for '%s' from %s", payload.Project, payload.Sender))
		}

	case "file":
		fileDataJson, _ := json.Marshal(payload.Data)
		var filePayload FileSyncPayload
		json.Unmarshal(fileDataJson, &filePayload)

		projectAssetsDir := filepath.Join(projectsDir, sanitizeName(payload.Project), "assets")
		os.MkdirAll(projectAssetsDir, 0755)

		os.WriteFile(filepath.Join(projectAssetsDir, filePayload.Name), filePayload.Content, 0644)
		a.emitLog(fmt.Sprintf("Synced secure vault file '%s' for '%s' from %s", filePayload.Name, payload.Project, payload.Sender))
	}
}

// BroadcastMessage sends data to connected network peers
func (a *App) BroadcastMessage(room string, msg string) error {
	profile, _ := a.GetUserProfile()
	msgData := ChatMessage{
		ID:         fmt.Sprintf("msg_%d", time.Now().UnixNano()),
		SenderName: profile.DisplayName,
		Text:       msg,
		Timestamp:  time.Now().Unix(),
		Room:       room,
	}

	// Intercept @ai
	if strings.Contains(strings.ToLower(msg), "@ai") {
		go func() {
			context, _ := a.QueryKnowledge(msg)
			response, err := a.GenerateText(msg, context)
			if err == nil {
				aiMsg := map[string]string{
					"room":    room,
					"sender":  "Synapse AI",
					"content": response,
					"time":    time.Now().Format("15:04:05"),
					"isAI":    "true",
				}
				a.BroadcastSync(SyncPayload{
					Type: "chat",
					Data: aiMsg,
				})
			}
		}()
	}

	a.BroadcastSync(SyncPayload{
		Type: "chat",
		Data: msgData,
	})

	a.emitLog(fmt.Sprintf("Broadcast message to peers in #%s", room))
	return nil
}

// SyncDocumentDelta establishes a mock CRDT/OT event broadcaster
func (a *App) SyncDocumentDelta(docID string, delta string) error {
	a.BroadcastSync(SyncPayload{
		Type: "editor",
		Data: map[string]string{
			"docID": docID,
			"delta": delta,
		},
	})
	return nil
}

func (a *App) startBroadcasting() {
	ticker := time.NewTicker(2 * time.Second)
	defer ticker.Stop()

	for {
		select {
		case <-ticker.C:
			profile, err := a.GetUserProfile()
			if err != nil || profile.Alias == "" {
				continue
			}

			broadcastAddrs := a.getBroadcastAddresses()
			profile.Port = a.localPort // Include our dynamic port
			data, _ := json.Marshal(profile)

			for _, addrStr := range broadcastAddrs {
				addr, err := net.ResolveUDPAddr("udp", addrStr)
				if err != nil {
					continue
				}

				conn, err := net.DialUDP("udp", nil, addr)
				if err != nil {
					continue
				}

				conn.Write(data)
				conn.Close()
			}
		case <-a.ctx.Done():
			return
		}
	}
}

func (a *App) getBroadcastAddresses() []string {
	var addrs []string
	ifaces, err := net.Interfaces()
	if err != nil {
		return []string{"255.255.255.255:9999"}
	}

	for _, iface := range ifaces {
		if iface.Flags&net.FlagUp == 0 || iface.Flags&net.FlagLoopback != 0 {
			continue
		}

		addrsList, err := iface.Addrs()
		if err != nil {
			continue
		}

		for _, addr := range addrsList {
			ipNet, ok := addr.(*net.IPNet)
			if !ok || ipNet.IP.To4() == nil {
				continue
			}

			ip := ipNet.IP.To4()
			mask := ipNet.Mask
			broadcast := make(net.IP, len(ip))
			for i := 0; i < len(ip); i++ {
				broadcast[i] = ip[i] | ^mask[i]
			}
			addrs = append(addrs, fmt.Sprintf("%s:9999", broadcast.String()))
		}
	}

	if len(addrs) == 0 {
		return []string{"255.255.255.255:9999"}
	}
	return addrs
}

func (a *App) startUDPDiscovery() {
	addr, err := net.ResolveUDPAddr("udp", ":9999")
	if err != nil {
		return
	}

	conn, err := net.ListenUDP("udp", addr)
	if err != nil {
		return
	}
	defer conn.Close()

	buf := make([]byte, 2048)
	for {
		n, remoteAddr, err := conn.ReadFromUDP(buf)
		if err != nil {
			continue
		}

		var peer UserProfile
		if err := json.Unmarshal(buf[:n], &peer); err != nil {
			continue
		}

		// Don't discover yourself
		self, _ := a.GetUserProfile()
		if peer.Alias == self.Alias {
			continue
		}

		a.nodesMu.Lock()
		_, alreadyKnown := a.discoveredNodes[peer.Alias]
		a.discoveredNodes[peer.Alias] = DiscoveredNode{
			ID:            peer.Alias,
			DisplayName:   peer.DisplayName,
			Role:          peer.Role,
			WorkspaceName: peer.WorkspaceName,
			IPAddress:     remoteAddr.IP.String(),
			Port:          peer.Port,
			LastSeen:      time.Now().Unix(),
		}
		a.nodesMu.Unlock()

		if !alreadyKnown {
			a.emitLog(fmt.Sprintf("Node '%s' discovered on local mesh.", peer.DisplayName))
		}
	}
}

// GetLocalNode returns the current node's info
func (a *App) GetLocalNode() (DiscoveredNode, error) {
	profile, err := a.GetUserProfile()
	if err != nil {
		return DiscoveredNode{}, err
	}

	return DiscoveredNode{
		ID:            profile.Alias,
		DisplayName:   profile.DisplayName,
		Role:          profile.Role,
		WorkspaceName: profile.WorkspaceName,
		IPAddress:     "127.0.0.1", // Localhost for self
		Port:          a.localPort,
		LastSeen:      time.Now().Unix(),
	}, nil
}

// GetAvailableNodes returns the current list of discovered peers
func (a *App) GetAvailableNodes() []DiscoveredNode {
	a.nodesMu.RLock()
	defer a.nodesMu.RUnlock()

	var nodes []DiscoveredNode
	now := time.Now().Unix()

	for _, node := range a.discoveredNodes {
		// Only show nodes seen in the last 10 seconds
		if now-node.LastSeen < 10 {
			nodes = append(nodes, node)
		}
	}

	return nodes
}

func (a *App) SendDataToPeer(targetIP string, targetPort int, data string) error {
	if targetPort == 0 {
		targetPort = 8080
	}
	url := fmt.Sprintf("http://%s:%d/api/sync", targetIP, targetPort)
	_, err := http.Post(url, "application/json", bytes.NewBuffer([]byte(data)))
	if err != nil {
		return fmt.Errorf("failed to send to peer %s:%d: %v", targetIP, targetPort, err)
	}
	return nil
}
