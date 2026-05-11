package main

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestIntegrationEncryption(t *testing.T) {
	app := NewApp()
	projectName := "TestProjectEncryption"
	
	// Ensure clean state
	projectsDir := filepath.Join(getAppDir(), "projects")
	projectFile := filepath.Join(projectsDir, projectName+".json")
	
	os.Remove(projectFile)
	// We don't want to remove keys.json if it's there from previous runs, 
	// but we should ensure our specific project key is gone.
	// For testing, let's just use a unique project name.

	// 1. Create Project
	err := app.CreateProject(projectName, "Test Description", []string{"user1"})
	if err != nil {
		t.Fatalf("Failed to create project: %v", err)
	}

	// 2. Verify Key Exists in keys.json
	key, err := app.getProjectKey(projectName)
	if err != nil {
		t.Fatalf("Failed to retrieve project key: %v", err)
	}
	if len(key) != 32 {
		t.Errorf("Invalid key length: %d", len(key))
	}

	// 3. Verify Project File is Encrypted
	data, err := os.ReadFile(projectFile)
	if err != nil {
		t.Fatalf("Failed to read project file: %v", err)
	}
	if !strings.HasPrefix(string(data), "AESGCM:") {
		t.Errorf("Project file is NOT encrypted or missing prefix: %s", string(data))
	}

	// 4. Verify GetProject Decrypts Correctly
	p, err := app.GetProject(projectName)
	if err != nil {
		t.Fatalf("Failed to get (decrypt) project: %v", err)
	}
	if p.Name != projectName {
		t.Errorf("Project name mismatch: expected %s, got %s", projectName, p.Name)
	}
	if p.Description != "Test Description" {
		t.Errorf("Project description mismatch: expected %s, got %s", "Test Description", p.Description)
	}

	// Cleanup
	os.Remove(projectFile)
	// We should probably remove the key from keys.json too, but app doesn't have a DeleteKey method yet.
}
