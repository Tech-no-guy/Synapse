export namespace main {
	
	export class AIConfig {
	    activeProvider: string;
	    ollamaUrl: string;
	    ollamaModel: string;
	    bitNetPath: string;
	    bitNetModel: string;
	    openRouterKey: string;
	    openRouterVerifierKey: string;
	    openRouterUrl: string;
	    openRouterModel: string;
	    openRouterVerifierModel: string;
	    huggingFaceToken: string;
	    huggingFaceModel: string;
	    contextLimit: number;
	    networkPort: number;
	    autoDiscovery: boolean;
	    storagePath: string;
	    autoCleanup: boolean;
	    encryptionKey: string;
	
	    static createFrom(source: any = {}) {
	        return new AIConfig(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.activeProvider = source["activeProvider"];
	        this.ollamaUrl = source["ollamaUrl"];
	        this.ollamaModel = source["ollamaModel"];
	        this.bitNetPath = source["bitNetPath"];
	        this.bitNetModel = source["bitNetModel"];
	        this.openRouterKey = source["openRouterKey"];
	        this.openRouterVerifierKey = source["openRouterVerifierKey"];
	        this.openRouterUrl = source["openRouterUrl"];
	        this.openRouterModel = source["openRouterModel"];
	        this.openRouterVerifierModel = source["openRouterVerifierModel"];
	        this.huggingFaceToken = source["huggingFaceToken"];
	        this.huggingFaceModel = source["huggingFaceModel"];
	        this.contextLimit = source["contextLimit"];
	        this.networkPort = source["networkPort"];
	        this.autoDiscovery = source["autoDiscovery"];
	        this.storagePath = source["storagePath"];
	        this.autoCleanup = source["autoCleanup"];
	        this.encryptionKey = source["encryptionKey"];
	    }
	}
	export class AITaskRequest {
	    objective: string;
	    expectedFormat: string;
	    rawData: string;
	
	    static createFrom(source: any = {}) {
	        return new AITaskRequest(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.objective = source["objective"];
	        this.expectedFormat = source["expectedFormat"];
	        this.rawData = source["rawData"];
	    }
	}
	export class ActivityLog {
	    action: string;
	    user: string;
	    timestamp: number;
	
	    static createFrom(source: any = {}) {
	        return new ActivityLog(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.action = source["action"];
	        this.user = source["user"];
	        this.timestamp = source["timestamp"];
	    }
	}
	export class Article {
	    id: string;
	    projectId: string;
	    title: string;
	    content: string;
	    category: string;
	    author: string;
	    createdAt: number;
	    updatedAt: number;
	
	    static createFrom(source: any = {}) {
	        return new Article(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.projectId = source["projectId"];
	        this.title = source["title"];
	        this.content = source["content"];
	        this.category = source["category"];
	        this.author = source["author"];
	        this.createdAt = source["createdAt"];
	        this.updatedAt = source["updatedAt"];
	    }
	}
	export class BatchSentimentItem {
	    text: string;
	    label: string;
	    confidence: number;
	
	    static createFrom(source: any = {}) {
	        return new BatchSentimentItem(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.text = source["text"];
	        this.label = source["label"];
	        this.confidence = source["confidence"];
	    }
	}
	export class ChatMessage {
	    id: string;
	    senderName: string;
	    text: string;
	    timestamp: number;
	    isAI: boolean;
	    isSystem: boolean;
	    room: string;
	
	    static createFrom(source: any = {}) {
	        return new ChatMessage(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.senderName = source["senderName"];
	        this.text = source["text"];
	        this.timestamp = source["timestamp"];
	        this.isAI = source["isAI"];
	        this.isSystem = source["isSystem"];
	        this.room = source["room"];
	    }
	}
	export class DifficultyResult {
	    label: string;
	    confidence: number;
	    scores: Record<string, number>;
	
	    static createFrom(source: any = {}) {
	        return new DifficultyResult(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.label = source["label"];
	        this.confidence = source["confidence"];
	        this.scores = source["scores"];
	    }
	}
	export class DiscoveredNode {
	    id: string;
	    displayName: string;
	    role: string;
	    workspaceName: string;
	    ipAddress: string;
	    port: number;
	    lastSeen: number;
	
	    static createFrom(source: any = {}) {
	        return new DiscoveredNode(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.displayName = source["displayName"];
	        this.role = source["role"];
	        this.workspaceName = source["workspaceName"];
	        this.ipAddress = source["ipAddress"];
	        this.port = source["port"];
	        this.lastSeen = source["lastSeen"];
	    }
	}
	export class FileMeta {
	    name: string;
	    size: number;
	    path: string;
	    lastEdited: string;
	    type: string;
	
	    static createFrom(source: any = {}) {
	        return new FileMeta(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.name = source["name"];
	        this.size = source["size"];
	        this.path = source["path"];
	        this.lastEdited = source["lastEdited"];
	        this.type = source["type"];
	    }
	}
	export class FileNode {
	    name: string;
	    path: string;
	    isDir: boolean;
	    size: number;
	    children?: FileNode[];
	
	    static createFrom(source: any = {}) {
	        return new FileNode(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.name = source["name"];
	        this.path = source["path"];
	        this.isDir = source["isDir"];
	        this.size = source["size"];
	        this.children = this.convertValues(source["children"], FileNode);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class SystemUsage {
	    cpu: number;
	    ram: number;
	    mesh: number;
	    uptime: string;
	
	    static createFrom(source: any = {}) {
	        return new SystemUsage(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.cpu = source["cpu"];
	        this.ram = source["ram"];
	        this.mesh = source["mesh"];
	        this.uptime = source["uptime"];
	    }
	}
	export class RecentDocument {
	    name: string;
	    project: string;
	    lastEdited: string;
	    size: string;
	
	    static createFrom(source: any = {}) {
	        return new RecentDocument(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.name = source["name"];
	        this.project = source["project"];
	        this.lastEdited = source["lastEdited"];
	        this.size = source["size"];
	    }
	}
	export class GlobalStats {
	    totalWorkspaces: number;
	    assignedTasks: number;
	    localPeers: number;
	    recentDocs: RecentDocument[];
	    usage: SystemUsage;
	
	    static createFrom(source: any = {}) {
	        return new GlobalStats(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.totalWorkspaces = source["totalWorkspaces"];
	        this.assignedTasks = source["assignedTasks"];
	        this.localPeers = source["localPeers"];
	        this.recentDocs = this.convertValues(source["recentDocs"], RecentDocument);
	        this.usage = this.convertValues(source["usage"], SystemUsage);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class Peer {
	    id: string;
	    name: string;
	    role: string;
	
	    static createFrom(source: any = {}) {
	        return new Peer(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.name = source["name"];
	        this.role = source["role"];
	    }
	}
	export class ProjectTask {
	    id: string;
	    title: string;
	    description: string;
	    assigneeId: string;
	    status: string;
	    requiredFiles: string[];
	
	    static createFrom(source: any = {}) {
	        return new ProjectTask(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.title = source["title"];
	        this.description = source["description"];
	        this.assigneeId = source["assigneeId"];
	        this.status = source["status"];
	        this.requiredFiles = source["requiredFiles"];
	    }
	}
	export class Project {
	    name: string;
	    description: string;
	    leadId: string;
	    memberIds: string[];
	    tasks: ProjectTask[];
	    logs: ActivityLog[];
	    progress: number;
	    lastSynced: string;
	
	    static createFrom(source: any = {}) {
	        return new Project(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.name = source["name"];
	        this.description = source["description"];
	        this.leadId = source["leadId"];
	        this.memberIds = source["memberIds"];
	        this.tasks = this.convertValues(source["tasks"], ProjectTask);
	        this.logs = this.convertValues(source["logs"], ActivityLog);
	        this.progress = source["progress"];
	        this.lastSynced = source["lastSynced"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	
	
	export class SentimentResult {
	    label: string;
	    confidence: number;
	    scores: Record<string, number>;
	
	    static createFrom(source: any = {}) {
	        return new SentimentResult(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.label = source["label"];
	        this.confidence = source["confidence"];
	        this.scores = source["scores"];
	    }
	}
	export class SubTask {
	    title: string;
	    isCompleted: boolean;
	
	    static createFrom(source: any = {}) {
	        return new SubTask(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.title = source["title"];
	        this.isCompleted = source["isCompleted"];
	    }
	}
	export class SyncPayload {
	    type: string;
	    sender: string;
	    project?: string;
	    data: any;
	    timestamp: number;
	
	    static createFrom(source: any = {}) {
	        return new SyncPayload(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.type = source["type"];
	        this.sender = source["sender"];
	        this.project = source["project"];
	        this.data = source["data"];
	        this.timestamp = source["timestamp"];
	    }
	}
	
	export class TagResult {
	    tags: string[];
	    scores: Record<string, number>;
	
	    static createFrom(source: any = {}) {
	        return new TagResult(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.tags = source["tags"];
	        this.scores = source["scores"];
	    }
	}
	export class Task {
	    id: string;
	    title: string;
	    description: string;
	    assignee: Peer;
	    difficulty: string;
	    status: string;
	    subTasks: SubTask[];
	    requiredFiles: string[];
	
	    static createFrom(source: any = {}) {
	        return new Task(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.title = source["title"];
	        this.description = source["description"];
	        this.assignee = this.convertValues(source["assignee"], Peer);
	        this.difficulty = source["difficulty"];
	        this.status = source["status"];
	        this.subTasks = this.convertValues(source["subTasks"], SubTask);
	        this.requiredFiles = source["requiredFiles"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class TaskJSON {
	    tasks: ProjectTask[];
	
	    static createFrom(source: any = {}) {
	        return new TaskJSON(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.tasks = this.convertValues(source["tasks"], ProjectTask);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class TeamHealthResult {
	    results: BatchSentimentItem[];
	    summary: Record<string, number>;
	
	    static createFrom(source: any = {}) {
	        return new TeamHealthResult(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.results = this.convertValues(source["results"], BatchSentimentItem);
	        this.summary = source["summary"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class UserProfile {
	    fullName: string;
	    displayName: string;
	    role: string;
	    workspaceName: string;
	    alias: string;
	    password: string;
	    port: number;
	
	    static createFrom(source: any = {}) {
	        return new UserProfile(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.fullName = source["fullName"];
	        this.displayName = source["displayName"];
	        this.role = source["role"];
	        this.workspaceName = source["workspaceName"];
	        this.alias = source["alias"];
	        this.password = source["password"];
	        this.port = source["port"];
	    }
	}

}

