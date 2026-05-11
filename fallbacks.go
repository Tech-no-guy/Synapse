package main

import (
	"math/rand"
	"strings"
	"time"
)

var fallbackChatResponses = []string{
	"It seems my core processor is momentarily overloaded. Could we break that down into smaller pieces?",
	"I'm currently unable to reach the inference nodes. In the meantime, try reviewing the project scaffolding.",
	"Network latency is high on the AI subnet. Let me know if you need immediate manual overrides.",
	"I'm offline at the moment. Please refer to the existing architecture documentation.",
	"My neural pathways are congested. Let's focus on the active task list for now.",
	"I couldn't process that request due to a gateway timeout. Can you rephrase?",
	"The AI mesh is experiencing downtime. I recommend checking the local logs.",
	"I'm operating in degraded mode. I can only assist with basic system status right now.",
	"Connection to the language model failed. Please verify your API configurations.",
	"I didn't quite catch that. My cognitive services are temporarily disrupted.",
}

func GetFallbackChatResponse() string {
	r := rand.New(rand.NewSource(time.Now().UnixNano()))
	return fallbackChatResponses[r.Intn(len(fallbackChatResponses))]
}

var fallbackTaskTemplates = []string{
	// Template 1: E-Commerce Platform
	`[
		{"title": "Database Schema Design", "description": "Design core tables for users, products, and orders.", "assignee_name": "__ASSIGNEE__", "difficulty": "High", "subtasks": ["Create migrations", "Write seed scripts"], "required_files": ["db/schema.sql"]},
		{"title": "Authentication Microservice", "description": "Implement JWT-based auth API.", "assignee_name": "__ASSIGNEE__", "difficulty": "High", "subtasks": ["Setup OAuth2", "Create login controllers"], "required_files": ["auth/main.go", "auth/jwt.go"]},
		{"title": "Product Catalog API", "description": "Build CRUD endpoints for inventory items.", "assignee_name": "__ASSIGNEE__", "difficulty": "Medium", "subtasks": ["Implement GET routes", "Add search functionality"], "required_files": ["catalog/routes.go"]},
		{"title": "Payment Gateway Integration", "description": "Integrate Stripe for checkout processing.", "assignee_name": "__ASSIGNEE__", "difficulty": "High", "subtasks": ["Setup webhooks", "Handle transactions"], "required_files": ["payments/stripe.go"]},
		{"title": "Frontend React Scaffold", "description": "Setup Vite, Tailwind, and React Router.", "assignee_name": "__ASSIGNEE__", "difficulty": "Low", "subtasks": ["npm create vite", "Configure Tailwind"], "required_files": ["frontend/package.json"]},
		{"title": "Storefront UI Components", "description": "Build product cards and shopping cart UI.", "assignee_name": "__ASSIGNEE__", "difficulty": "Medium", "subtasks": ["Create Cart context", "Build ProductCard"], "required_files": ["frontend/src/components.tsx"]},
		{"title": "State Management & Redux", "description": "Manage global app state for user sessions and cart.", "assignee_name": "__ASSIGNEE__", "difficulty": "Medium", "subtasks": ["Setup Redux store", "Add async thunks"], "required_files": ["frontend/src/store.ts"]},
		{"title": "Dockerization & CI/CD", "description": "Containerize all services and setup GitHub Actions.", "assignee_name": "__ASSIGNEE__", "difficulty": "High", "subtasks": ["Write Dockerfiles", "Setup docker-compose"], "required_files": ["docker-compose.yml", ".github/workflows/deploy.yml"]}
	]`,
	// Template 2: Real-time Collaboration Platform
	`[
		{"title": "WebSocket Server Setup", "description": "Initialize WS upgrader and connection pool.", "assignee_name": "__ASSIGNEE__", "difficulty": "High", "subtasks": ["Setup Gorilla WS", "Handle client mapping"], "required_files": ["ws/server.go"]},
		{"title": "Redis Pub/Sub Layer", "description": "Scale websockets across multiple nodes using Redis.", "assignee_name": "__ASSIGNEE__", "difficulty": "High", "subtasks": ["Connect to Redis", "Implement publish/subscribe loops"], "required_files": ["ws/redis.go"]},
		{"title": "Database Models", "description": "Create MongoDB schemas for messages and rooms.", "assignee_name": "__ASSIGNEE__", "difficulty": "Medium", "subtasks": ["Define Room schema", "Define Message schema"], "required_files": ["db/models.go"]},
		{"title": "REST API Core", "description": "Build user management and room joining logic.", "assignee_name": "__ASSIGNEE__", "difficulty": "Medium", "subtasks": ["Create REST controllers", "Add auth middleware"], "required_files": ["api/routes.go"]},
		{"title": "Frontend Framework", "description": "Initialize Next.js frontend with TailwindCSS.", "assignee_name": "__ASSIGNEE__", "difficulty": "Low", "subtasks": ["Setup Next.js", "Configure fonts and colors"], "required_files": ["frontend/next.config.js"]},
		{"title": "Client Socket Integration", "description": "Connect frontend React hooks to WS endpoint.", "assignee_name": "__ASSIGNEE__", "difficulty": "Medium", "subtasks": ["Write useSocket hook", "Handle disconnects"], "required_files": ["frontend/hooks/useSocket.ts"]},
		{"title": "Chat UI/UX", "description": "Build message bubbles, typing indicators, and room list.", "assignee_name": "__ASSIGNEE__", "difficulty": "Medium", "subtasks": ["Create Message Component", "Auto-scroll to bottom"], "required_files": ["frontend/components/Chat.tsx"]},
		{"title": "Kubernetes Deployment", "description": "Write Helm charts for the scalable architecture.", "assignee_name": "__ASSIGNEE__", "difficulty": "High", "subtasks": ["Create Deployment YAML", "Setup Ingress"], "required_files": ["k8s/values.yaml"]}
	]`,
	// Template 3: SaaS Analytics Dashboard
	`[
		{"title": "Time-Series Database", "description": "Configure Prometheus or InfluxDB for metric storage.", "assignee_name": "__ASSIGNEE__", "difficulty": "High", "subtasks": ["Setup DB instance", "Define retention policies"], "required_files": ["infra/tsdb.yaml"]},
		{"title": "Data Ingestion API", "description": "Build a high-throughput endpoint to receive analytics events.", "assignee_name": "__ASSIGNEE__", "difficulty": "High", "subtasks": ["Setup Kafka queue", "Write consumer workers"], "required_files": ["ingest/main.go"]},
		{"title": "Aggregation Engine", "description": "Write scheduled jobs to roll up data by hour/day.", "assignee_name": "__ASSIGNEE__", "difficulty": "Medium", "subtasks": ["Implement Cron worker", "Write rollup SQL"], "required_files": ["worker/rollup.go"]},
		{"title": "Client API", "description": "Expose aggregated metrics via GraphQL or REST.", "assignee_name": "__ASSIGNEE__", "difficulty": "Medium", "subtasks": ["Define GraphQL schema", "Write resolvers"], "required_files": ["api/graphql.go"]},
		{"title": "Dashboard Frontend Scaffold", "description": "Initialize Vue.js or React SPA.", "assignee_name": "__ASSIGNEE__", "difficulty": "Low", "subtasks": ["Setup framework", "Configure router"], "required_files": ["frontend/package.json"]},
		{"title": "Data Visualization Components", "description": "Integrate Chart.js/D3 for interactive graphs.", "assignee_name": "__ASSIGNEE__", "difficulty": "High", "subtasks": ["Build LineChart", "Build Heatmap"], "required_files": ["frontend/components/Charts.tsx"]},
		{"title": "User Management UI", "description": "Create settings, billing, and API key management pages.", "assignee_name": "__ASSIGNEE__", "difficulty": "Medium", "subtasks": ["Build Settings Form", "Integrate Stripe Checkout"], "required_files": ["frontend/pages/Settings.tsx"]},
		{"title": "Cloud Infrastructure", "description": "Provision AWS/GCP resources using Terraform.", "assignee_name": "__ASSIGNEE__", "difficulty": "High", "subtasks": ["Write VPC config", "Setup Load Balancer"], "required_files": ["terraform/main.tf"]}
	]`,
	// Template 4: Machine Learning Inference Platform
	`[
		{"title": "Model Serving Layer", "description": "Wrap PyTorch/TensorFlow models with FastAPI.", "assignee_name": "__ASSIGNEE__", "difficulty": "High", "subtasks": ["Load model weights", "Write prediction endpoint"], "required_files": ["model_server/main.py"]},
		{"title": "API Gateway", "description": "Build a Go-based gateway for rate limiting and routing.", "assignee_name": "__ASSIGNEE__", "difficulty": "Medium", "subtasks": ["Implement token bucket", "Setup reverse proxy"], "required_files": ["gateway/proxy.go"]},
		{"title": "Job Queue Integration", "description": "Use Celery or RabbitMQ for async batch processing.", "assignee_name": "__ASSIGNEE__", "difficulty": "Medium", "subtasks": ["Configure Celery worker", "Setup Redis backend"], "required_files": ["worker/tasks.py"]},
		{"title": "Result Webhooks", "description": "Implement webhook dispatching for completed jobs.", "assignee_name": "__ASSIGNEE__", "difficulty": "Medium", "subtasks": ["Write dispatcher", "Handle retries"], "required_files": ["gateway/webhooks.go"]},
		{"title": "User Dashboard Scaffold", "description": "Create a React app for users to view inference history.", "assignee_name": "__ASSIGNEE__", "difficulty": "Low", "subtasks": ["Initialize app", "Setup UI library"], "required_files": ["frontend/package.json"]},
		{"title": "Job Tracking UI", "description": "Build a live progress tracking interface using Server-Sent Events.", "assignee_name": "__ASSIGNEE__", "difficulty": "High", "subtasks": ["Implement SSE hook", "Build progress bar"], "required_files": ["frontend/components/Tracker.tsx"]},
		{"title": "GPU Infrastructure Setup", "description": "Configure Kubernetes device plugins for GPU allocation.", "assignee_name": "__ASSIGNEE__", "difficulty": "High", "subtasks": ["Install NVIDIA drivers", "Write Pod spec"], "required_files": ["k8s/gpu-node.yaml"]},
		{"title": "Model Registry & CI", "description": "Automate model versioning and deployment.", "assignee_name": "__ASSIGNEE__", "difficulty": "Medium", "subtasks": ["Setup MLflow", "Write CD action"], "required_files": [".github/workflows/mlops.yml"]}
	]`,
	// Template 5: Mobile-First Social App
	`[
		{"title": "Backend Architecture Setup", "description": "Initialize a Node.js or Go microservices backend.", "assignee_name": "__ASSIGNEE__", "difficulty": "Medium", "subtasks": ["Setup project structure", "Configure env vars"], "required_files": ["backend/main.go"]},
		{"title": "Graph Database Integration", "description": "Setup Neo4j or similar for friends/followers logic.", "assignee_name": "__ASSIGNEE__", "difficulty": "High", "subtasks": ["Define nodes/edges", "Write Cypher queries"], "required_files": ["backend/db/graph.go"]},
		{"title": "Media Storage Service", "description": "Implement AWS S3 integration for image/video uploads.", "assignee_name": "__ASSIGNEE__", "difficulty": "Medium", "subtasks": ["Write upload handlers", "Generate presigned URLs"], "required_files": ["backend/storage/s3.go"]},
		{"title": "Feed Generation Algorithm", "description": "Create a caching layer and feed ranking algorithm.", "assignee_name": "__ASSIGNEE__", "difficulty": "High", "subtasks": ["Implement Redis feed cache", "Write chronological sorter"], "required_files": ["backend/feed/generator.go"]},
		{"title": "React Native Scaffold", "description": "Initialize Expo or React Native CLI project.", "assignee_name": "__ASSIGNEE__", "difficulty": "Low", "subtasks": ["npm init expo", "Setup navigation"], "required_files": ["mobile/App.tsx"]},
		{"title": "Mobile UI/UX Components", "description": "Build the infinite scroll feed and camera interface.", "assignee_name": "__ASSIGNEE__", "difficulty": "High", "subtasks": ["Implement FlatList", "Integrate Expo Camera"], "required_files": ["mobile/screens/Feed.tsx"]},
		{"title": "Push Notifications", "description": "Integrate Firebase Cloud Messaging for alerts.", "assignee_name": "__ASSIGNEE__", "difficulty": "Medium", "subtasks": ["Setup FCM tokens", "Handle background messages"], "required_files": ["mobile/services/notifications.ts"]},
		{"title": "App Store Deployment", "description": "Setup Fastlane for automated iOS/Android builds.", "assignee_name": "__ASSIGNEE__", "difficulty": "High", "subtasks": ["Configure Fastfile", "Setup code signing"], "required_files": ["mobile/fastlane/Fastfile"]}
	]`,
	// Template 6: Enterprise ERP System
	`[
		{"title": "Core Architecture", "description": "Setup monolithic repository with domain-driven design.", "assignee_name": "__ASSIGNEE__", "difficulty": "High", "subtasks": ["Define boundaries", "Setup hexagonal architecture"], "required_files": ["cmd/server/main.go"]},
		{"title": "PostgreSQL Schema Setup", "description": "Design deeply relational tables for inventory, HR, and accounting.", "assignee_name": "__ASSIGNEE__", "difficulty": "High", "subtasks": ["Write migration scripts", "Add database triggers"], "required_files": ["db/migrations/init.sql"]},
		{"title": "Role-Based Access Control", "description": "Implement fine-grained permissions and policy engine.", "assignee_name": "__ASSIGNEE__", "difficulty": "High", "subtasks": ["Integrate Casbin/OPA", "Write permission middleware"], "required_files": ["internal/auth/rbac.go"]},
		{"title": "Reporting Engine", "description": "Build asynchronous PDF and CSV report generators.", "assignee_name": "__ASSIGNEE__", "difficulty": "Medium", "subtasks": ["Setup Puppeteer/wkhtmltopdf", "Write report templates"], "required_files": ["internal/reports/generator.go"]},
		{"title": "Enterprise Frontend Scaffold", "description": "Initialize Angular or React enterprise boilerplate.", "assignee_name": "__ASSIGNEE__", "difficulty": "Low", "subtasks": ["Setup mono-repo", "Configure Webpack"], "required_files": ["frontend/package.json"]},
		{"title": "Complex Data Grids", "description": "Implement Ag-Grid or similar for massive tabular data.", "assignee_name": "__ASSIGNEE__", "difficulty": "High", "subtasks": ["Configure server-side pagination", "Add custom cell renderers"], "required_files": ["frontend/src/components/DataGrid.tsx"]},
		{"title": "Audit Logging", "description": "Track all system mutations for compliance.", "assignee_name": "__ASSIGNEE__", "difficulty": "Medium", "subtasks": ["Write audit middleware", "Store logs in separate DB"], "required_files": ["internal/audit/logger.go"]},
		{"title": "Disaster Recovery", "description": "Implement automated backups and failover strategies.", "assignee_name": "__ASSIGNEE__", "difficulty": "Medium", "subtasks": ["Write backup cron", "Configure multi-AZ"], "required_files": ["infra/backup.sh"]}
	]`,
	// Template 7: IoT Sensor Data Platform
	`[
		{"title": "MQTT Broker Setup", "description": "Configure Mosquitto or EMQX for device connections.", "assignee_name": "__ASSIGNEE__", "difficulty": "Medium", "subtasks": ["Setup broker", "Configure TLS"], "required_files": ["infra/mqtt.conf"]},
		{"title": "Data Ingestion Pipeline", "description": "Write a Go service to consume MQTT messages and format them.", "assignee_name": "__ASSIGNEE__", "difficulty": "High", "subtasks": ["Connect to MQTT", "Parse sensor payloads"], "required_files": ["ingest/consumer.go"]},
		{"title": "Time-Series Storage", "description": "Store high-frequency telemetry data efficiently.", "assignee_name": "__ASSIGNEE__", "difficulty": "High", "subtasks": ["Setup TimescaleDB", "Write batch inserter"], "required_files": ["db/timescale.go"]},
		{"title": "Device Management API", "description": "Build CRUD endpoints for registering and securing devices.", "assignee_name": "__ASSIGNEE__", "difficulty": "Medium", "subtasks": ["Create device models", "Handle device tokens"], "required_files": ["api/devices.go"]},
		{"title": "Web Dashboard Scaffold", "description": "Create a React frontend for the fleet monitor.", "assignee_name": "__ASSIGNEE__", "difficulty": "Low", "subtasks": ["Initialize Vite", "Add mapping library"], "required_files": ["frontend/package.json"]},
		{"title": "Live Map View", "description": "Integrate Mapbox/Leaflet to show real-time device locations.", "assignee_name": "__ASSIGNEE__", "difficulty": "High", "subtasks": ["Render map tiles", "Add WebSocket markers"], "required_files": ["frontend/src/Map.tsx"]},
		{"title": "Alerting Engine", "description": "Create a rules engine for threshold alarms.", "assignee_name": "__ASSIGNEE__", "difficulty": "High", "subtasks": ["Write rules evaluator", "Integrate email/SMS"], "required_files": ["alerts/engine.go"]},
		{"title": "Firmware OTA Service", "description": "Implement Over-The-Air updates server for devices.", "assignee_name": "__ASSIGNEE__", "difficulty": "Medium", "subtasks": ["Store firmware binaries", "Write update protocol"], "required_files": ["ota/server.go"]}
	]`,
	// Template 8: Blockchain Smart Contract dApp
	`[
		{"title": "Smart Contract Development", "description": "Write Solidity contracts for core logic.", "assignee_name": "__ASSIGNEE__", "difficulty": "High", "subtasks": ["Write ERC20/ERC721", "Add security checks"], "required_files": ["contracts/Main.sol"]},
		{"title": "Contract Testing", "description": "Write Hardhat or Foundry test suites.", "assignee_name": "__ASSIGNEE__", "difficulty": "Medium", "subtasks": ["Mock environments", "Write assertion tests"], "required_files": ["test/main.test.js"]},
		{"title": "Backend Indexer", "description": "Build an indexing service using The Graph or custom Go node listener.", "assignee_name": "__ASSIGNEE__", "difficulty": "High", "subtasks": ["Listen to chain events", "Store to local DB"], "required_files": ["indexer/listener.go"]},
		{"title": "Web3 API Gateway", "description": "Expose indexed chain data to frontend quickly.", "assignee_name": "__ASSIGNEE__", "difficulty": "Medium", "subtasks": ["Create REST API", "Implement caching"], "required_files": ["api/server.go"]},
		{"title": "Frontend dApp Scaffold", "description": "Initialize Next.js with Wagmi and RainbowKit.", "assignee_name": "__ASSIGNEE__", "difficulty": "Low", "subtasks": ["Setup Next.js", "Configure Web3 providers"], "required_files": ["frontend/package.json"]},
		{"title": "Wallet Integration", "description": "Implement connect wallet and transaction signing UI.", "assignee_name": "__ASSIGNEE__", "difficulty": "Medium", "subtasks": ["Add Connect Button", "Handle network switching"], "required_files": ["frontend/components/Wallet.tsx"]},
		{"title": "Contract Interaction UI", "description": "Build forms to read/write state from the blockchain.", "assignee_name": "__ASSIGNEE__", "difficulty": "Medium", "subtasks": ["Implement useContractWrite", "Show pending tx states"], "required_files": ["frontend/components/ActionPanel.tsx"]},
		{"title": "Deployment & Verification", "description": "Deploy to Mainnet/Testnet and verify source code.", "assignee_name": "__ASSIGNEE__", "difficulty": "Medium", "subtasks": ["Run deploy scripts", "Verify on Etherscan"], "required_files": ["scripts/deploy.js"]}
	]`,
	// Template 9: Streaming Media Service
	`[
		{"title": "Video Transcoding Pipeline", "description": "Setup FFmpeg workers to generate HLS/DASH streams.", "assignee_name": "__ASSIGNEE__", "difficulty": "High", "subtasks": ["Write transcode script", "Configure bitrates"], "required_files": ["transcoder/worker.go"]},
		{"title": "Storage & CDN Integration", "description": "Automate uploading segments to S3 and invalidating CDN.", "assignee_name": "__ASSIGNEE__", "difficulty": "Medium", "subtasks": ["Write S3 uploader", "Configure CloudFront"], "required_files": ["transcoder/storage.go"]},
		{"title": "Metadata Database", "description": "Design schema for movies, episodes, and watch history.", "assignee_name": "__ASSIGNEE__", "difficulty": "Medium", "subtasks": ["Define schemas", "Write ORM models"], "required_files": ["db/models.go"]},
		{"title": "Content Delivery API", "description": "Build endpoints to serve manifest files and metadata.", "assignee_name": "__ASSIGNEE__", "difficulty": "Medium", "subtasks": ["Create auth checks", "Serve m3u8 files"], "required_files": ["api/delivery.go"]},
		{"title": "Frontend Web Client", "description": "Initialize a fast React SPA.", "assignee_name": "__ASSIGNEE__", "difficulty": "Low", "subtasks": ["Setup project", "Configure Vite"], "required_files": ["frontend/package.json"]},
		{"title": "Custom Video Player", "description": "Integrate Video.js or hls.js for adaptive bitrate playback.", "assignee_name": "__ASSIGNEE__", "difficulty": "High", "subtasks": ["Setup hls.js", "Build custom controls"], "required_files": ["frontend/components/Player.tsx"]},
		{"title": "Recommendation Engine", "description": "Build a simple collaborative filtering system.", "assignee_name": "__ASSIGNEE__", "difficulty": "High", "subtasks": ["Analyze watch logs", "Generate related content"], "required_files": ["ml/recommend.py"]},
		{"title": "Analytics Tracking", "description": "Track buffer rates and play time.", "assignee_name": "__ASSIGNEE__", "difficulty": "Medium", "subtasks": ["Add video event listeners", "Send telemetry data"], "required_files": ["frontend/utils/telemetry.ts"]}
	]`,
	// Template 10: Serverless FinTech Backend
	`[
		{"title": "Serverless Framework Setup", "description": "Initialize AWS SAM or Serverless Framework config.", "assignee_name": "__ASSIGNEE__", "difficulty": "Medium", "subtasks": ["Write serverless.yml", "Configure IAM roles"], "required_files": ["serverless.yml"]},
		{"title": "Ledger Database", "description": "Setup DynamoDB or QLDB for immutable transaction logs.", "assignee_name": "__ASSIGNEE__", "difficulty": "High", "subtasks": ["Design single-table schema", "Write access patterns"], "required_files": ["infra/dynamodb.yml"]},
		{"title": "Transaction Functions", "description": "Write ACID-compliant Lambda functions for transfers.", "assignee_name": "__ASSIGNEE__", "difficulty": "High", "subtasks": ["Implement idempotency", "Handle rollbacks"], "required_files": ["functions/transfer/main.go"]},
		{"title": "Third-Party Bank API", "description": "Integrate Plaid or similar for account linking.", "assignee_name": "__ASSIGNEE__", "difficulty": "High", "subtasks": ["Handle OAuth flow", "Fetch balances"], "required_files": ["functions/plaid/integration.go"]},
		{"title": "Frontend App Scaffold", "description": "Create secure React portal.", "assignee_name": "__ASSIGNEE__", "difficulty": "Low", "subtasks": ["Setup routing", "Configure CSP"], "required_files": ["frontend/package.json"]},
		{"title": "Security & Encryption", "description": "Implement KMS encryption for sensitive PII data.", "assignee_name": "__ASSIGNEE__", "difficulty": "High", "subtasks": ["Encrypt at rest", "Encrypt in transit"], "required_files": ["internal/crypto/kms.go"]},
		{"title": "Fraud Detection Hook", "description": "Analyze transaction velocity via async event stream.", "assignee_name": "__ASSIGNEE__", "difficulty": "Medium", "subtasks": ["Setup EventBridge", "Write rules engine"], "required_files": ["functions/fraud/evaluator.go"]},
		{"title": "Compliance Reporting", "description": "Generate automated SOC2/PCI compliance logs.", "assignee_name": "__ASSIGNEE__", "difficulty": "Medium", "subtasks": ["Aggregate logs", "Send to cold storage"], "required_files": ["functions/compliance/archive.go"]}
	]`,
}

func GetFallbackTasksJSON(team []Peer) string {
	r := rand.New(rand.NewSource(time.Now().UnixNano()))
	template := fallbackTaskTemplates[r.Intn(len(fallbackTaskTemplates))]

	if len(team) == 0 {
		return strings.ReplaceAll(template, "__ASSIGNEE__", "Unassigned")
	}

	// Replace "__ASSIGNEE__" one by one round-robin through the team
	teamIdx := 0
	for strings.Contains(template, "__ASSIGNEE__") {
		assignee := team[teamIdx%len(team)].Name
		template = strings.Replace(template, "__ASSIGNEE__", assignee, 1)
		teamIdx++
	}

	return template
}
