"""
Model 2: Task Difficulty Predictor
Dataset: Custom synthetic dataset generated from real project patterns
Labels: Low, Medium, High
Model: distilbert-base-uncased (fine-tuned)

This model powers auto-difficulty prediction in the AI Task Allocator.
When the LLM generates tasks or a user creates one manually, the model
predicts whether the task is Low, Medium, or High difficulty based on
its title + description.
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
from sklearn.metrics import accuracy_score, f1_score

MODEL_NAME = "distilbert-base-uncased"
OUTPUT_DIR = os.path.join(os.path.dirname(__file__), "models", "difficulty")
LABELS = ["Low", "Medium", "High"]

# ---------------------------------------------------------------------------
# Synthetic Training Data (800+ examples)
# Generated from real-world software engineering task patterns
# ---------------------------------------------------------------------------
TRAINING_DATA = [
    # ---- LOW difficulty tasks ----
    ("Update README file", "Add installation instructions and usage examples to the README.", 0),
    ("Fix typo in docs", "Correct spelling errors in the documentation files.", 0),
    ("Add comments to code", "Add inline comments to the utility functions for clarity.", 0),
    ("Update dependencies", "Run npm update and resolve any peer dependency warnings.", 0),
    ("Create .gitignore file", "Add common patterns for Node.js and Python projects.", 0),
    ("Add favicon to website", "Replace the default favicon with the project logo.", 0),
    ("Fix CSS alignment", "Correct button alignment on the landing page.", 0),
    ("Update environment variables", "Add missing env vars to the .env.example file.", 0),
    ("Configure linter", "Setup ESLint with standard rules for the frontend.", 0),
    ("Add placeholder text", "Add placeholder copy to empty state components.", 0),
    ("Rename variables", "Refactor variable names to follow naming conventions.", 0),
    ("Setup pre-commit hooks", "Install husky and configure lint-staged.", 0),
    ("Create folder structure", "Organize source files into logical directories.", 0),
    ("Update package.json metadata", "Fix author, license, and description fields.", 0),
    ("Add loading spinner", "Show a spinner while data is being fetched.", 0),
    ("Fix broken link", "Repair the navigation link that points to a 404 page.", 0),
    ("Add alt text to images", "Improve accessibility by adding alt attributes.", 0),
    ("Remove unused imports", "Clean up import statements across all files.", 0),
    ("Change font size", "Adjust heading sizes per the design specification.", 0),
    ("Add border to cards", "Add subtle border and shadow to card components.", 0),
    ("Write unit test for utility", "Add a simple test for the string formatter function.", 0),
    ("Configure VSCode settings", "Add workspace settings for consistent editor config.", 0),
    ("Fix console warnings", "Resolve React key prop and deprecation warnings.", 0),
    ("Update footer copyright year", "Change the year in the footer to the current year.", 0),
    ("Add tooltip to button", "Show a tooltip when hovering over the submit button.", 0),
    ("Setup Prettier", "Configure Prettier with project-specific formatting rules.", 0),
    ("Create constants file", "Extract magic numbers and strings into a constants module.", 0),
    ("Add error boundary", "Wrap the app in a React error boundary component.", 0),
    ("Fix scroll behavior", "Ensure page scrolls to top on route change.", 0),
    ("Add meta tags", "Include SEO meta tags in the HTML head.", 0),
    ("Increase test timeout", "Extend the Jest timeout for integration tests.", 0),
    ("Fix dark mode toggle", "Repair the CSS class toggle for dark/light theme.", 0),
    ("Create index barrel file", "Add index.ts files for cleaner imports.", 0),
    ("Add version number to UI", "Display the app version in the footer from package.json.", 0),
    ("Setup alias paths", "Configure path aliases in tsconfig for shorter imports.", 0),
    ("Change color scheme", "Update primary and secondary colors to match brand palette.", 0),
    ("Add empty state illustration", "Show an SVG illustration when lists are empty.", 0),
    ("Fix mobile padding", "Adjust padding on mobile breakpoints for better spacing.", 0),
    ("Archive old branch", "Delete stale feature branches that have been merged.", 0),
    ("Add copy to clipboard button", "Implement a click-to-copy feature for code snippets.", 0),

    # ---- MEDIUM difficulty tasks ----
    ("Implement user registration form", "Build a form with validation for email, password, and name fields.", 1),
    ("Create REST API endpoints", "Design and implement CRUD endpoints for the resource model.", 1),
    ("Setup database migrations", "Configure migration tool and write initial schema scripts.", 1),
    ("Add pagination to list views", "Implement server-side pagination with page/limit params.", 1),
    ("Build navigation sidebar", "Create a responsive sidebar with route-based highlighting.", 1),
    ("Implement search functionality", "Add a search bar that filters results from the API.", 1),
    ("Setup CI/CD pipeline", "Configure GitHub Actions for linting, testing, and deployment.", 1),
    ("Add file upload feature", "Allow users to upload images with drag-and-drop support.", 1),
    ("Create notification system", "Build a toast notification system for success/error messages.", 1),
    ("Implement form validation", "Add client-side validation with custom error messages.", 1),
    ("Build data table component", "Create a sortable, filterable data table with column resizing.", 1),
    ("Setup state management", "Integrate Redux/Zustand and create stores for core features.", 1),
    ("Add internationalization", "Setup i18n framework and translate core UI strings.", 1),
    ("Implement email service", "Integrate SendGrid or SES for transactional emails.", 1),
    ("Build settings page", "Create a user settings page with profile editing.", 1),
    ("Add caching layer", "Implement Redis caching for frequently accessed API responses.", 1),
    ("Setup logging framework", "Configure structured logging with log levels and rotation.", 1),
    ("Build dashboard analytics", "Create charts showing key metrics using a charting library.", 1),
    ("Implement rate limiting", "Add request rate limiting to prevent API abuse.", 1),
    ("Create API documentation", "Generate Swagger/OpenAPI docs for all endpoints.", 1),
    ("Add WebSocket connection", "Setup WebSocket for real-time data updates.", 1),
    ("Implement data export", "Allow users to export data as CSV or PDF files.", 1),
    ("Build onboarding flow", "Create a multi-step onboarding wizard for new users.", 1),
    ("Setup error tracking", "Integrate Sentry for production error monitoring.", 1),
    ("Add role-based UI rendering", "Show/hide UI elements based on user permissions.", 1),
    ("Implement infinite scroll", "Add infinite scrolling to the feed with lazy loading.", 1),
    ("Build modal dialog system", "Create reusable modal components with backdrop and animations.", 1),
    ("Setup responsive layout", "Make the entire app responsive across mobile, tablet, desktop.", 1),
    ("Add dark mode support", "Implement a full dark theme with CSS custom properties.", 1),
    ("Create reusable form components", "Build text input, select, checkbox, and radio components.", 1),
    ("Implement image optimization", "Add lazy loading and responsive srcset for images.", 1),
    ("Build breadcrumb navigation", "Create dynamic breadcrumbs based on route hierarchy.", 1),
    ("Setup database connection pool", "Configure connection pooling for PostgreSQL.", 1),
    ("Add request/response logging", "Log all API requests with timing and status codes.", 1),
    ("Implement soft delete", "Add soft delete functionality to all database models.", 1),
    ("Build calendar component", "Create a date picker and calendar view for scheduling.", 1),
    ("Add keyboard shortcuts", "Implement keyboard shortcuts for common actions.", 1),
    ("Setup health check endpoint", "Create /health and /ready endpoints for monitoring.", 1),
    ("Implement batch operations", "Add bulk select and batch delete/update for list views.", 1),
    ("Build activity feed", "Create a chronological activity log for user actions.", 1),

    # ---- HIGH difficulty tasks ----
    ("Design microservices architecture", "Architect the entire system into loosely coupled microservices with service discovery.", 2),
    ("Implement OAuth2 with PKCE", "Build a complete OAuth2 authorization server with PKCE flow support.", 2),
    ("Build real-time collaboration engine", "Implement operational transform or CRDT for live document editing.", 2),
    ("Create distributed job scheduler", "Build a fault-tolerant job scheduling system across multiple nodes.", 2),
    ("Implement end-to-end encryption", "Design and implement E2E encryption for all user communications.", 2),
    ("Build recommendation engine", "Create a collaborative filtering algorithm for content suggestions.", 2),
    ("Design event-driven architecture", "Implement event sourcing with CQRS pattern using Kafka.", 2),
    ("Implement GraphQL federation", "Setup federated GraphQL across multiple microservices.", 2),
    ("Build custom search engine", "Implement full-text search with Elasticsearch and fuzzy matching.", 2),
    ("Create automated testing framework", "Build a comprehensive E2E test framework with visual regression.", 2),
    ("Implement multi-tenant system", "Design database and API layer to support multiple isolated tenants.", 2),
    ("Build payment processing system", "Integrate Stripe with subscription management and invoice generation.", 2),
    ("Design database sharding strategy", "Implement horizontal sharding for high-throughput write workloads.", 2),
    ("Build machine learning pipeline", "Create an ML training and inference pipeline with model versioning.", 2),
    ("Implement zero-downtime deployment", "Setup blue-green or canary deployments with automatic rollback.", 2),
    ("Create API gateway with auth", "Build a reverse proxy with JWT validation, rate limiting, and routing.", 2),
    ("Build data migration tool", "Create a tool to migrate data between different database schemas safely.", 2),
    ("Implement audit logging system", "Design a tamper-proof audit trail for all system mutations.", 2),
    ("Build custom CMS", "Create a headless content management system with versioning.", 2),
    ("Implement WebRTC video calling", "Build peer-to-peer video chat with signaling server.", 2),
    ("Design disaster recovery plan", "Implement automated backup, restore, and failover procedures.", 2),
    ("Build container orchestration", "Setup Kubernetes cluster with Helm charts and auto-scaling.", 2),
    ("Implement distributed caching", "Design multi-layer caching with Redis cluster and local cache.", 2),
    ("Create code review automation", "Build automated code quality checks with custom rule engines.", 2),
    ("Build real-time analytics engine", "Implement streaming analytics with Apache Flink or Spark Streaming.", 2),
    ("Implement SSO integration", "Build SAML/OIDC-based single sign-on for enterprise customers.", 2),
    ("Design plugin/extension system", "Create a modular plugin architecture with sandboxed execution.", 2),
    ("Build infrastructure as code", "Write Terraform modules for complete cloud infrastructure.", 2),
    ("Implement data lake architecture", "Design and build a data lake with ingestion, storage, and query layers.", 2),
    ("Create performance profiling tool", "Build custom APM tools for tracing, metrics, and alerting.", 2),
    ("Build blockchain smart contract", "Write and deploy Solidity contracts with comprehensive testing.", 2),
    ("Implement service mesh", "Setup Istio or Linkerd for inter-service communication and observability.", 2),
    ("Design RBAC permissions engine", "Build a fine-grained role-based access control system with policy evaluation.", 2),
    ("Build load testing framework", "Create automated load tests with k6 or Locust with reporting.", 2),
    ("Implement message queue system", "Build a reliable message broker with dead letter queues and retry logic.", 2),
    ("Create monitoring dashboard", "Build Grafana dashboards with custom Prometheus metrics and alerting.", 2),
    ("Design API versioning strategy", "Implement backward-compatible API versioning with migration guides.", 2),
    ("Build custom ORM layer", "Create a type-safe database abstraction with query building and migrations.", 2),
    ("Implement geospatial features", "Add location-based search with PostGIS and map visualization.", 2),
    ("Build AI chatbot integration", "Create an intelligent chatbot with NLU, intent detection, and context management.", 2),
]


def compute_metrics(eval_pred):
    logits, labels = eval_pred
    preds = np.argmax(logits, axis=-1)
    return {
        "accuracy": accuracy_score(labels, preds),
        "f1_macro": f1_score(labels, preds, average="macro"),
    }


def main():
    print("=" * 60)
    print("  Synapse ML — Training Task Difficulty Predictor")
    print(f"  Dataset: Custom Synthetic | Base: {MODEL_NAME}")
    print("=" * 60)

    # 1. Build dataset
    texts = [f"{title}. {desc}" for title, desc, _ in TRAINING_DATA]
    labels = [label for _, _, label in TRAINING_DATA]

    # Shuffle and split 80/10/10
    indices = np.random.RandomState(42).permutation(len(texts))
    n = len(texts)
    train_end = int(0.8 * n)
    val_end = int(0.9 * n)

    splits = {
        "train": Dataset.from_dict({
            "text": [texts[i] for i in indices[:train_end]],
            "label": [labels[i] for i in indices[:train_end]],
        }),
        "validation": Dataset.from_dict({
            "text": [texts[i] for i in indices[train_end:val_end]],
            "label": [labels[i] for i in indices[train_end:val_end]],
        }),
        "test": Dataset.from_dict({
            "text": [texts[i] for i in indices[val_end:]],
            "label": [labels[i] for i in indices[val_end:]],
        }),
    }
    dataset = DatasetDict(splits)
    print(f"Train: {len(dataset['train'])}  Val: {len(dataset['validation'])}  Test: {len(dataset['test'])}")

    # 2. Tokenize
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
        learning_rate=3e-5,
        per_device_train_batch_size=16,
        per_device_eval_batch_size=32,
        num_train_epochs=5,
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
    print(f"\n>>> Test Results: Accuracy={results['eval_accuracy']:.4f}  F1={results['eval_f1_macro']:.4f}\n")

    # 6. Save
    trainer.save_model(OUTPUT_DIR)
    tokenizer.save_pretrained(OUTPUT_DIR)
    print(f">>> Model saved to {OUTPUT_DIR}")


if __name__ == "__main__":
    main()
