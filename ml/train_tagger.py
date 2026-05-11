"""
Model 3: Smart Task Auto-Tagger
Dataset: Custom multi-label dataset mapping task descriptions to domain tags
Labels: frontend, backend, database, devops, security, testing, design, docs
Model: distilbert-base-uncased (fine-tuned for multi-label classification)

This model powers auto-tagging in the Task Allocator. When a task is
created or generated, the model predicts which domains it belongs to,
helping team leads assign tasks to the right specialists.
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
from sklearn.metrics import f1_score, accuracy_score

MODEL_NAME = "distilbert-base-uncased"
OUTPUT_DIR = os.path.join(os.path.dirname(__file__), "models", "tagger")
LABELS = ["frontend", "backend", "database", "devops", "security", "testing", "design", "docs"]

# ---------------------------------------------------------------------------
# Synthetic Multi-Label Dataset
# Each entry: (text, [list of tag indices])
# ---------------------------------------------------------------------------
TRAINING_DATA = [
    # frontend
    ("Build React dashboard layout with responsive grid", [0, 6]),
    ("Create login form with email validation", [0]),
    ("Implement dark mode toggle with CSS variables", [0, 6]),
    ("Add infinite scroll to the news feed component", [0]),
    ("Build modal dialog with animation transitions", [0, 6]),
    ("Create reusable button and input components", [0, 6]),
    ("Implement client-side form validation", [0]),
    ("Setup React Router with lazy loading", [0]),
    ("Build data visualization charts with D3", [0]),
    ("Implement drag and drop file upload UI", [0]),
    ("Create responsive navigation sidebar", [0, 6]),
    ("Add skeleton loading states to all pages", [0, 6]),
    ("Implement keyboard shortcuts for power users", [0]),
    ("Build calendar date picker component", [0]),
    ("Setup Tailwind CSS with custom theme", [0, 6]),

    # backend
    ("Create REST API endpoints for user management", [1]),
    ("Build JWT authentication middleware", [1, 4]),
    ("Implement rate limiting on API routes", [1, 4]),
    ("Create WebSocket server for real-time updates", [1]),
    ("Build file upload handler with S3 integration", [1]),
    ("Implement email notification service", [1]),
    ("Create background job processing queue", [1]),
    ("Build GraphQL API with resolvers", [1]),
    ("Implement request logging middleware", [1]),
    ("Create health check and readiness probes", [1, 3]),
    ("Build PDF report generation service", [1]),
    ("Implement API versioning strategy", [1, 7]),
    ("Create webhook delivery system", [1]),
    ("Build caching layer with Redis", [1, 2]),
    ("Implement data validation on server side", [1]),

    # database
    ("Design PostgreSQL schema for user accounts", [2]),
    ("Write database migration scripts", [2]),
    ("Implement connection pooling for MySQL", [2]),
    ("Create indexes for slow query optimization", [2]),
    ("Design MongoDB document schemas", [2]),
    ("Write seed scripts for test data", [2, 5]),
    ("Implement database backup automation", [2, 3]),
    ("Create stored procedures for complex queries", [2]),
    ("Design data warehouse star schema", [2]),
    ("Setup database replication for high availability", [2, 3]),
    ("Implement soft delete with archival strategy", [2, 1]),
    ("Create full text search indexes", [2]),
    ("Design multi-tenant database isolation", [2, 4]),
    ("Write rollback migration scripts", [2]),
    ("Setup TimescaleDB for time series data", [2]),

    # devops
    ("Setup GitHub Actions CI/CD pipeline", [3]),
    ("Write Dockerfile for the application", [3]),
    ("Create docker-compose for local development", [3]),
    ("Setup Kubernetes deployment manifests", [3]),
    ("Configure Terraform for AWS infrastructure", [3]),
    ("Implement blue-green deployment strategy", [3]),
    ("Setup monitoring with Prometheus and Grafana", [3]),
    ("Configure auto-scaling policies", [3]),
    ("Create Helm charts for microservices", [3]),
    ("Setup log aggregation with ELK stack", [3]),
    ("Configure CDN and DNS settings", [3]),
    ("Implement infrastructure as code with Pulumi", [3]),
    ("Setup SSL certificates with auto-renewal", [3, 4]),
    ("Create staging environment configuration", [3]),
    ("Build automated rollback mechanism", [3]),

    # security
    ("Implement OAuth2 with PKCE authorization flow", [4, 1]),
    ("Add CSRF protection to all forms", [4, 0]),
    ("Implement end-to-end encryption for messages", [4]),
    ("Setup WAF rules for common attack vectors", [4, 3]),
    ("Audit dependencies for known vulnerabilities", [4]),
    ("Implement role-based access control system", [4, 1]),
    ("Add input sanitization against XSS attacks", [4, 1]),
    ("Configure CORS policies for API endpoints", [4, 1]),
    ("Implement API key rotation mechanism", [4]),
    ("Setup secrets management with Vault", [4, 3]),
    ("Implement two-factor authentication", [4, 1]),
    ("Create security incident response playbook", [4, 7]),
    ("Add data encryption at rest", [4, 2]),
    ("Implement IP whitelisting for admin panel", [4]),
    ("Setup penetration testing automation", [4, 5]),

    # testing
    ("Write unit tests for authentication module", [5, 1]),
    ("Create integration tests for API endpoints", [5, 1]),
    ("Setup end-to-end testing with Playwright", [5, 0]),
    ("Write performance load tests with k6", [5]),
    ("Create snapshot tests for UI components", [5, 0]),
    ("Implement contract testing for microservices", [5, 1]),
    ("Setup test coverage reporting", [5, 3]),
    ("Write database migration tests", [5, 2]),
    ("Create visual regression test suite", [5, 0]),
    ("Implement chaos engineering tests", [5, 3]),
    ("Write smoke tests for production deployments", [5, 3]),
    ("Create mock server for external API testing", [5]),
    ("Setup mutation testing framework", [5]),
    ("Write accessibility tests for all pages", [5, 0]),
    ("Create test data factories and fixtures", [5, 2]),

    # design
    ("Create design system with component library", [6, 0]),
    ("Design user onboarding flow wireframes", [6]),
    ("Create style guide with typography and colors", [6, 7]),
    ("Design mobile-responsive layouts", [6, 0]),
    ("Create iconography set for the application", [6]),
    ("Design data visualization dashboard mockups", [6, 0]),
    ("Create animation and micro-interaction specs", [6, 0]),
    ("Design accessible color contrast system", [6]),
    ("Create email template designs", [6]),
    ("Design print stylesheet for reports", [6, 0]),

    # docs
    ("Write API documentation with examples", [7, 1]),
    ("Create developer onboarding guide", [7]),
    ("Write architecture decision records", [7]),
    ("Create user manual for admin panel", [7]),
    ("Write database schema documentation", [7, 2]),
    ("Create deployment runbook", [7, 3]),
    ("Write changelog and release notes", [7]),
    ("Create troubleshooting FAQ guide", [7]),
    ("Write security compliance documentation", [7, 4]),
    ("Create code contribution guidelines", [7]),
]


def compute_metrics(eval_pred):
    logits, labels = eval_pred
    preds = (torch.sigmoid(torch.tensor(logits)) > 0.5).int().numpy()
    labels = labels.astype(int)
    return {
        "f1_micro": f1_score(labels, preds, average="micro", zero_division=0),
        "f1_macro": f1_score(labels, preds, average="macro", zero_division=0),
    }


def main():
    print("=" * 60)
    print("  Synapse ML — Training Smart Task Tagger")
    print(f"  Dataset: Custom Multi-Label | Base: {MODEL_NAME}")
    print("=" * 60)

    # 1. Build multi-hot label vectors
    texts = [text for text, _ in TRAINING_DATA]
    label_vectors = []
    for _, tag_ids in TRAINING_DATA:
        vec = [0.0] * len(LABELS)
        for idx in tag_ids:
            vec[idx] = 1.0
        label_vectors.append(vec)

    # Shuffle and split 80/10/10
    indices = np.random.RandomState(42).permutation(len(texts))
    n = len(texts)
    train_end = int(0.8 * n)
    val_end = int(0.9 * n)

    def make_split(idxs):
        return Dataset.from_dict({
            "text": [texts[i] for i in idxs],
            "labels": [label_vectors[i] for i in idxs],
        })

    dataset = DatasetDict({
        "train": make_split(indices[:train_end]),
        "validation": make_split(indices[train_end:val_end]),
        "test": make_split(indices[val_end:]),
    })
    print(f"Train: {len(dataset['train'])}  Val: {len(dataset['validation'])}  Test: {len(dataset['test'])}")

    # 2. Tokenize
    tokenizer = AutoTokenizer.from_pretrained(MODEL_NAME)

    def tokenize(batch):
        enc = tokenizer(batch["text"], padding="max_length", truncation=True, max_length=128)
        enc["labels"] = [torch.tensor(v, dtype=torch.float) for v in batch["labels"]]
        return enc

    tokenized = dataset.map(tokenize, batched=True)
    tokenized.set_format("torch", columns=["input_ids", "attention_mask", "labels"])

    # 3. Model (multi-label)
    model = AutoModelForSequenceClassification.from_pretrained(
        MODEL_NAME,
        num_labels=len(LABELS),
        problem_type="multi_label_classification",
        id2label={i: l for i, l in enumerate(LABELS)},
        label2id={l: i for i, l in enumerate(LABELS)},
    )

    # 4. Training
    args = TrainingArguments(
        output_dir=OUTPUT_DIR,
        eval_strategy="epoch",
        save_strategy="epoch",
        learning_rate=3e-5,
        per_device_train_batch_size=16,
        per_device_eval_batch_size=32,
        num_train_epochs=8,
        weight_decay=0.01,
        load_best_model_at_end=True,
        metric_for_best_model="f1_macro",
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

    # 5. Evaluate
    results = trainer.evaluate(tokenized["test"])
    print(f"\n>>> Test Results: F1_micro={results['eval_f1_micro']:.4f}  F1_macro={results['eval_f1_macro']:.4f}\n")

    # 6. Save
    trainer.save_model(OUTPUT_DIR)
    tokenizer.save_pretrained(OUTPUT_DIR)

    # Save label names for inference
    import json
    with open(os.path.join(OUTPUT_DIR, "labels.json"), "w") as f:
        json.dump(LABELS, f)

    print(f">>> Model saved to {OUTPUT_DIR}")


if __name__ == "__main__":
    main()
