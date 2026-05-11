# Synapse - Local Collaboration AI

Synapse is an AI-powered local collaboration platform designed for distributed teams to work together in an offline-first, high-performance environment. It combines powerful LLM integration with specialized local ML models to provide a seamless collaborative experience.

## Key Features
- **Project Isolation**: Strictly scoped workspaces for chat, tasks, and files.
- **AI Task Allocator**: Automatically breaks down project objectives into actionable tasks.
- **Local ML Engine**: Specialized models for Sentiment Analysis, Task Difficulty Prediction, Auto-Tagging, and Duration Forecasting.
- **Mesh Networking**: P2P synchronization and file sharing across the local network.
- **Immersive AI Fallbacks**: Predefined templates and responses ensure continuity even when the AI gateway is offline.
- **Secure by Design**: AES-GCM encryption for all project data and communications.

## Tech Stack
- **Backend**: Go (Wails)
- **Frontend**: React, TypeScript, Tailwind CSS
- **ML Server**: Python (FastAPI), PyTorch, Transformers

## Getting Started

### Prerequisites
- Go 1.21+
- Node.js 18+
- Python 3.9+
- Wails CLI

### Installation
1. Clone the repository.
2. Install frontend dependencies:
   ```bash
   cd frontend
   npm install
   ```
3. Install ML dependencies:
   ```bash
   cd ml
   pip install -r requirements.txt
   ```

### Running the Application
1. Start the ML Inference Server:
   ```bash
   cd ml
   python server.py
   ```
2. Run Synapse in development mode:
   ```bash
   wails dev
   ```

## ML Models
Synapse includes 4 fine-tuned models:
1. **Sentiment Analyzer**: Monitors team morale via chat messages.
2. **Difficulty Predictor**: Automatically estimates task complexity.
3. **Smart Tagger**: Assigns domain-specific tags to tasks.
4. **Duration Predictor**: Forecasts the time required to complete tasks.

## License
MIT
