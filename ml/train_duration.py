"""
Model 4: Task Duration Predictor (Days to Complete)
Dataset: Custom synthetic dataset mapping task descriptions to estimated days
Output: Regression — predicted number of days (float)
Model: distilbert-base-uncased (fine-tuned with regression head)

This model powers the "Estimated Completion" widget in the Task Allocator.
Given a task title + description + difficulty, it predicts how many days
the task will likely take to complete based on historical patterns.
"""

import os
import torch
import numpy as np
from datasets import Dataset, DatasetDict
from transformers import (
    AutoTokenizer,
    AutoModelForSequenceClassification,
    TrainingArguments,
    Trainer,
)

MODEL_NAME = "distilbert-base-uncased"
OUTPUT_DIR = os.path.join(os.path.dirname(__file__), "models", "duration")

# ---------------------------------------------------------------------------
# Synthetic Training Data
# (task_text, difficulty, estimated_days)
# The text is "title. description [DIFFICULTY]" and the label is days (float)
# ---------------------------------------------------------------------------
TRAINING_DATA = [
    # Quick tasks — 0.5 to 1 day
    ("Fix typo in documentation. Correct spelling errors in README. [Low]", 0.5),
    ("Update .gitignore file. Add common patterns for Node.js. [Low]", 0.5),
    ("Add favicon to website. Replace default icon with logo. [Low]", 0.5),
    ("Fix CSS button alignment. Correct padding on landing page buttons. [Low]", 0.5),
    ("Remove unused imports. Clean up import statements. [Low]", 0.5),
    ("Change copyright year. Update footer year to current. [Low]", 0.5),
    ("Add tooltip to button. Show help text on hover. [Low]", 0.5),
    ("Update environment variables. Add missing vars to .env.example. [Low]", 0.5),
    ("Add alt text to images. Improve accessibility of all img tags. [Low]", 0.5),
    ("Fix console warnings. Resolve React key and deprecation warnings. [Low]", 0.5),
    ("Create constants file. Extract magic strings into module. [Low]", 1.0),
    ("Setup Prettier. Configure formatting rules for the team. [Low]", 1.0),
    ("Add loading spinner. Show indicator while API fetches data. [Low]", 1.0),
    ("Create index barrel files. Add index.ts for cleaner imports. [Low]", 1.0),
    ("Add meta tags. Include SEO tags in HTML head. [Low]", 1.0),
    ("Fix scroll behavior. Ensure scroll to top on route change. [Low]", 1.0),
    ("Add copy to clipboard. Implement click-to-copy feature. [Low]", 1.0),
    ("Configure ESLint. Setup linting rules for the project. [Low]", 1.0),
    ("Change color scheme. Update brand palette colors. [Low]", 1.0),
    ("Setup path aliases. Configure tsconfig for shorter imports. [Low]", 1.0),

    # Medium tasks — 2 to 5 days
    ("Implement user registration form. Build form with email password validation. [Medium]", 2.0),
    ("Create REST API endpoints. Design and implement CRUD for resources. [Medium]", 3.0),
    ("Setup database migrations. Configure migration tool and write initial schema. [Medium]", 2.0),
    ("Add pagination to list views. Implement server-side page and limit params. [Medium]", 2.0),
    ("Build navigation sidebar. Create responsive sidebar with route highlighting. [Medium]", 3.0),
    ("Implement search functionality. Add search bar that filters API results. [Medium]", 3.0),
    ("Setup CI/CD pipeline. Configure GitHub Actions for lint test deploy. [Medium]", 3.0),
    ("Add file upload feature. Allow image uploads with drag and drop. [Medium]", 3.0),
    ("Build notification system. Create toast notifications for success and error. [Medium]", 2.0),
    ("Implement form validation. Add client-side validation with error messages. [Medium]", 2.0),
    ("Build data table component. Create sortable filterable table with resize. [Medium]", 4.0),
    ("Setup state management. Integrate Redux and create core stores. [Medium]", 3.0),
    ("Add internationalization. Setup i18n and translate core strings. [Medium]", 4.0),
    ("Implement email service. Integrate SendGrid for transactional emails. [Medium]", 3.0),
    ("Build settings page. Create user settings with profile editing. [Medium]", 3.0),
    ("Add caching layer. Implement Redis for frequently accessed responses. [Medium]", 3.0),
    ("Setup logging framework. Configure structured logging with rotation. [Medium]", 2.0),
    ("Build dashboard analytics. Create charts for key metrics. [Medium]", 4.0),
    ("Implement rate limiting. Add request throttling to prevent abuse. [Medium]", 2.0),
    ("Create API documentation. Generate Swagger docs for all endpoints. [Medium]", 3.0),
    ("Add WebSocket connection. Setup WS for real-time data updates. [Medium]", 3.0),
    ("Implement data export. Allow CSV and PDF exports. [Medium]", 3.0),
    ("Build onboarding flow. Create multi-step wizard for new users. [Medium]", 4.0),
    ("Setup error tracking. Integrate Sentry for production monitoring. [Medium]", 2.0),
    ("Add dark mode support. Implement full dark theme with CSS vars. [Medium]", 3.0),
    ("Implement infinite scroll. Add lazy loading to the feed view. [Medium]", 2.0),
    ("Build modal dialog system. Create reusable modals with animations. [Medium]", 3.0),
    ("Setup responsive layout. Make app responsive across all breakpoints. [Medium]", 4.0),
    ("Build calendar component. Create date picker and calendar view. [Medium]", 5.0),
    ("Add keyboard shortcuts. Implement hotkeys for common actions. [Medium]", 2.0),

    # Hard tasks — 7 to 21 days
    ("Design microservices architecture. Architect system into loosely coupled services with discovery. [High]", 14.0),
    ("Implement OAuth2 with PKCE. Build complete authorization server with PKCE flow. [High]", 10.0),
    ("Build real-time collaboration engine. Implement CRDT for live document editing. [High]", 21.0),
    ("Create distributed job scheduler. Build fault-tolerant job scheduling across nodes. [High]", 14.0),
    ("Implement end-to-end encryption. Design E2E encryption for all communications. [High]", 14.0),
    ("Build recommendation engine. Create collaborative filtering for content suggestions. [High]", 14.0),
    ("Design event-driven architecture. Implement event sourcing with CQRS using Kafka. [High]", 18.0),
    ("Implement GraphQL federation. Setup federated GraphQL across microservices. [High]", 10.0),
    ("Build custom search engine. Implement Elasticsearch with fuzzy matching. [High]", 12.0),
    ("Create automated testing framework. Build E2E test framework with visual regression. [High]", 10.0),
    ("Implement multi-tenant system. Design isolated tenant database and API layer. [High]", 18.0),
    ("Build payment processing system. Integrate Stripe with subscriptions and invoicing. [High]", 14.0),
    ("Design database sharding strategy. Implement horizontal sharding for high throughput. [High]", 14.0),
    ("Build machine learning pipeline. Create ML training and inference with versioning. [High]", 21.0),
    ("Implement zero-downtime deployment. Setup blue-green with automatic rollback. [High]", 10.0),
    ("Create API gateway with auth. Build reverse proxy with JWT and rate limiting. [High]", 10.0),
    ("Build data migration tool. Create tool to migrate schemas safely between databases. [High]", 7.0),
    ("Implement audit logging system. Design tamper-proof audit trail for all mutations. [High]", 7.0),
    ("Build custom CMS. Create headless CMS with content versioning. [High]", 18.0),
    ("Implement WebRTC video calling. Build P2P video chat with signaling server. [High]", 14.0),
    ("Design disaster recovery plan. Implement automated backup restore and failover. [High]", 10.0),
    ("Build container orchestration. Setup Kubernetes with Helm and auto-scaling. [High]", 12.0),
    ("Implement distributed caching. Design multi-layer caching with Redis cluster. [High]", 10.0),
    ("Build real-time analytics engine. Implement streaming analytics with Flink. [High]", 21.0),
    ("Implement SSO integration. Build SAML and OIDC single sign-on for enterprise. [High]", 12.0),
    ("Design plugin extension system. Create modular plugin architecture with sandbox. [High]", 14.0),
    ("Build infrastructure as code. Write Terraform modules for complete cloud infra. [High]", 10.0),
    ("Implement service mesh. Setup Istio for inter-service communication. [High]", 12.0),
    ("Design RBAC permissions engine. Build fine-grained role-based access control. [High]", 10.0),
    ("Build AI chatbot integration. Create intelligent chatbot with NLU and context. [High]", 14.0),
]


def compute_metrics(eval_pred):
    preds, labels = eval_pred
    preds = preds.flatten()
    mae = np.mean(np.abs(preds - labels))
    rmse = np.sqrt(np.mean((preds - labels) ** 2))
    return {"mae": mae, "rmse": rmse}


def main():
    print("=" * 60)
    print("  Synapse ML — Training Task Duration Predictor")
    print(f"  Dataset: Custom Synthetic | Base: {MODEL_NAME}")
    print("=" * 60)

    texts = [text for text, _ in TRAINING_DATA]
    labels = [days for _, days in TRAINING_DATA]

    # Shuffle and split 80/10/10
    indices = np.random.RandomState(42).permutation(len(texts))
    n = len(texts)
    train_end = int(0.8 * n)
    val_end = int(0.9 * n)

    def make_split(idxs):
        return Dataset.from_dict({
            "text": [texts[i] for i in idxs],
            "label": [float(labels[i]) for i in idxs],
        })

    dataset = DatasetDict({
        "train": make_split(indices[:train_end]),
        "validation": make_split(indices[train_end:val_end]),
        "test": make_split(indices[val_end:]),
    })
    print(f"Train: {len(dataset['train'])}  Val: {len(dataset['validation'])}  Test: {len(dataset['test'])}")

    # Tokenize
    tokenizer = AutoTokenizer.from_pretrained(MODEL_NAME)

    def tokenize(batch):
        enc = tokenizer(batch["text"], padding="max_length", truncation=True, max_length=128)
        enc["labels"] = [float(v) for v in batch["label"]]
        return enc

    tokenized = dataset.map(tokenize, batched=True)
    tokenized.set_format("torch", columns=["input_ids", "attention_mask", "labels"])

    # Model (regression — num_labels=1)
    model = AutoModelForSequenceClassification.from_pretrained(
        MODEL_NAME,
        num_labels=1,
        problem_type="regression",
    )

    args = TrainingArguments(
        output_dir=OUTPUT_DIR,
        eval_strategy="epoch",
        save_strategy="epoch",
        learning_rate=2e-5,
        per_device_train_batch_size=16,
        per_device_eval_batch_size=32,
        num_train_epochs=8,
        weight_decay=0.01,
        load_best_model_at_end=True,
        metric_for_best_model="mae",
        greater_is_better=False,
        logging_steps=20,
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

    results = trainer.evaluate(tokenized["test"])
    print(f"\n>>> Test Results: MAE={results['eval_mae']:.2f} days  RMSE={results['eval_rmse']:.2f} days\n")

    trainer.save_model(OUTPUT_DIR)
    tokenizer.save_pretrained(OUTPUT_DIR)
    print(f">>> Model saved to {OUTPUT_DIR}")


if __name__ == "__main__":
    main()
