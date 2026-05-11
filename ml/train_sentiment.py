"""
Model 1: Team Chat Sentiment / Emotion Analyzer
Dataset: dair-ai/emotion (16k training examples, 6 classes)
Labels: sadness, joy, love, anger, fear, surprise
Model: distilbert-base-uncased (fine-tuned)

This model powers the "Team Health" widget on the Project Dashboard.
It classifies every chat message into one of 6 emotions so Synapse
can show aggregate team morale in real time.
"""

import os
import torch
from datasets import load_dataset
from transformers import (
    AutoTokenizer,
    AutoModelForSequenceClassification,
    TrainingArguments,
    Trainer,
)
from sklearn.metrics import accuracy_score, f1_score
import numpy as np

MODEL_NAME = "distilbert-base-uncased"
OUTPUT_DIR = os.path.join(os.path.dirname(__file__), "models", "sentiment")
LABELS = ["sadness", "joy", "love", "anger", "fear", "surprise"]


def compute_metrics(eval_pred):
    logits, labels = eval_pred
    preds = np.argmax(logits, axis=-1)
    return {
        "accuracy": accuracy_score(labels, preds),
        "f1_macro": f1_score(labels, preds, average="macro"),
    }


def main():
    print("=" * 60)
    print("  Synapse ML — Training Sentiment Analyzer")
    print(f"  Dataset: dair-ai/emotion | Base: {MODEL_NAME}")
    print("=" * 60)

    # 1. Load dataset
    dataset = load_dataset("dair-ai/emotion")
    print(f"Train: {len(dataset['train'])}  Val: {len(dataset['validation'])}  Test: {len(dataset['test'])}")

    # 2. Tokenizer
    tokenizer = AutoTokenizer.from_pretrained(MODEL_NAME)

    def tokenize(batch):
        return tokenizer(batch["text"], padding="max_length", truncation=True, max_length=128)

    tokenized = dataset.map(tokenize, batched=True)
    tokenized.set_format("torch", columns=["input_ids", "attention_mask", "label"])

    # 3. Model
    model = AutoModelForSequenceClassification.from_pretrained(
        MODEL_NAME,
        num_labels=len(LABELS),
        id2label={i: l for i, l in enumerate(LABELS)},
        label2id={l: i for i, l in enumerate(LABELS)},
    )

    # 4. Training
    args = TrainingArguments(
        output_dir=OUTPUT_DIR,
        eval_strategy="epoch",
        save_strategy="epoch",
        learning_rate=2e-5,
        per_device_train_batch_size=32,
        per_device_eval_batch_size=64,
        num_train_epochs=3,
        weight_decay=0.01,
        load_best_model_at_end=True,
        metric_for_best_model="f1_macro",
        logging_steps=50,
        report_to="none",
    )

    trainer = Trainer(
        model=model,
        args=args,
        train_dataset=tokenized["train"],
        eval_dataset=tokenized["validation"],
        compute_metrics=compute_metrics,
    )

    print("\n>>> Starting training...\n")
    trainer.train()

    # 5. Evaluate
    results = trainer.evaluate(tokenized["test"])
    print(f"\n>>> Test Results: Accuracy={results['eval_accuracy']:.4f}  F1={results['eval_f1_macro']:.4f}\n")

    # 6. Save
    trainer.save_model(OUTPUT_DIR)
    tokenizer.save_pretrained(OUTPUT_DIR)
    print(f">>> Model saved to {OUTPUT_DIR}")


if __name__ == "__main__":
    main()
