"""
Synapse ML Inference Server
============================
A lightweight FastAPI server that serves all 3 trained models:
  1. /predict/sentiment  — Team Chat Emotion Analyzer
  2. /predict/difficulty  — Task Difficulty Predictor
  3. /predict/tags        — Smart Task Auto-Tagger

The Go backend calls these endpoints via HTTP.
Start with:  python server.py
"""

import os
import json
import torch
import uvicorn
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from transformers import AutoTokenizer, AutoModelForSequenceClassification

app = FastAPI(title="Synapse ML Engine", version="1.0.0")

BASE_DIR = os.path.dirname(__file__)
MODELS = {}

SENTIMENT_LABELS = ["sadness", "joy", "love", "anger", "fear", "surprise"]
DIFFICULTY_LABELS = ["Low", "Medium", "High"]
TAGGER_LABELS = ["frontend", "backend", "database", "devops", "security", "testing", "design", "docs"]


def load_model(name: str, path: str):
    """Load a trained model + tokenizer from disk."""
    full_path = os.path.join(BASE_DIR, "models", path)
    if not os.path.exists(full_path):
        print(f"[WARN] Model '{name}' not found at {full_path} — skipping.")
        return
    print(f"[INFO] Loading model '{name}' from {full_path}...")
    tokenizer = AutoTokenizer.from_pretrained(full_path)
    model = AutoModelForSequenceClassification.from_pretrained(full_path)
    model.eval()
    MODELS[name] = {"tokenizer": tokenizer, "model": model}
    print(f"[INFO] Model '{name}' loaded successfully.")


@app.on_event("startup")
def startup():
    load_model("sentiment", "sentiment")
    load_model("difficulty", "difficulty")
    load_model("tagger", "tagger")
    load_model("duration", "duration")
    print(f"\n[INFO] {len(MODELS)} model(s) loaded and ready.\n")


# ── Request / Response schemas ──────────────────────────────────

class TextRequest(BaseModel):
    text: str

class SentimentResponse(BaseModel):
    label: str
    confidence: float
    scores: dict

class DifficultyResponse(BaseModel):
    label: str
    confidence: float
    scores: dict

class TagResponse(BaseModel):
    tags: list[str]
    scores: dict

class DurationResponse(BaseModel):
    predicted_days: float


# ── Endpoints ───────────────────────────────────────────────────

@app.get("/health")
def health():
    return {
        "status": "ok",
        "models_loaded": list(MODELS.keys()),
        "total": len(MODELS),
    }


@app.post("/predict/sentiment", response_model=SentimentResponse)
def predict_sentiment(req: TextRequest):
    if "sentiment" not in MODELS:
        raise HTTPException(503, "Sentiment model not loaded")

    tokenizer = MODELS["sentiment"]["tokenizer"]
    model = MODELS["sentiment"]["model"]

    inputs = tokenizer(req.text, return_tensors="pt", truncation=True, max_length=128, padding="max_length")
    with torch.no_grad():
        logits = model(**inputs).logits
    probs = torch.softmax(logits, dim=-1)[0]
    pred_idx = torch.argmax(probs).item()

    scores = {SENTIMENT_LABELS[i]: round(probs[i].item(), 4) for i in range(len(SENTIMENT_LABELS))}
    return SentimentResponse(
        label=SENTIMENT_LABELS[pred_idx],
        confidence=round(probs[pred_idx].item(), 4),
        scores=scores,
    )


@app.post("/predict/difficulty", response_model=DifficultyResponse)
def predict_difficulty(req: TextRequest):
    if "difficulty" not in MODELS:
        raise HTTPException(503, "Difficulty model not loaded")

    tokenizer = MODELS["difficulty"]["tokenizer"]
    model = MODELS["difficulty"]["model"]

    inputs = tokenizer(req.text, return_tensors="pt", truncation=True, max_length=128, padding="max_length")
    with torch.no_grad():
        logits = model(**inputs).logits
    probs = torch.softmax(logits, dim=-1)[0]
    pred_idx = torch.argmax(probs).item()

    scores = {DIFFICULTY_LABELS[i]: round(probs[i].item(), 4) for i in range(len(DIFFICULTY_LABELS))}
    return DifficultyResponse(
        label=DIFFICULTY_LABELS[pred_idx],
        confidence=round(probs[pred_idx].item(), 4),
        scores=scores,
    )


@app.post("/predict/tags", response_model=TagResponse)
def predict_tags(req: TextRequest):
    if "tagger" not in MODELS:
        raise HTTPException(503, "Tagger model not loaded")

    tokenizer = MODELS["tagger"]["tokenizer"]
    model = MODELS["tagger"]["model"]

    inputs = tokenizer(req.text, return_tensors="pt", truncation=True, max_length=128, padding="max_length")
    with torch.no_grad():
        logits = model(**inputs).logits
    probs = torch.sigmoid(logits)[0]

    threshold = 0.5
    tags = [TAGGER_LABELS[i] for i in range(len(TAGGER_LABELS)) if probs[i].item() > threshold]
    scores = {TAGGER_LABELS[i]: round(probs[i].item(), 4) for i in range(len(TAGGER_LABELS))}

    # If no tag passes threshold, return the top one
    if not tags:
        top_idx = torch.argmax(probs).item()
        tags = [TAGGER_LABELS[top_idx]]

    return TagResponse(tags=tags, scores=scores)


@app.post("/predict/duration", response_model=DurationResponse)
def predict_duration(req: TextRequest):
    if "duration" not in MODELS:
        raise HTTPException(503, "Duration model not loaded")

    tokenizer = MODELS["duration"]["tokenizer"]
    model = MODELS["duration"]["model"]

    inputs = tokenizer(req.text, return_tensors="pt", truncation=True, max_length=128, padding="max_length")
    with torch.no_grad():
        outputs = model(**inputs)
        # For regression, the output is the raw logit
        prediction = outputs.logits.item()

    return DurationResponse(predicted_days=round(max(0.1, prediction), 2))


# ── Batch endpoint for dashboard analytics ──────────────────────

class BatchSentimentRequest(BaseModel):
    texts: list[str]

class BatchSentimentItem(BaseModel):
    text: str
    label: str
    confidence: float

class BatchSentimentResponse(BaseModel):
    results: list[BatchSentimentItem]
    summary: dict

@app.post("/predict/sentiment/batch", response_model=BatchSentimentResponse)
def predict_sentiment_batch(req: BatchSentimentRequest):
    """Analyze multiple messages at once for the Team Health dashboard."""
    if "sentiment" not in MODELS:
        raise HTTPException(503, "Sentiment model not loaded")

    tokenizer = MODELS["sentiment"]["tokenizer"]
    model = MODELS["sentiment"]["model"]

    results = []
    counts = {label: 0 for label in SENTIMENT_LABELS}

    for text in req.texts[-50:]:  # Cap at 50 messages
        inputs = tokenizer(text, return_tensors="pt", truncation=True, max_length=128, padding="max_length")
        with torch.no_grad():
            logits = model(**inputs).logits
        probs = torch.softmax(logits, dim=-1)[0]
        pred_idx = torch.argmax(probs).item()
        label = SENTIMENT_LABELS[pred_idx]
        counts[label] += 1
        results.append(BatchSentimentItem(
            text=text[:100],
            label=label,
            confidence=round(probs[pred_idx].item(), 4),
        ))

    total = len(results) if results else 1
    summary = {k: round(v / total * 100, 1) for k, v in counts.items()}

    return BatchSentimentResponse(results=results, summary=summary)


if __name__ == "__main__":
    print("=" * 60)
    print("  Synapse ML Inference Server")
    print("  Endpoints: /predict/sentiment, /predict/difficulty, /predict/tags")
    print("=" * 60)
    uvicorn.run(app, host="127.0.0.1", port=8787, log_level="info")
