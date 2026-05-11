package main

import (
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
	"time"

	"github.com/google/uuid"
)

func getKBPath() string {
	configPath := filepath.Join(getAppDir(), "knowledge_base.json")
	return configPath
}

func (w *Workspace) loadArticles() ([]Article, error) {
	data, err := os.ReadFile(getKBPath())
	if err != nil {
		if os.IsNotExist(err) {
			return []Article{}, nil
		}
		return nil, err
	}
	var articles []Article
	if err := json.Unmarshal(data, &articles); err != nil {
		return nil, err
	}
	return articles, nil
}

func (w *Workspace) saveArticles(articles []Article) error {
	data, err := json.MarshalIndent(articles, "", "  ")
	if err != nil {
		return err
	}
	return os.WriteFile(getKBPath(), data, 0644)
}

// ListArticles fetches articles, filtering by projectID if provided.
func (w *Workspace) ListArticles(projectID string) ([]Article, error) {
	articles, err := w.loadArticles()
	if err != nil {
		return nil, err
	}
	
	// Create an empty slice so it serializes to [] instead of null in JSON if empty
	filtered := make([]Article, 0)
	for _, a := range articles {
		if projectID == "" || a.ProjectID == projectID {
			filtered = append(filtered, a)
		}
	}
	return filtered, nil
}

// CreateArticle adds a new article to the local KB matching the schema.
func (w *Workspace) CreateArticle(projectID, title, content, category, author string) (Article, error) {
	articles, err := w.loadArticles()
	if err != nil {
		return Article{}, err
	}

	newArticle := Article{
		ID:        uuid.New().String(),
		ProjectID: projectID,
		Title:     title,
		Content:   content,
		Category:  category,
		Author:    author,
		CreatedAt: time.Now().Unix(),
		UpdatedAt: time.Now().Unix(),
	}

	articles = append(articles, newArticle)
	if err := w.saveArticles(articles); err != nil {
		return Article{}, err
	}

	w.app.emitLog(fmt.Sprintf("Knowledge Base: Created new article '%s'", title))
	return newArticle, nil
}

// UpdateArticle modifies an existing article.
func (w *Workspace) UpdateArticle(id, title, content, category string) (Article, error) {
	articles, err := w.loadArticles()
	if err != nil {
		return Article{}, err
	}

	for i, a := range articles {
		if a.ID == id {
			articles[i].Title = title
			articles[i].Content = content
			articles[i].Category = category
			articles[i].UpdatedAt = time.Now().Unix()
			
			if err := w.saveArticles(articles); err != nil {
				return Article{}, err
			}
			w.app.emitLog(fmt.Sprintf("Knowledge Base: Updated article '%s'", title))
			return articles[i], nil
		}
	}

	return Article{}, fmt.Errorf("article not found")
}

// DeleteArticle drops an article by ID.
func (w *Workspace) DeleteArticle(id string) error {
	articles, err := w.loadArticles()
	if err != nil {
		return err
	}

	var newArticles []Article
	deleted := false
	for _, a := range articles {
		if a.ID != id {
			newArticles = append(newArticles, a)
		} else {
			deleted = true
			w.app.emitLog(fmt.Sprintf("Knowledge Base: Deleted article '%s'", a.Title))
		}
	}
	
	if !deleted {
		return fmt.Errorf("article not found")
	}

	return w.saveArticles(newArticles)
}
