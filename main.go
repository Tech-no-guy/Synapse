package main

import (
	"embed"

	"github.com/wailsapp/wails/v2"
	"github.com/wailsapp/wails/v2/pkg/options"
	"github.com/wailsapp/wails/v2/pkg/options/assetserver"
)

//go:embed all:frontend/dist
var assets embed.FS

func main() {
	app := NewApp()
	chatEngine := NewChatEngine(app)
	taskEngine := NewTaskEngine(app)
	mlEngine := NewMLEngine(app)
	app.chatEngine = chatEngine
	app.taskEngine = taskEngine
	app.mlEngine = mlEngine

	// Create application with options
	err := wails.Run(&options.App{
		Title:  "Synapse",
		Width:  1024,
		Height: 768,
		AssetServer: &assetserver.Options{
			Assets: assets,
		},
		BackgroundColour: &options.RGBA{R: 27, G: 38, B: 54, A: 1},
		OnStartup:        app.startup,
		Bind: []interface{}{
			app,
			NewWorkspace(app),
			taskEngine,
			chatEngine,
			mlEngine,
			NewEditorEngine(app),
			NewSettingsEngine(app),
			NewAIGateway(app),
		},
	})

	if err != nil {
		println("Error:", err.Error())
	}
}
