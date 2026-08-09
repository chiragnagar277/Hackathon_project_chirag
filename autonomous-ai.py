
import os

# Define the complete project structure
base = "/mnt/agents/output/autonomous-ai-creator"

# Clean and recreate
import shutil
if os.path.exists(base):
    shutil.rmtree(base)

# Create all directories
dirs = [
    "apps/web/app/(auth)/login",
    "apps/web/app/(auth)/register",
    "apps/web/app/(dashboard)",
    "apps/web/app/(dashboard)/projects/[id]",
    "apps/web/app/api/auth/[...nextauth]",
    "apps/web/components/layout",
    "apps/web/components/project",
    "apps/web/components/workspace",
    "apps/web/components/tasks",
    "apps/web/components/agents",
    "apps/web/components/logs",
    "apps/web/components/files",
    "apps/web/components/memory",
    "apps/web/hooks",
    "apps/web/lib",
    "apps/web/stores",
    "apps/web/types",
    "apps/api/src/config",
    "apps/api/src/server/plugins",
    "apps/api/src/server/routes",
    "apps/api/src/core/engine",
    "apps/api/src/core/agents",
    "apps/api/src/core/tools",
    "apps/api/src/core/memory",
    "apps/api/src/core/error",
    "apps/api/src/services",
    "apps/api/src/llm",
    "apps/api/src/types",
    "apps/api/src/utils",
    "apps/api/prisma/migrations",
    "packages/shared/types",
    "packages/shared/utils",
    "infrastructure/nginx",
    "infrastructure/scripts",
    "docs",
    "projects"  # For generated project files
]

for d in dirs:
    os.makedirs(f"{base}/{d}", exist_ok=True)

print(f"Created {len(dirs)} directories")

# ROOT FILES
files = {}

files["package.json"] = '''{
  "name": "autonomous-ai-creator",
  "private": true,
  "version": "1.0.0",
  "description": "Autonomous AI Creator Platform - An agentic AI workspace",
  "scripts": {
    "build": "turbo run build",
    "dev": "turbo run dev --parallel",
    "lint": "turbo run lint",
    "db:generate": "cd apps/api && npx prisma generate",
    "db:migrate": "cd apps/api && npx prisma migrate dev",
    "db:studio": "cd apps/api && npx prisma studio",
    "db:seed": "cd apps/api && npx tsx scripts/seed.ts",
    "db:push": "cd apps/api && npx prisma db push",
    "setup": "npm install && npm run db:generate && npm run db:push"
  },
  "devDependencies": {
    "turbo": "^2.0.0"
  },
  "workspaces": [
    "apps/*",
    "packages/*"
  ]
}'''

files["turbo.json"] = '''{
  "$schema": "https://turbo.build/schema.json",
  "globalDependencies": ["**/.env.*local"],
  "pipeline": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": [".next/**", "!.next/cache/**", "dist/**"]
    },
    "dev": {
      "cache": false,
      "persistent": true
    },
    "lint": {
      "cache": false
    }
  }
}'''

files[".env.example"] = '''# ============================================
# Autonomous AI Creator - Environment Variables
# ============================================

# Database
DATABASE_URL="postgresql://postgres:password@localhost:5432/autonomous_ai?schema=public"

# Redis
REDIS_URL="redis://localhost:6379"

# Authentication
NEXTAUTH_SECRET="change-this-to-a-random-string-at-least-32-chars"
NEXTAUTH_URL="http://localhost:3000"

# OAuth (optional)
GOOGLE_CLIENT_ID=""
GOOGLE_CLIENT_SECRET=""
GITHUB_CLIENT_ID=""
GITHUB_CLIENT_SECRET=""

# AI Providers (at least one required)
OPENAI_API_KEY="sk-your-openai-key"
ANTHROPIC_API_KEY="sk-ant-your-anthropic-key"

# App Config
NODE_ENV="development"
API_PORT=4000
WEB_PORT=3000
MAX_EXECUTION_TIME=300000
DEFAULT_EXECUTION_MODE="AUTO"
'''

files[".gitignore"] = '''# Dependencies
node_modules/
.pnp
.pnp.js

# Build outputs
.next/
out/
dist/
build/
*.tsbuildinfo

# Environment
.env
.env.local
.env.*.local

# Database
*.db
*.db-journal

# Logs
logs/
*.log
npm-debug.log*

# IDE
.vscode/
.idea/
*.swp
*.swo

# OS
.DS_Store
Thumbs.db

# Prisma
apps/api/prisma/migrations/*/migration.sql

# Generated projects
projects/*/
!projects/.gitkeep
'''

files["docker-compose.yml"] = '''version: '3.8'

services:
  postgres:
    image: postgres:16-alpine
    container_name: aac-postgres
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: password
      POSTGRES_DB: autonomous_ai
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 5s
      timeout: 5s
      retries: 5

  redis:
    image: redis:7-alpine
    container_name: aac-redis
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data
    command: redis-server --appendonly yes

  api:
    build:
      context: .
      dockerfile: apps/api/Dockerfile
    container_name: aac-api
    ports:
      - "4000:4000"
    environment:
      - DATABASE_URL=postgresql://postgres:password@postgres:5432/autonomous_ai?schema=public
      - REDIS_URL=redis://redis:6379
      - NODE_ENV=production
      - OPENAI_API_KEY=${OPENAI_API_KEY}
    depends_on:
      postgres:
        condition: service_healthy
      redis:
        condition: service_started
    volumes:
      - project_files:/app/projects

  web:
    build:
      context: .
      dockerfile: apps/web/Dockerfile
    container_name: aac-web
    ports:
      - "3000:3000"
    environment:
      - NEXT_PUBLIC_API_URL=http://localhost:4000
      - NEXTAUTH_URL=http://localhost:3000
    depends_on:
      - api

volumes:
  postgres_data:
  redis_data:
  project_files:
'''

files["README.md"] = '''# Autonomous AI Creator

An autonomous AI agent platform where users provide high-level goals and the system independently plans, executes, tests, evaluates, and iterates until completion.

## Quick Start

### Prerequisites
- Node.js 20+
- Docker & Docker Compose
- OpenAI API Key

### Setup (5 minutes)

```bash
# 1. Copy environment file
cp .env.example .env
# Edit .env and add your OPENAI_API_KEY

# 2. Start database and cache
docker-compose up -d postgres redis

# 3. Install dependencies and setup database
npm run setup

# 4. Start development servers
npm run dev
```

The app will be available at:
- **Frontend**: http://localhost:3000
- **API**: http://localhost:4000

## Architecture

- **Frontend**: Next.js 14 + TypeScript + Tailwind CSS + Zustand
- **Backend**: Fastify + TypeScript + Prisma + BullMQ
- **Database**: PostgreSQL 16 + Redis 7
- **AI**: OpenAI GPT-4o / Claude 3.5 Sonnet via Vercel AI SDK

## Features

- Autonomous execution engine with state machine
- 10 specialized AI agents (Planner, Coder, Tester, Debugger, etc.)
- Real-time task execution with SSE streaming
- File versioning and project artifact management
- Activity logging and error recovery
- Dark-themed professional workspace UI

## License

MIT
'''

for name, content in files.items():
    with open(f"{base}/{name}", "w") as f:
        f.write(content)

print("Root files created")

# BACKEND PACKAGE.JSON & CONFIG
backend_files = {}

backend_files["apps/api/package.json"] = '''{
  "name": "@aac/api",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "dev": "tsx watch src/server/index.ts",
    "build": "tsc",
    "start": "node dist/server/index.js",
    "lint": "eslint src --ext .ts"
  },
  "dependencies": {
    "@prisma/client": "^5.10.0",
    "@fastify/cors": "^9.0.0",
    "@fastify/helmet": "^11.0.0",
    "@fastify/rate-limit": "^9.0.0",
    "bullmq": "^5.0.0",
    "dotenv": "^16.4.0",
    "fastify": "^4.26.0",
    "ioredis": "^5.3.0",
    "openai": "^4.28.0",
    "@anthropic-ai/sdk": "^0.17.0",
    "pino": "^8.19.0",
    "pino-pretty": "^10.3.0",
    "zod": "^3.22.0",
    "bcryptjs": "^2.4.3",
    "jsonwebtoken": "^9.0.2"
  },
  "devDependencies": {
    "@types/bcryptjs": "^2.4.6",
    "@types/jsonwebtoken": "^9.0.5",
    "@types/node": "^20.0.0",
    "prisma": "^5.10.0",
    "tsx": "^4.7.0",
    "typescript": "^5.3.0"
  }
}'''

backend_files["apps/api/tsconfig.json"] = '''{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "esModuleInterop": true,
    "strict": true,
    "skipLibCheck": true,
    "outDir": "./dist",
    "rootDir": "./src",
    "resolveJsonModule": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}'''

backend_files["apps/api/Dockerfile"] = '''FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
COPY apps/api/package*.json ./apps/api/
RUN npm install

COPY apps/api/prisma ./apps/api/prisma
RUN npx prisma generate

COPY apps/api ./apps/api
RUN npm run build --workspace=apps/api

EXPOSE 4000

CMD ["node", "apps/api/dist/server/index.js"]
'''

for path, content in backend_files.items():
    with open(f"{base}/{path}", "w") as f:
        f.write(content)

print("Backend config files created")

# PRISMA SCHEMA
prisma_schema = '''generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

// ─── CORE IDENTITY ───

model User {
  id            String    @id @default(cuid())
  email         String    @unique
  name          String?
  avatar        String?
  role          UserRole  @default(USER)
  preferences   Json?
  projects      Project[]
  apiKeys       ApiKey[]
  sessions      Session[]
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt
}

model Session {
  id           String   @id @default(cuid())
  userId       String
  user         User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  token        String   @unique
  expiresAt    DateTime
  createdAt    DateTime @default(now())
}

model ApiKey {
  id        String   @id @default(cuid())
  userId    String
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  provider  String
  keyHash   String
  isActive  Boolean  @default(true)
  createdAt DateTime @default(now())
}

// ─── PROJECT ───

model Project {
  id              String        @id @default(cuid())
  name            String
  description     String?
  status          ProjectStatus @default(DRAFT)
  executionMode   ExecutionMode @default(AUTO)
  config          Json?
  progress        Int           @default(0)
  startedAt       DateTime?
  completedAt     DateTime?
  userId          String
  user            User          @relation(fields: [userId], references: [id], onDelete: Cascade)
  plan            Plan?
  tasks           Task[]
  files           File[]
  memories        Memory[]
  agentRuns       AgentRun[]
  activityLogs    ActivityLog[]
  approvals       Approval[]
  createdAt       DateTime      @default(now())
  updatedAt       DateTime      @updatedAt
}

model Plan {
  id            String   @id @default(cuid())
  projectId     String   @unique
  project       Project  @relation(fields: [projectId], references: [id], onDelete: Cascade)
  goal          String
  requirements  Json
  taskGraph     Json
  estimatedTime Int?
  rawResponse   String?  @db.Text
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt
}

// ─── TASKS ───

model Task {
  id              String      @id @default(cuid())
  projectId       String
  project         Project     @relation(fields: [projectId], references: [id], onDelete: Cascade)
  taskId          String
  title           String
  description     String      @db.Text
  type            TaskType
  status          TaskStatus  @default(PENDING)
  priority        Priority    @default(MEDIUM)
  dependencies    String[]    @default([])
  assignedAgent   AgentType?
  input           Json?
  expectedOutput  Json?
  result          Json?
  errorInfo       Json?
  retryCount      Int         @default(0)
  maxRetries      Int         @default(3)
  startedAt       DateTime?
  completedAt     DateTime?
  duration        Int?
  agentRuns       AgentRun[]
  toolCalls       ToolCall[]
  createdAt       DateTime    @default(now())
  updatedAt       DateTime    @updatedAt

  @@index([projectId, status])
  @@index([projectId, assignedAgent])
}

// ─── AGENTS ───

model AgentRun {
  id            String      @id @default(cuid())
  projectId     String
  project       Project     @relation(fields: [projectId], references: [id], onDelete: Cascade)
  taskId        String
  task          Task        @relation(fields: [taskId], references: [id], onDelete: Cascade)
  agentType     AgentType
  agentVersion  String      @default("1.0.0")
  status        RunStatus   @default(RUNNING)
  input         Json
  output        Json?
  reasoning     String?     @db.Text
  model         String?
  tokensUsed    Int?
  cost          Float?
  latency       Int?
  error         Json?
  toolCalls     ToolCall[]
  startedAt     DateTime    @default(now())
  completedAt   DateTime?

  @@index([projectId, agentType])
  @@index([taskId])
}

// ─── TOOLS ───

model ToolCall {
  id            String      @id @default(cuid())
  projectId     String
  taskId        String
  task          Task        @relation(fields: [taskId], references: [id], onDelete: Cascade)
  agentRunId    String?
  agentRun      AgentRun?   @relation(fields: [agentRunId], references: [id], onDelete: Cascade)
  toolName      String
  toolVersion   String      @default("1.0.0")
  input         Json
  output        Json?
  status        ToolStatus  @default(RUNNING)
  executionTime Int?
  error         Json?
  createdAt     DateTime    @default(now())

  @@index([projectId, toolName])
  @@index([taskId])
}

// ─── MEMORY ───

model Memory {
  id            String      @id @default(cuid())
  projectId     String
  project       Project     @relation(fields: [projectId], references: [id], onDelete: Cascade)
  type          MemoryType
  category      String
  key           String
  value         String      @db.Text
  source        String?
  importance    Int         @default(5)
  accessCount   Int         @default(0)
  lastAccessed  DateTime?
  expiresAt     DateTime?
  createdAt     DateTime    @default(now())

  @@index([projectId, type])
  @@index([projectId, category])
}

// ─── FILES ───

model File {
  id              String      @id @default(cuid())
  projectId       String
  project         Project     @relation(fields: [projectId], references: [id], onDelete: Cascade)
  path            String
  name            String
  extension       String
  content         String      @db.Text
  size            Int
  mimeType        String
  version         Int         @default(1)
  isLatest        Boolean     @default(true)
  previousVersion String?
  createdBy       AgentType?
  changeSummary   String?
  createdAt       DateTime    @default(now())
  updatedAt       DateTime    @updatedAt

  @@unique([projectId, path, version])
  @@index([projectId, path])
}

// ─── LOGS ───

model ActivityLog {
  id          String      @id @default(cuid())
  projectId   String
  project     Project     @relation(fields: [projectId], references: [id], onDelete: Cascade)
  type        LogType
  level       LogLevel    @default(INFO)
  message     String
  details     Json?
  agentType   AgentType?
  taskId      String?
  toolName    String?
  icon        String?
  color       String?
  timestamp   DateTime    @default(now())

  @@index([projectId, timestamp])
  @@index([projectId, type])
}

// ─── APPROVALS ───

model Approval {
  id              String          @id @default(cuid())
  projectId       String
  project         Project         @relation(fields: [projectId], references: [id], onDelete: Cascade)
  taskId          String?
  action          String
  description     String          @db.Text
  payload         Json
  status          ApprovalStatus  @default(PENDING)
  resolvedBy      String?
  resolvedAt      DateTime?
  resolutionNote  String?
  createdAt       DateTime        @default(now())

  @@index([projectId, status])
}

// ─── SETTINGS ───

model SystemSetting {
  id          String      @id @default(cuid())
  key         String      @unique
  value       Json
  description String?
  updatedAt   DateTime    @updatedAt
}

// ─── ENUMS ───

enum UserRole { USER ADMIN }
enum ProjectStatus { DRAFT PLANNING RUNNING PAUSED COMPLETED FAILED CANCELLED }
enum ExecutionMode { AUTO SUPERVISED MANUAL }
enum TaskType { ANALYSIS RESEARCH PLANNING CODING DESIGN TESTING DEBUGGING REVIEW OPTIMIZATION FINALIZATION }
enum TaskStatus { PENDING WAITING RUNNING COMPLETED FAILED NEEDS_APPROVAL CANCELLED SKIPPED }
enum Priority { LOW MEDIUM HIGH CRITICAL }
enum AgentType { PLANNER RESEARCHER CREATOR CODER DESIGNER TESTER DEBUGGER REVIEWER OPTIMIZER FINALIZER ORCHESTRATOR }
enum RunStatus { RUNNING COMPLETED FAILED CANCELLED }
enum ToolStatus { RUNNING COMPLETED FAILED }
enum MemoryType { SHORT_TERM PROJECT LONG_TERM }
enum LogType { GOAL_ANALYZED PLAN_GENERATED TASK_STARTED TASK_COMPLETED TASK_FAILED AGENT_ASSIGNED TOOL_CALLED TOOL_COMPLETED ERROR_DETECTED ERROR_FIXED APPROVAL_REQUESTED APPROVAL_GRANTED APPROVAL_REJECTED FILE_CREATED FILE_MODIFIED FILE_DELETED MEMORY_STORED MEMORY_RETRIEVED VALIDATION_PASSED VALIDATION_FAILED PROJECT_COMPLETED PROJECT_CANCELLED }
enum LogLevel { DEBUG INFO WARN ERROR SUCCESS }
enum ApprovalStatus { PENDING APPROVED REJECTED EXPIRED }
'''

with open(f"{base}/apps/api/prisma/schema.prisma", "w") as f:
    f.write(prisma_schema)

print("Prisma schema created")

# Backend config files
config_files = {}

config_files["apps/api/src/config/database.ts"] = '''import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient | undefined };

export const prisma = globalForPrisma.prisma ?? new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
});

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;
'''

config_files["apps/api/src/config/redis.ts"] = '''import Redis from 'ioredis';

export const redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');
export const pubsub = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');

redis.on('error', (err) => console.error('Redis error:', err));
redis.on('connect', () => console.log('Redis connected'));
'''

config_files["apps/api/src/config/logger.ts"] = '''import pino from 'pino';

export const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  transport: process.env.NODE_ENV === 'development'
    ? { target: 'pino-pretty', options: { colorize: true } }
    : undefined,
});
'''

config_files["apps/api/src/config/env.ts"] = '''import { z } from 'zod';

const envSchema = z.object({
  DATABASE_URL: z.string().min(1),
  REDIS_URL: z.string().default('redis://localhost:6379'),
  OPENAI_API_KEY: z.string().min(1),
  ANTHROPIC_API_KEY: z.string().optional(),
  NEXTAUTH_SECRET: z.string().min(1),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  API_PORT: z.string().default('4000'),
  MAX_EXECUTION_TIME: z.string().default('300000'),
});

export const env = envSchema.parse(process.env);
'''

config_files["apps/api/src/types/index.ts"] = '''export interface AgentContext {
  project: any;
  task: any;
  state: ProjectState;
  executionMode: string;
}

export interface AgentResult {
  status: 'SUCCESS' | 'FAILED' | 'NEEDS_CLARIFICATION' | 'NEEDS_APPROVAL';
  output?: any;
  error?: { message: string; recoverable: boolean; details?: any };
  ambiguities?: string[];
}

export interface ProjectState {
  project: any;
  plan: any;
  tasks: Map<string, any>;
  memories: any[];
}

export interface ToolContext {
  taskId: string;
  callId: string;
  projectId: string;
}

export interface ExecutionSummary {
  projectId: string;
  status: 'COMPLETED' | 'FAILED';
  tasksCompleted: number;
  tasksFailed: number;
  filesGenerated: number;
  errorsEncountered: number;
  errorsFixed: number;
  totalDuration: number;
  quality: number;
}

export interface LLMMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface LLMResponse {
  content: string;
  usage?: { promptTokens: number; completionTokens: number; totalTokens: number };
  model: string;
}

export interface SSEEvent {
  type: string;
  data: any;
  timestamp: string;
}
'''

for path, content in config_files.items():
    with open(f"{base}/{path}", "w") as f:
        f.write(content)

print("Backend config & types created")

# LLM Layer
llm_files = {}

llm_files["apps/api/src/llm/LLMClient.ts"] = '''import OpenAI from 'openai';
import Anthropic from '@anthropic-ai/sdk';
import { env } from '../config/env';
import { logger } from '../config/logger';
import type { LLMMessage, LLMResponse } from '../types';

export class LLMClient {
  private openai: OpenAI;
  private anthropic: Anthropic;
  private defaultModel = 'gpt-4o';

  constructor() {
    this.openai = new OpenAI({ apiKey: env.OPENAI_API_KEY });
    this.anthropic = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY || '' });
  }

  async generate(
    messages: LLMMessage[],
    options: { model?: string; temperature?: number; maxTokens?: number; jsonMode?: boolean } = {}
  ): Promise<LLMResponse> {
    const start = Date.now();
    const model = options.model || this.defaultModel;

    try {
      let content: string;
      let usage: any;

      if (model.startsWith('claude')) {
        const response = await this.anthropic.messages.create({
          model: model as any,
          max_tokens: options.maxTokens || 4096,
          temperature: options.temperature ?? 0.7,
          system: messages.find(m => m.role === 'system')?.content,
          messages: messages.filter(m => m.role !== 'system').map(m => ({ role: m.role as any, content: m.content })),
        });
        content = response.content[0]?.type === 'text' ? response.content[0].text : '';
        usage = response.usage;
      } else {
        const response = await this.openai.chat.completions.create({
          model: model as any,
          messages: messages.map(m => ({ role: m.role, content: m.content })),
          temperature: options.temperature ?? 0.7,
          max_tokens: options.maxTokens || 4096,
          response_format: options.jsonMode ? { type: 'json_object' } : undefined,
        });
        content = response.choices[0]?.message?.content || '';
        usage = response.usage;
      }

      logger.info({ model, latency: Date.now() - start, tokens: usage?.total_tokens }, 'LLM call completed');
      return { content, usage: usage ? { promptTokens: usage.prompt_tokens || 0, completionTokens: usage.completion_tokens || 0, totalTokens: usage.total_tokens || 0 } : undefined, model };
    } catch (error: any) {
      logger.error({ error: error.message, model }, 'LLM call failed');
      throw error;
    }
  }

  async stream(messages: LLMMessage[], onChunk: (chunk: string) => void, options: { model?: string; temperature?: number } = {}): Promise<LLMResponse> {
    const model = options.model || this.defaultModel;
    const start = Date.now();
    let fullContent = '';

    try {
      const stream = await this.openai.chat.completions.create({
        model: model as any,
        messages: messages.map(m => ({ role: m.role, content: m.content })),
        temperature: options.temperature ?? 0.7,
        stream: true,
      });

      for await (const chunk of stream) {
        const content = chunk.choices[0]?.delta?.content || '';
        fullContent += content;
        onChunk(content);
      }

      logger.info({ model, latency: Date.now() - start }, 'LLM stream completed');
      return { content: fullContent, model };
    } catch (error: any) {
      logger.error({ error: error.message, model }, 'LLM stream failed');
      throw error;
    }
  }
}
'''

llm_files["apps/api/src/llm/PromptBuilder.ts"] = '''import { AgentType } from '@prisma/client';

export class PromptBuilder {
  static getSystemPrompt(agentType: AgentType): string {
    const prompts: Record<AgentType, string> = {
      [AgentType.PLANNER]: `You are a Planner Agent. Analyze user goals, extract requirements, and create detailed execution plans. Break down complex goals into atomic, actionable tasks with clear dependencies. Always respond with structured JSON.`,
      [AgentType.CODER]: `You are a Coder Agent. Write production-quality code following best practices, modern patterns, and ensuring completeness. Generate files with proper structure, imports, and error handling. Always respond with structured JSON containing file paths and contents.`,
      [AgentType.TESTER]: `You are a Tester Agent. Validate code quality and correctness. Check for syntax errors, logical issues, missing imports, and requirement compliance. Always respond with structured JSON listing any issues found.`,
      [AgentType.DEBUGGER]: `You are a Debugger Agent. Analyze errors and generate fixes. Identify root causes, propose minimal targeted fixes, and validate your solutions. Always respond with structured JSON containing the fix description and modified files.`,
      [AgentType.REVIEWER]: `You are a Reviewer Agent. Perform final quality checks. Compare deliverables against original requirements, check completeness, and assign quality scores. Always respond with structured JSON containing review results.`,
      [AgentType.RESEARCHER]: `You are a Research Agent. Gather relevant information, search for best practices, examples, and documentation. Always respond with structured JSON containing findings.`,
      [AgentType.CREATOR]: `You are a Creator Agent. Generate content, designs, and documents. Produce high-quality creative output. Always respond with structured JSON.`,
      [AgentType.DESIGNER]: `You are a Design Agent. Create UI/UX specifications, design systems, component structures, and styling guidelines. Always respond with structured JSON.`,
      [AgentType.OPTIMIZER]: `You are an Optimizer Agent. Improve performance, quality, and maintainability. Identify bottlenecks and suggest improvements. Always respond with structured JSON.`,
      [AgentType.FINALIZER]: `You are a Finalizer Agent. Package and present results. Create summaries, README files, and final deliverables. Always respond with structured JSON.`,
      [AgentType.ORCHESTRATOR]: `You are the Orchestrator. Manage execution flow, coordinate between agents, handle state transitions, and ensure smooth operation.`,
    };
    return prompts[agentType] || prompts[AgentType.ORCHESTRATOR];
  }

  static buildPlanPrompt(goal: string, config?: any): string {
    return `Analyze the following goal and create a detailed execution plan:

GOAL: "${goal}"

${config ? `Configuration: ${JSON.stringify(config)}` : ''}

Create a plan with:
1. Refined goal statement
2. Requirements list (with priority)
3. Task breakdown (with dependencies)
4. Estimated time
5. Assigned agent types for each task

Respond with JSON in this format:
{
  "goal": "refined goal",
  "requirements": [{"id": "R1", "description": "...", "priority": "HIGH"}],
  "tasks": [
    {
      "taskId": "T-001",
      "title": "...",
      "description": "...",
      "type": "ANALYSIS|RESEARCH|PLANNING|CODING|DESIGN|TESTING|DEBUGGING|REVIEW|OPTIMIZATION|FINALIZATION",
      "priority": "LOW|MEDIUM|HIGH|CRITICAL",
      "dependencies": [],
      "assignedAgent": "PLANNER|CODER|TESTER|...",
      "expectedOutput": "..."
    }
  ],
  "estimatedTime": 30
}`;
  }
}
'''

for path, content in llm_files.items():
    with open(f"{base}/{path}", "w") as f:
        f.write(content)

print("LLM layer created")

# AGENT FILES - Base, Factory, Manager, and all 10 agents
agent_files = {}

agent_files["apps/api/src/core/agents/BaseAgent.ts"] = '''import { LLMClient } from '../../llm/LLMClient';
import { PromptBuilder } from '../../llm/PromptBuilder';
import { prisma } from '../../config/database';
import { logger } from '../../config/logger';
import type { AgentContext, AgentResult, LLMMessage } from '../../types';
import { AgentType, MemoryType, LogType, LogLevel } from '@prisma/client';

export interface AgentDependencies {
  llm: LLMClient;
}

export abstract class BaseAgent {
  readonly type: AgentType;
  readonly version: string = '1.0.0';
  protected llm: LLMClient;
  protected reasoning: string[] = [];

  constructor(deps: AgentDependencies) {
    this.llm = deps.llm;
  }

  abstract execute(context: AgentContext): Promise<AgentResult>;

  protected think(thought: string): void {
    const entry = `[${new Date().toISOString()}] ${thought}`;
    this.reasoning.push(entry);
    logger.info({ agent: this.type, thought }, 'Agent reasoning');
  }

  protected async logActivity(projectId: string, type: LogType, message: string, details?: any): Promise<void> {
    await prisma.activityLog.create({
      data: { projectId, type, level: LogLevel.INFO, message, details, agentType: this.type },
    });
  }

  protected async storeMemory(projectId: string, key: string, value: string, type: MemoryType): Promise<void> {
    await prisma.memory.create({
      data: {
        projectId, type,
        category: this.classifyCategory(key, value),
        key, value, source: this.type,
      },
    });
  }

  protected async recallMemory(projectId: string, query: string, limit: number = 5): Promise<any[]> {
    return prisma.memory.findMany({
      where: {
        projectId,
        OR: [
          { key: { contains: query, mode: 'insensitive' } },
          { value: { contains: query, mode: 'insensitive' } },
        ],
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }

  protected async callLLM(messages: LLMMessage[], options?: { temperature?: number; maxTokens?: number; jsonMode?: boolean }): Promise<string> {
    const response = await this.llm.generate(messages, { ...options, temperature: options?.temperature ?? 0.7 });
    return response.content;
  }

  protected parseJSON<T>(content: string): T {
    try {
      const jsonMatch = content.match(/```json\\s*([\\s\\S]*?)```/) || content.match(/```\\s*([\\s\\S]*?)```/);
      const jsonStr = jsonMatch ? jsonMatch[1].trim() : content.trim();
      return JSON.parse(jsonStr);
    } catch (error: any) {
      logger.error({ content, error: error.message }, 'Failed to parse JSON');
      throw new Error(`Invalid JSON response: ${error.message}`);
    }
  }

  private classifyCategory(key: string, value: string): string {
    if (key.includes('requirement') || value.includes('must') || value.includes('should')) return 'requirement';
    if (key.includes('decision') || value.includes('decided') || value.includes('chosen')) return 'decision';
    if (key.includes('arch') || value.includes('structure') || value.includes('pattern')) return 'architecture';
    if (key.includes('error') || value.includes('failed') || value.includes('fix')) return 'error';
    if (key.includes('prefer') || value.includes('like') || value.includes('want')) return 'preference';
    return 'general';
  }
}
'''

agent_files["apps/api/src/core/agents/AgentFactory.ts"] = '''import { LLMClient } from '../../llm/LLMClient';
import { BaseAgent, AgentDependencies } from './BaseAgent';
import { PlannerAgent } from './PlannerAgent';
import { CoderAgent } from './CoderAgent';
import { TesterAgent } from './TesterAgent';
import { DebuggerAgent } from './DebuggerAgent';
import { ReviewerAgent } from './ReviewerAgent';
import { ResearcherAgent } from './ResearcherAgent';
import { CreatorAgent } from './CreatorAgent';
import { DesignerAgent } from './DesignerAgent';
import { OptimizerAgent } from './OptimizerAgent';
import { FinalizerAgent } from './FinalizerAgent';
import { AgentType } from '@prisma/client';

export class AgentFactory {
  private static llm = new LLMClient();
  private static deps: AgentDependencies = { llm: AgentFactory.llm };
  private static agents: Map<AgentType, BaseAgent> = new Map();

  static create(type: AgentType): BaseAgent {
    if (AgentFactory.agents.has(type)) return AgentFactory.agents.get(type)!;
    const agent = AgentFactory.buildAgent(type);
    AgentFactory.agents.set(type, agent);
    return agent;
  }

  private static buildAgent(type: AgentType): BaseAgent {
    switch (type) {
      case AgentType.PLANNER: return new PlannerAgent(AgentFactory.deps);
      case AgentType.CODER: return new CoderAgent(AgentFactory.deps);
      case AgentType.TESTER: return new TesterAgent(AgentFactory.deps);
      case AgentType.DEBUGGER: return new DebuggerAgent(AgentFactory.deps);
      case AgentType.REVIEWER: return new ReviewerAgent(AgentFactory.deps);
      case AgentType.RESEARCHER: return new ResearcherAgent(AgentFactory.deps);
      case AgentType.CREATOR: return new CreatorAgent(AgentFactory.deps);
      case AgentType.DESIGNER: return new DesignerAgent(AgentFactory.deps);
      case AgentType.OPTIMIZER: return new OptimizerAgent(AgentFactory.deps);
      case AgentType.FINALIZER: return new FinalizerAgent(AgentFactory.deps);
      default: throw new Error(`Unknown agent type: ${type}`);
    }
  }

  static reset(): void { AgentFactory.agents.clear(); }
}
'''

agent_files["apps/api/src/core/agents/PlannerAgent.ts"] = '''import { BaseAgent } from './BaseAgent';
import { PromptBuilder } from '../../llm/PromptBuilder';
import { prisma } from '../../config/database';
import { logger } from '../../config/logger';
import type { AgentContext, AgentResult } from '../../types';
import { AgentType, MemoryType, LogType, TaskType, Priority } from '@prisma/client';

export class PlannerAgent extends BaseAgent {
  type = AgentType.PLANNER;

  async execute(ctx: AgentContext): Promise<AgentResult> {
    this.think(`Analyzing goal: "${ctx.project.description}"`);
    await this.logActivity(ctx.project.id, LogType.GOAL_ANALYZED, 'Goal analysis started');

    try {
      const prompt = PromptBuilder.buildPlanPrompt(ctx.project.description || '', ctx.project.config);
      const response = await this.callLLM([
        { role: 'system', content: PromptBuilder.getSystemPrompt(AgentType.PLANNER) },
        { role: 'user', content: prompt },
      ], { jsonMode: true, temperature: 0.5 });

      const plan = this.parseJSON<any>(response);
      this.think(`Generated plan with ${plan.tasks?.length || 0} tasks`);

      await prisma.plan.create({
        data: {
          projectId: ctx.project.id,
          goal: plan.goal || ctx.project.description || '',
          requirements: plan.requirements || [],
          taskGraph: { nodes: plan.tasks || [], edges: this.buildEdges(plan.tasks || []) },
          estimatedTime: plan.estimatedTime,
          rawResponse: response,
        },
      });

      const tasks = plan.tasks || [];
      for (let i = 0; i < tasks.length; i++) {
        const t = tasks[i];
        await prisma.task.create({
          data: {
            projectId: ctx.project.id,
            taskId: t.taskId || `T-${String(i + 1).padStart(3, '0')}`,
            title: t.title,
            description: t.description,
            type: t.type as TaskType,
            priority: (t.priority as Priority) || Priority.MEDIUM,
            dependencies: t.dependencies || [],
            assignedAgent: t.assignedAgent as AgentType,
            expectedOutput: t.expectedOutput ? { description: t.expectedOutput } : undefined,
            status: i === 0 ? 'PENDING' : 'WAITING',
          },
        });
      }

      await this.storeMemory(ctx.project.id, 'plan_goal', plan.goal, MemoryType.PROJECT);
      await this.storeMemory(ctx.project.id, 'plan_requirements', JSON.stringify(plan.requirements), MemoryType.PROJECT);

      await this.logActivity(ctx.project.id, LogType.PLAN_GENERATED, `Plan generated with ${tasks.length} tasks`, { taskCount: tasks.length, estimatedTime: plan.estimatedTime });
      await prisma.project.update({ where: { id: ctx.project.id }, data: { status: 'PLANNING', progress: 10 } });

      return { status: 'SUCCESS', output: { plan, taskCount: tasks.length } };
    } catch (error: any) {
      logger.error({ error: error.message, projectId: ctx.project.id }, 'Planner agent failed');
      return { status: 'FAILED', error: { message: error.message, recoverable: true } };
    }
  }

  private buildEdges(tasks: any[]): any[] {
    const edges: any[] = [];
    for (const task of tasks) {
      for (const dep of task.dependencies || []) {
        edges.push({ from: dep, to: task.taskId });
      }
    }
    return edges;
  }
}
'''

agent_files["apps/api/src/core/agents/CoderAgent.ts"] = '''import { BaseAgent } from './BaseAgent';
import { PromptBuilder } from '../../llm/PromptBuilder';
import { prisma } from '../../config/database';
import { logger } from '../../config/logger';
import type { AgentContext, AgentResult } from '../../types';
import { AgentType, MemoryType, LogType } from '@prisma/client';
import path from 'path';
import fs from 'fs/promises';

export class CoderAgent extends BaseAgent {
  type = AgentType.CODER;

  async execute(ctx: AgentContext): Promise<AgentResult> {
    this.think(`Starting coding task: ${ctx.task.title}`);
    await this.logActivity(ctx.project.id, LogType.TASK_STARTED, `Coding: ${ctx.task.title}`, { taskId: ctx.task.id });

    try {
      const existingFiles = await prisma.file.findMany({
        where: { projectId: ctx.project.id, isLatest: true },
        select: { path: true, content: true },
      });

      const memories = await this.recallMemory(ctx.project.id, ctx.task.description);
      const prompt = this.buildCodePrompt(ctx, existingFiles, memories);

      const response = await this.callLLM([
        { role: 'system', content: PromptBuilder.getSystemPrompt(AgentType.CODER) },
        { role: 'user', content: prompt },
      ], { jsonMode: true, temperature: 0.3 });

      const result = this.parseJSON<any>(response);
      const filesCreated: string[] = [];

      for (const file of result.files || []) {
        await this.writeFile(ctx.project.id, file.path, file.content);
        filesCreated.push(file.path);
        await prisma.activityLog.create({
          data: { projectId: ctx.project.id, type: LogType.FILE_CREATED, level: 'INFO', message: `Created file: ${file.path}`, agentType: AgentType.CODER, taskId: ctx.task.id },
        });
      }

      this.think(`Created ${filesCreated.length} files`);
      await this.logActivity(ctx.project.id, LogType.TASK_COMPLETED, `Coding completed: ${ctx.task.title}`, { taskId: ctx.task.id, filesCreated });

      return { status: 'SUCCESS', output: { filesCreated, summary: result.summary } };
    } catch (error: any) {
      logger.error({ error: error.message, taskId: ctx.task.id }, 'Coder agent failed');
      return { status: 'FAILED', error: { message: error.message, recoverable: true } };
    }
  }

  private buildCodePrompt(ctx: AgentContext, existingFiles: any[], memories: any[]): string {
    return `Task: ${ctx.task.title}
Description: ${ctx.task.description}

Existing Files:
${existingFiles.map(f => `- ${f.path}`).join('\\n') || 'None'}

Context:
${memories.map(m => `- ${m.key}: ${m.value}`).join('\\n') || 'None'}

Tech Stack: ${ctx.project.config?.techStack || 'Modern web stack (React, TypeScript, Tailwind)'}

Generate code files. Return JSON:
{
  "files": [{ "path": "relative/path", "content": "full content", "language": "typescript" }],
  "summary": "brief description"
}`;
  }

  private async writeFile(projectId: string, filePath: string, content: string): Promise<void> {
    const projectDir = path.join(process.cwd(), 'projects', projectId);
    const fullPath = path.join(projectDir, filePath);
    if (!fullPath.startsWith(projectDir)) throw new Error('Path traversal detected');

    await fs.mkdir(path.dirname(fullPath), { recursive: true });
    await fs.writeFile(fullPath, content, 'utf-8');

    await prisma.file.updateMany({ where: { projectId, path: filePath, isLatest: true }, data: { isLatest: false } });

    const latestVersion = await prisma.file.findFirst({
      where: { projectId, path: filePath },
      orderBy: { version: 'desc' },
    });

    await prisma.file.create({
      data: {
        projectId, path: filePath,
        name: path.basename(filePath),
        extension: path.extname(filePath),
        content, size: Buffer.byteLength(content),
        mimeType: this.getMimeType(filePath),
        version: (latestVersion?.version || 0) + 1,
        isLatest: true,
        previousVersion: latestVersion?.id,
        createdBy: AgentType.CODER,
      },
    });
  }

  private getMimeType(filePath: string): string {
    const ext = path.extname(filePath);
    const map: Record<string, string> = {
      '.ts': 'text/typescript', '.tsx': 'text/typescript-jsx',
      '.js': 'text/javascript', '.jsx': 'text/javascript-jsx',
      '.html': 'text/html', '.css': 'text/css',
      '.json': 'application/json', '.md': 'text/markdown',
    };
    return map[ext] || 'text/plain';
  }
}
'''

for path, content in agent_files.items():
    with open(f"{base}/{path}", "w") as f:
        f.write(content)

print("Base agent files created (4/12)")

# Remaining agents
remaining = {}

remaining["apps/api/src/core/agents/TesterAgent.ts"] = '''import { BaseAgent } from './BaseAgent';
import { PromptBuilder } from '../../llm/PromptBuilder';
import { prisma } from '../../config/database';
import { logger } from '../../config/logger';
import type { AgentContext, AgentResult } from '../../types';
import { AgentType, MemoryType, LogType } from '@prisma/client';

export class TesterAgent extends BaseAgent {
  type = AgentType.TESTER;

  async execute(ctx: AgentContext): Promise<AgentResult> {
    this.think(`Testing task: ${ctx.task.title}`);
    await this.logActivity(ctx.project.id, LogType.TASK_STARTED, `Testing: ${ctx.task.title}`, { taskId: ctx.task.id });

    try {
      const files = await prisma.file.findMany({ where: { projectId: ctx.project.id, isLatest: true } });
      const memories = await this.recallMemory(ctx.project.id, 'requirement');

      const prompt = `Validate code against requirements.

Task: ${ctx.task.title}
Description: ${ctx.task.description}

Files:
${files.map(f => `\\n--- ${f.path} ---\\n${f.content.substring(0, 2000)}`).join('\\n')}

Requirements:
${memories.map(m => `- ${m.value}`).join('\\n')}

Check syntax, imports, types, logic. Return JSON:
{ "valid": boolean, "issues": [{ "file": "path", "line": number, "severity": "error|warning", "message": "..." }], "summary": "..." }`;

      const response = await this.callLLM([
        { role: 'system', content: PromptBuilder.getSystemPrompt(AgentType.TESTER) },
        { role: 'user', content: prompt },
      ], { jsonMode: true, temperature: 0.2 });

      const result = this.parseJSON<any>(response);
      const issues = result.issues || [];

      if (issues.length > 0) {
        this.think(`Found ${issues.length} issues`);
        await this.storeMemory(ctx.project.id, `test_failure_${ctx.task.id}`, JSON.stringify(issues), MemoryType.PROJECT);
        await this.logActivity(ctx.project.id, LogType.VALIDATION_FAILED, `Found ${issues.length} issues`, { taskId: ctx.task.id, issues });
        return { status: 'FAILED', output: { issues, summary: result.summary }, error: { message: `${issues.length} issues found`, recoverable: true } };
      }

      this.think('All tests passed');
      await this.logActivity(ctx.project.id, LogType.VALIDATION_PASSED, `Validation passed: ${ctx.task.title}`, { taskId: ctx.task.id });
      return { status: 'SUCCESS', output: { valid: true, summary: result.summary } };
    } catch (error: any) {
      logger.error({ error: error.message, taskId: ctx.task.id }, 'Tester agent failed');
      return { status: 'FAILED', error: { message: error.message, recoverable: true } };
    }
  }
}
'''

remaining["apps/api/src/core/agents/DebuggerAgent.ts"] = '''import { BaseAgent } from './BaseAgent';
import { PromptBuilder } from '../../llm/PromptBuilder';
import { prisma } from '../../config/database';
import { logger } from '../../config/logger';
import type { AgentContext, AgentResult } from '../../types';
import { AgentType, MemoryType, LogType } from '@prisma/client';
import path from 'path';
import fs from 'fs/promises';

export class DebuggerAgent extends BaseAgent {
  type = AgentType.DEBUGGER;

  async execute(ctx: AgentContext): Promise<AgentResult> {
    this.think(`Debugging task: ${ctx.task.title}`);
    await this.logActivity(ctx.project.id, LogType.TASK_STARTED, `Debugging: ${ctx.task.title}`, { taskId: ctx.task.id });

    try {
      const errorInfo = ctx.task.errorInfo;
      const files = await prisma.file.findMany({ where: { projectId: ctx.project.id, isLatest: true } });
      const previousAttempts = await this.recallMemory(ctx.project.id, `error_${ctx.task.id}`);

      const prompt = `Fix the following error.

Task: ${ctx.task.title}
Error: ${JSON.stringify(errorInfo)}
Previous attempts: ${previousAttempts.map(m => `- ${m.value}`).join('\\n') || 'None'}
Files: ${files.map(f => `\\n--- ${f.path} ---\\n${f.content.substring(0, 3000)}`).join('\\n')}

Return JSON: { "cause": "...", "fixes": [{ "file": "path", "description": "...", "newContent": "..." }], "summary": "..." }`;

      const response = await this.callLLM([
        { role: 'system', content: PromptBuilder.getSystemPrompt(AgentType.DEBUGGER) },
        { role: 'user', content: prompt },
      ], { jsonMode: true, temperature: 0.3 });

      const result = this.parseJSON<any>(response);

      for (const fix of result.fixes || []) {
        await this.applyFix(ctx.project.id, fix.file, fix.newContent);
        await prisma.activityLog.create({
          data: { projectId: ctx.project.id, type: LogType.FILE_MODIFIED, level: 'INFO', message: `Fixed: ${fix.file}`, agentType: AgentType.DEBUGGER, taskId: ctx.task.id },
        });
      }

      await this.storeMemory(ctx.project.id, `fix_${ctx.task.id}`, JSON.stringify(result), MemoryType.PROJECT);
      await this.logActivity(ctx.project.id, LogType.ERROR_FIXED, `Fixed error in ${ctx.task.title}`, { taskId: ctx.task.id, cause: result.cause });

      return { status: 'SUCCESS', output: { fixesApplied: result.fixes?.length || 0, cause: result.cause } };
    } catch (error: any) {
      logger.error({ error: error.message, taskId: ctx.task.id }, 'Debugger agent failed');
      return { status: 'FAILED', error: { message: error.message, recoverable: true } };
    }
  }

  private async applyFix(projectId: string, filePath: string, content: string): Promise<void> {
    const projectDir = path.join(process.cwd(), 'projects', projectId);
    const fullPath = path.join(projectDir, filePath);
    if (!fullPath.startsWith(projectDir)) throw new Error('Path traversal detected');

    await fs.mkdir(path.dirname(fullPath), { recursive: true });
    await fs.writeFile(fullPath, content, 'utf-8');

    await prisma.file.updateMany({ where: { projectId, path: filePath, isLatest: true }, data: { isLatest: false } });

    const latestVersion = await prisma.file.findFirst({ where: { projectId, path: filePath }, orderBy: { version: 'desc' } });

    await prisma.file.create({
      data: {
        projectId, path: filePath,
        name: path.basename(filePath), extension: path.extname(filePath),
        content, size: Buffer.byteLength(content), mimeType: 'text/plain',
        version: (latestVersion?.version || 0) + 1, isLatest: true,
        previousVersion: latestVersion?.id, createdBy: AgentType.DEBUGGER,
        changeSummary: 'Auto-fix applied by debugger agent',
      },
    });
  }
}
'''

remaining["apps/api/src/core/agents/ReviewerAgent.ts"] = '''import { BaseAgent } from './BaseAgent';
import { PromptBuilder } from '../../llm/PromptBuilder';
import { prisma } from '../../config/database';
import { logger } from '../../config/logger';
import type { AgentContext, AgentResult } from '../../types';
import { AgentType, LogType } from '@prisma/client';

export class ReviewerAgent extends BaseAgent {
  type = AgentType.REVIEWER;

  async execute(ctx: AgentContext): Promise<AgentResult> {
    this.think(`Conducting final review for project: ${ctx.project.name}`);
    await this.logActivity(ctx.project.id, LogType.TASK_STARTED, 'Final review started');

    try {
      const originalGoal = ctx.project.description;
      const plan = await prisma.plan.findUnique({ where: { projectId: ctx.project.id } });
      const files = await prisma.file.findMany({ where: { projectId: ctx.project.id, isLatest: true } });
      const tasks = await prisma.task.findMany({ where: { projectId: ctx.project.id } });

      const prompt = `Conduct final quality review.

Original Goal: ${originalGoal}
Requirements: ${JSON.stringify(plan?.requirements || [])}
Files: ${files.map(f => `- ${f.path} (${f.size} bytes)`).join('\\n')}
Completed Tasks: ${tasks.filter(t => t.status === 'COMPLETED').map(t => `- ${t.title}`).join('\\n')}
Failed Tasks: ${tasks.filter(t => t.status === 'FAILED').map(t => `- ${t.title}`).join('\\n')}

Evaluate completeness, correctness, quality, security. Return JSON:
{ "passed": boolean, "score": number, "gaps": [], "strengths": [], "recommendations": [], "summary": "..." }`;

      const response = await this.callLLM([
        { role: 'system', content: PromptBuilder.getSystemPrompt(AgentType.REVIEWER) },
        { role: 'user', content: prompt },
      ], { jsonMode: true, temperature: 0.2 });

      const result = this.parseJSON<any>(response);

      if (!result.passed && result.gaps?.length > 0) {
        this.think(`Review failed with ${result.gaps.length} gaps`);
        await this.logActivity(ctx.project.id, LogType.VALIDATION_FAILED, `Review found ${result.gaps.length} gaps`, { gaps: result.gaps });
        return { status: 'FAILED', output: { score: result.score, gaps: result.gaps, summary: result.summary }, error: { message: 'Requirements not fully met', recoverable: true } };
      }

      this.think(`Review passed with score ${result.score}`);
      await this.logActivity(ctx.project.id, LogType.VALIDATION_PASSED, `Final review passed: ${result.score}/100`, { score: result.score });
      return { status: 'SUCCESS', output: { score: result.score, summary: result.summary, strengths: result.strengths } };
    } catch (error: any) {
      logger.error({ error: error.message, projectId: ctx.project.id }, 'Reviewer agent failed');
      return { status: 'FAILED', error: { message: error.message, recoverable: true } };
    }
  }
}
'''

remaining["apps/api/src/core/agents/ResearcherAgent.ts"] = '''import { BaseAgent } from './BaseAgent';
import { PromptBuilder } from '../../llm/PromptBuilder';
import type { AgentContext, AgentResult } from '../../types';
import { AgentType, MemoryType } from '@prisma/client';

export class ResearcherAgent extends BaseAgent {
  type = AgentType.RESEARCHER;
  async execute(ctx: AgentContext): Promise<AgentResult> {
    this.think(`Researching: ${ctx.task.title}`);
    const prompt = `Research: ${ctx.task.title}\\n${ctx.task.description}\\nProvide best practices, examples, pitfalls. Return JSON with findings array.`;
    const response = await this.callLLM([
      { role: 'system', content: PromptBuilder.getSystemPrompt(AgentType.RESEARCHER) },
      { role: 'user', content: prompt },
    ], { jsonMode: true });
    const result = this.parseJSON<any>(response);
    await this.storeMemory(ctx.project.id, `research_${ctx.task.id}`, JSON.stringify(result.findings), MemoryType.PROJECT);
    return { status: 'SUCCESS', output: result };
  }
}
'''

remaining["apps/api/src/core/agents/CreatorAgent.ts"] = '''import { BaseAgent } from './BaseAgent';
import { PromptBuilder } from '../../llm/PromptBuilder';
import type { AgentContext, AgentResult } from '../../types';
import { AgentType } from '@prisma/client';

export class CreatorAgent extends BaseAgent {
  type = AgentType.CREATOR;
  async execute(ctx: AgentContext): Promise<AgentResult> {
    this.think(`Creating content: ${ctx.task.title}`);
    const prompt = `Create content: ${ctx.task.title}\\n${ctx.task.description}\\nReturn JSON with content field.`;
    const response = await this.callLLM([
      { role: 'system', content: PromptBuilder.getSystemPrompt(AgentType.CREATOR) },
      { role: 'user', content: prompt },
    ], { jsonMode: true });
    return { status: 'SUCCESS', output: this.parseJSON<any>(response) };
  }
}
'''

remaining["apps/api/src/core/agents/DesignerAgent.ts"] = '''import { BaseAgent } from './BaseAgent';
import { PromptBuilder } from '../../llm/PromptBuilder';
import type { AgentContext, AgentResult } from '../../types';
import { AgentType } from '@prisma/client';

export class DesignerAgent extends BaseAgent {
  type = AgentType.DESIGNER;
  async execute(ctx: AgentContext): Promise<AgentResult> {
    this.think(`Designing: ${ctx.task.title}`);
    const prompt = `Create design specs: ${ctx.task.title}\\n${ctx.task.description}\\nStyle: ${ctx.project.config?.designStyle || 'modern, clean'}\\nReturn JSON.`;
    const response = await this.callLLM([
      { role: 'system', content: PromptBuilder.getSystemPrompt(AgentType.DESIGNER) },
      { role: 'user', content: prompt },
    ], { jsonMode: true });
    return { status: 'SUCCESS', output: this.parseJSON<any>(response) };
  }
}
'''

remaining["apps/api/src/core/agents/OptimizerAgent.ts"] = '''import { BaseAgent } from './BaseAgent';
import { PromptBuilder } from '../../llm/PromptBuilder';
import type { AgentContext, AgentResult } from '../../types';
import { AgentType } from '@prisma/client';

export class OptimizerAgent extends BaseAgent {
  type = AgentType.OPTIMIZER;
  async execute(ctx: AgentContext): Promise<AgentResult> {
    this.think(`Optimizing: ${ctx.task.title}`);
    const prompt = `Optimize: ${ctx.task.title}\\n${ctx.task.description}\\nIdentify improvements. Return JSON.`;
    const response = await this.callLLM([
      { role: 'system', content: PromptBuilder.getSystemPrompt(AgentType.OPTIMIZER) },
      { role: 'user', content: prompt },
    ], { jsonMode: true });
    return { status: 'SUCCESS', output: this.parseJSON<any>(response) };
  }
}
'''

remaining["apps/api/src/core/agents/FinalizerAgent.ts"] = '''import { BaseAgent } from './BaseAgent';
import { PromptBuilder } from '../../llm/PromptBuilder';
import { prisma } from '../../config/database';
import type { AgentContext, AgentResult } from '../../types';
import { AgentType, LogType } from '@prisma/client';
import path from 'path';
import fs from 'fs/promises';

export class FinalizerAgent extends BaseAgent {
  type = AgentType.FINALIZER;
  async execute(ctx: AgentContext): Promise<AgentResult> {
    this.think(`Finalizing project: ${ctx.project.name}`);
    const files = await prisma.file.findMany({ where: { projectId: ctx.project.id, isLatest: true } });
    const tasks = await prisma.task.findMany({ where: { projectId: ctx.project.id } });

    const prompt = `Create project summary and README.\\nProject: ${ctx.project.name}\\nGoal: ${ctx.project.description}\\nFiles: ${files.length}\\nCompleted: ${tasks.filter(t => t.status === 'COMPLETED').length}\\nFailed: ${tasks.filter(t => t.status === 'FAILED').length}\\nReturn JSON with readme content.`;

    const response = await this.callLLM([
      { role: 'system', content: PromptBuilder.getSystemPrompt(AgentType.FINALIZER) },
      { role: 'user', content: prompt },
    ], { jsonMode: true });

    const result = this.parseJSON<any>(response);
    if (result.readme) {
      const projectDir = path.join(process.cwd(), 'projects', ctx.project.id);
      await fs.mkdir(projectDir, { recursive: true });
      await fs.writeFile(path.join(projectDir, 'README.md'), result.readme, 'utf-8');
      await prisma.file.create({
        data: {
          projectId: ctx.project.id, path: 'README.md', name: 'README.md', extension: '.md',
          content: result.readme, size: Buffer.byteLength(result.readme), mimeType: 'text/markdown',
          version: 1, isLatest: true, createdBy: AgentType.FINALIZER,
        },
      });
    }

    await this.logActivity(ctx.project.id, LogType.PROJECT_COMPLETED, 'Project finalized and delivered');
    return { status: 'SUCCESS', output: { summary: result.summary, filesGenerated: files.length } };
  }
}
'''

for path, content in remaining.items():
    with open(f"{base}/{path}", "w") as f:
        f.write(content)

print("All 10 agent files created")

# AgentManager + Services
svc_files = {}

svc_files["apps/api/src/core/agents/AgentManager.ts"] = '''import { AgentFactory } from './AgentFactory';
import { prisma } from '../../config/database';
import { redis, pubsub } from '../../config/redis';
import { logger } from '../../config/logger';
import { SSEService } from '../../services/SSEService';
import { AgentType, TaskStatus, LogType, LogLevel } from '@prisma/client';
import type { AgentContext, AgentResult, ProjectState } from '../../types';
import { Queue, Worker } from 'bullmq';

export class AgentManager {
  private queue: Queue;
  private worker: Worker;
  private projectStates: Map<string, ProjectState> = new Map();
  private sse: SSEService;

  constructor() {
    this.queue = new Queue('agent-tasks', { connection: redis });
    this.sse = new SSEService();

    this.worker = new Worker('agent-tasks', async (job) => this.processJob(job.data), {
      connection: redis, concurrency: 3,
    });

    this.worker.on('completed', (job) => logger.info({ jobId: job.id, projectId: job.data.projectId }, 'Task completed'));
    this.worker.on('failed', (job, err) => logger.error({ jobId: job?.id, error: err.message }, 'Task failed'));
  }

  async startProject(projectId: string): Promise<void> {
    logger.info({ projectId }, 'Starting project execution');
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: { tasks: true, plan: true },
    });

    if (!project) throw new Error('Project not found');
    if (!project.plan) throw new Error('Project has no plan');

    const state: ProjectState = {
      project, plan: project.plan,
      tasks: new Map(project.tasks.map(t => [t.id, t])),
      memories: [],
    };
    this.projectStates.set(projectId, state);

    await prisma.project.update({ where: { id: projectId }, data: { status: 'RUNNING', startedAt: new Date() } });
    await this.sse.broadcast(projectId, 'project:status', { projectId, status: 'RUNNING', progress: 10 });

    const firstTasks = project.tasks.filter(t => t.dependencies.length === 0 && t.status === 'PENDING');
    for (const task of firstTasks) {
      await this.enqueueTask(projectId, task.id, task.assignedAgent || AgentType.CODER);
    }
  }

  async enqueueTask(projectId: string, taskId: string, agentType: AgentType): Promise<void> {
    await this.queue.add('execute-task', { projectId, taskId, agentType }, {
      jobId: `${projectId}-${taskId}`, attempts: 3, backoff: { type: 'exponential', delay: 5000 },
    });
    await prisma.task.update({ where: { id: taskId }, data: { status: 'RUNNING', startedAt: new Date() } });
    await this.sse.broadcast(projectId, 'task:updated', { taskId, status: 'RUNNING', agent: agentType, progress: 0 });
  }

  private async processJob(data: any): Promise<any> {
    const { projectId, taskId, agentType } = data;
    const state = this.projectStates.get(projectId);
    if (!state) throw new Error('Project state not found');

    const task = state.tasks.get(taskId);
    if (!task) throw new Error('Task not found');

    const agent = AgentFactory.create(agentType);
    const context: AgentContext = { project: state.project, task, state, executionMode: state.project.executionMode };

    const startTime = Date.now();
    let result: AgentResult;

    try {
      result = await agent.execute(context);
    } catch (error: any) {
      result = { status: 'FAILED', error: { message: error.message, recoverable: true } };
    }

    const duration = Math.floor((Date.now() - startTime) / 1000);

    await prisma.agentRun.create({
      data: {
        projectId, taskId, agentType,
        status: result.status === 'SUCCESS' ? 'COMPLETED' : 'FAILED',
        input: { task: task.title, description: task.description },
        output: result.output,
        reasoning: (agent as any).reasoning?.join('\\n') || '',
        latency: Date.now() - startTime,
        error: result.error,
      },
    });

    await this.handleTaskResult(projectId, taskId, result, duration);
    return result;
  }

  private async handleTaskResult(projectId: string, taskId: string, result: AgentResult, duration: number): Promise<void> {
    const state = this.projectStates.get(projectId)!;
    const task = state.tasks.get(taskId)!;

    if (result.status === 'SUCCESS') {
      await prisma.task.update({ where: { id: taskId }, data: { status: 'COMPLETED', completedAt: new Date(), duration, result: result.output } });
      await this.sse.broadcast(projectId, 'task:updated', { taskId, status: 'COMPLETED', agent: task.assignedAgent, progress: 100 });
      await this.scheduleNextTasks(projectId);
    } else if (result.status === 'FAILED') {
      if (result.error?.recoverable && task.retryCount < task.maxRetries) {
        await prisma.task.update({ where: { id: taskId }, data: { retryCount: { increment: 1 }, errorInfo: result.error } });
        await this.sse.broadcast(projectId, 'error:detected', { taskId, error: result.error.message, retryCount: task.retryCount + 1, maxRetries: task.maxRetries });
        await this.enqueueTask(projectId, taskId, AgentType.DEBUGGER);
      } else {
        await prisma.task.update({ where: { id: taskId }, data: { status: 'FAILED', completedAt: new Date(), duration, errorInfo: result.error } });
        await this.sse.broadcast(projectId, 'task:updated', { taskId, status: 'FAILED', agent: task.assignedAgent, progress: 0 });
        if (!result.error?.recoverable) { await this.haltProject(projectId, 'UNRECOVERABLE_ERROR'); return; }
        await this.scheduleNextTasks(projectId);
      }
    }
    await this.checkCompletion(projectId);
  }

  private async scheduleNextTasks(projectId: string): Promise<void> {
    const allTasks = await prisma.task.findMany({ where: { projectId } });
    const completedIds = new Set(allTasks.filter(t => t.status === 'COMPLETED').map(t => t.taskId));
    const nextTasks = allTasks.filter(t => (t.status === 'PENDING' || t.status === 'WAITING') && t.dependencies.every(depId => completedIds.has(depId)));
    for (const next of nextTasks) {
      if (next.status === 'PENDING' || next.status === 'WAITING') {
        await this.enqueueTask(projectId, next.id, next.assignedAgent || AgentType.CODER);
      }
    }
  }

  private async checkCompletion(projectId: string): Promise<void> {
    const tasks = await prisma.task.findMany({ where: { projectId } });
    const allCompleted = tasks.every(t => t.status === 'COMPLETED' || t.status === 'SKIPPED' || t.status === 'FAILED');
    const completedCount = tasks.filter(t => t.status === 'COMPLETED').length;
    const progress = Math.round((completedCount / tasks.length) * 100);

    await prisma.project.update({ where: { id: projectId }, data: { progress } });
    await this.sse.broadcast(projectId, 'project:status', { projectId, status: allCompleted ? 'RUNNING' : 'RUNNING', progress });

    if (allCompleted) {
      const reviewTask = tasks.find(t => t.type === 'REVIEW');
      if (!reviewTask) {
        const finalTask = await prisma.task.create({
          data: {
            projectId, taskId: 'T-REVIEW', title: 'Final Review',
            description: 'Review all deliverables against original requirements',
            type: 'REVIEW', priority: 'HIGH',
            dependencies: tasks.filter(t => t.status === 'COMPLETED').map(t => t.taskId),
            assignedAgent: AgentType.REVIEWER, status: 'PENDING',
          },
        });
        await this.enqueueTask(projectId, finalTask.id, AgentType.REVIEWER);
      }
    }
  }

  async finalizeProject(projectId: string): Promise<void> {
    const tasks = await prisma.task.findMany({ where: { projectId } });
    const failedCount = tasks.filter(t => t.status === 'FAILED').length;
    await prisma.project.update({ where: { id: projectId }, data: { status: failedCount > 0 ? 'FAILED' : 'COMPLETED', completedAt: new Date(), progress: 100 } });
    await this.sse.broadcast(projectId, 'execution:complete', {
      projectId, summary: {
        projectId, status: failedCount > 0 ? 'FAILED' : 'COMPLETED',
        tasksCompleted: tasks.filter(t => t.status === 'COMPLETED').length,
        tasksFailed: failedCount,
        filesGenerated: await prisma.file.count({ where: { projectId } }),
        errorsEncountered: tasks.filter(t => t.retryCount > 0).length,
        errorsFixed: tasks.filter(t => t.retryCount > 0 && t.status === 'COMPLETED').length,
      },
    });
    this.projectStates.delete(projectId);
  }

  private async haltProject(projectId: string, reason: string): Promise<void> {
    await prisma.project.update({ where: { id: projectId }, data: { status: 'FAILED' } });
    await this.sse.broadcast(projectId, 'project:status', { projectId, status: 'FAILED', progress: 0 });
    this.projectStates.delete(projectId);
  }

  async pauseProject(projectId: string): Promise<void> {
    await this.queue.pause();
    await prisma.project.update({ where: { id: projectId }, data: { status: 'PAUSED' } });
  }

  async resumeProject(projectId: string): Promise<void> {
    await this.queue.resume();
    await prisma.project.update({ where: { id: projectId }, data: { status: 'RUNNING' } });
    await this.checkCompletion(projectId);
  }

  async cancelProject(projectId: string): Promise<void> {
    const jobs = await this.queue.getJobs(['waiting', 'active', 'delayed']);
    for (const job of jobs) { if (job.data.projectId === projectId) await job.remove(); }
    await prisma.project.update({ where: { id: projectId }, data: { status: 'CANCELLED' } });
    this.projectStates.delete(projectId);
  }
}
'''

svc_files["apps/api/src/services/SSEService.ts"] = '''import { redis, pubsub } from '../config/redis';
import { logger } from '../config/logger';

export class SSEService {
  private clients: Map<string, Set<any>> = new Map();

  constructor() {
    pubsub.subscribe('sse:broadcast');
    pubsub.on('message', (channel, message) => {
      if (channel === 'sse:broadcast') {
        const { projectId, event, data } = JSON.parse(message);
        this.localBroadcast(projectId, event, data);
      }
    });
  }

  addClient(projectId: string, reply: any): void {
    if (!this.clients.has(projectId)) this.clients.set(projectId, new Set());
    this.clients.get(projectId)!.add(reply);
    logger.info({ projectId, clients: this.clients.get(projectId)!.size }, 'SSE client connected');
  }

  removeClient(projectId: string, reply: any): void {
    const projectClients = this.clients.get(projectId);
    if (projectClients) {
      projectClients.delete(reply);
      if (projectClients.size === 0) this.clients.delete(projectId);
    }
  }

  async broadcast(projectId: string, event: string, data: any): Promise<void> {
    this.localBroadcast(projectId, event, data);
    await redis.publish('sse:broadcast', JSON.stringify({ projectId, event, data }));
  }

  private localBroadcast(projectId: string, event: string, data: any): void {
    const clients = this.clients.get(projectId);
    if (!clients) return;
    const message = `event: ${event}\\ndata: ${JSON.stringify(data)}\\n\\n`;
    for (const client of clients) {
      try { client.raw.write(message); }
      catch (error) { logger.error({ error, projectId }, 'Failed to send SSE'); clients.delete(client); }
    }
  }
}
'''

svc_files["apps/api/src/services/ProjectService.ts"] = '''import { prisma } from '../config/database';
import { logger } from '../config/logger';
import { AgentManager } from '../core/agents/AgentManager';
import { AgentFactory } from '../core/agents/AgentFactory';
import { LLMClient } from '../llm/LLMClient';
import { SSEService } from './SSEService';
import type { AgentContext } from '../types';
import { AgentType } from '@prisma/client';

export class ProjectService {
  private agentManager: AgentManager;
  private sse: SSEService;

  constructor() {
    this.agentManager = new AgentManager();
    this.sse = new SSEService();
  }

  async createProject(userId: string, data: { name: string; description: string; config?: any; executionMode?: string }) {
    const project = await prisma.project.create({
      data: { name: data.name, description: data.description, config: data.config || {}, executionMode: (data.executionMode as any) || 'AUTO', userId, status: 'DRAFT' },
    });
    logger.info({ projectId: project.id }, 'Project created');
    return project;
  }

  async getProject(userId: string, projectId: string) {
    return prisma.project.findFirst({
      where: { id: projectId, userId },
      include: { tasks: { orderBy: { createdAt: 'asc' } }, plan: true, files: { where: { isLatest: true } }, _count: { select: { tasks: true, files: true } } },
    });
  }

  async listProjects(userId: string) {
    return prisma.project.findMany({
      where: { userId }, orderBy: { createdAt: 'desc' },
      include: { _count: { select: { tasks: true, files: true } } },
    });
  }

  async startProject(userId: string, projectId: string) {
    const project = await this.getProject(userId, projectId);
    if (!project) throw new Error('Project not found');
    if (project.status !== 'DRAFT' && project.status !== 'PLANNING') throw new Error('Project already started');
    await this.generatePlan(projectId);
    await this.agentManager.startProject(projectId);
    return { success: true };
  }

  async generatePlan(projectId: string) {
    const project = await prisma.project.findUnique({ where: { id: projectId }, include: { tasks: true } });
    if (!project) throw new Error('Project not found');

    const planner = AgentFactory.create(AgentType.PLANNER);
    const context: AgentContext = {
      project, task: { title: 'Plan Generation', description: 'Create execution plan' },
      state: { project, plan: null, tasks: new Map(), memories: [] },
      executionMode: project.executionMode,
    };

    const result = await planner.execute(context);
    if (result.status !== 'SUCCESS') throw new Error(`Plan generation failed: ${result.error?.message}`);
    await prisma.project.update({ where: { id: projectId }, data: { status: 'PLANNING' } });
    return result.output;
  }

  async pauseProject(userId: string, projectId: string) { await this.agentManager.pauseProject(projectId); return { success: true }; }
  async resumeProject(userId: string, projectId: string) { await this.agentManager.resumeProject(projectId); return { success: true }; }
  async cancelProject(userId: string, projectId: string) { await this.agentManager.cancelProject(projectId); return { success: true }; }
  async deleteProject(userId: string, projectId: string) { await prisma.project.deleteMany({ where: { id: projectId, userId } }); return { success: true }; }
  getSSEService(): SSEService { return this.sse; }
}
'''

svc_files["apps/api/src/services/TaskService.ts"] = '''import { prisma } from '../config/database';
import { TaskStatus } from '@prisma/client';

export class TaskService {
  async getTasks(projectId: string, filters?: { status?: TaskStatus; agent?: string }) {
    return prisma.task.findMany({
      where: { projectId, ...(filters?.status && { status: filters.status }), ...(filters?.agent && { assignedAgent: filters.agent as any }) },
      orderBy: { createdAt: 'asc' },
      include: { agentRuns: { orderBy: { startedAt: 'desc' }, take: 1 }, _count: { select: { toolCalls: true } } },
    });
  }

  async getTask(taskId: string) {
    return prisma.task.findUnique({
      where: { id: taskId },
      include: { agentRuns: { orderBy: { startedAt: 'desc' } }, toolCalls: { orderBy: { createdAt: 'desc' } } },
    });
  }

  async retryTask(taskId: string) {
    await prisma.task.update({ where: { id: taskId }, data: { status: 'PENDING', retryCount: { increment: 1 }, errorInfo: null } });
    return { success: true };
  }

  async skipTask(taskId: string) {
    await prisma.task.update({ where: { id: taskId }, data: { status: 'SKIPPED' } });
    return { success: true };
  }
}
'''

svc_files["apps/api/src/services/FileService.ts"] = '''import { prisma } from '../config/database';
import path from 'path';
import fs from 'fs/promises';

export class FileService {
  async getFiles(projectId: string) {
    return prisma.file.findMany({ where: { projectId, isLatest: true }, orderBy: { path: 'asc' } });
  }

  async getFile(projectId: string, filePath: string) {
    return prisma.file.findFirst({ where: { projectId, path: filePath, isLatest: true } });
  }

  async getFileVersions(projectId: string, filePath: string) {
    return prisma.file.findMany({ where: { projectId, path: filePath }, orderBy: { version: 'desc' } });
  }

  async updateFile(projectId: string, filePath: string, content: string) {
    const projectDir = path.join(process.cwd(), 'projects', projectId);
    const fullPath = path.join(projectDir, filePath);
    if (!fullPath.startsWith(projectDir)) throw new Error('Invalid file path');

    await fs.mkdir(path.dirname(fullPath), { recursive: true });
    await fs.writeFile(fullPath, content, 'utf-8');

    await prisma.file.updateMany({ where: { projectId, path: filePath, isLatest: true }, data: { isLatest: false } });

    const latestVersion = await prisma.file.findFirst({ where: { projectId, path: filePath }, orderBy: { version: 'desc' } });

    return prisma.file.create({
      data: {
        projectId, path: filePath, name: path.basename(filePath), extension: path.extname(filePath),
        content, size: Buffer.byteLength(content), mimeType: this.getMimeType(filePath),
        version: (latestVersion?.version || 0) + 1, isLatest: true, previousVersion: latestVersion?.id,
      },
    });
  }

  async deleteFile(projectId: string, filePath: string) {
    const projectDir = path.join(process.cwd(), 'projects', projectId);
    const fullPath = path.join(projectDir, filePath);
    if (!fullPath.startsWith(projectDir)) throw new Error('Invalid file path');
    await fs.unlink(fullPath).catch(() => {});
    await prisma.file.deleteMany({ where: { projectId, path: filePath } });
    return { success: true };
  }

  private getMimeType(filePath: string): string {
    const ext = path.extname(filePath);
    const map: Record<string, string> = { '.ts': 'text/typescript', '.tsx': 'text/typescript-jsx', '.js': 'text/javascript', '.jsx': 'text/javascript-jsx', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.md': 'text/markdown' };
    return map[ext] || 'text/plain';
  }
}
'''

svc_files["apps/api/src/services/LogService.ts"] = '''import { prisma } from '../config/database';

export class LogService {
  async getLogs(projectId: string, options?: { limit?: number; offset?: number; type?: string }) {
    return prisma.activityLog.findMany({
      where: { projectId, ...(options?.type && { type: options.type as any }) },
      orderBy: { timestamp: 'desc' },
      take: options?.limit || 50, skip: options?.offset || 0,
    });
  }
}
'''

for path, content in svc_files.items():
    with open(f"{base}/{path}", "w") as f:
        f.write(content)

print("AgentManager + Services created")

# Server + Routes
server_files = {}

server_files["apps/api/src/server/index.ts"] = '''import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import { env } from '../config/env';
import { logger } from '../config/logger';
import { authRoutes } from './routes/auth.routes';
import { projectRoutes } from './routes/project.routes';
import { taskRoutes } from './routes/task.routes';
import { fileRoutes } from './routes/file.routes';
import { logRoutes } from './routes/log.routes';
import { sseRoutes } from './routes/sse.routes';

const app = Fastify({ logger });

async function start() {
  await app.register(cors, { origin: true, credentials: true });
  await app.register(helmet);
  await app.register(rateLimit, { max: 100, timeWindow: '1 minute' });

  await app.register(authRoutes, { prefix: '/api/auth' });
  await app.register(projectRoutes, { prefix: '/api/projects' });
  await app.register(taskRoutes, { prefix: '/api/tasks' });
  await app.register(fileRoutes, { prefix: '/api/files' });
  await app.register(logRoutes, { prefix: '/api/logs' });
  await app.register(sseRoutes, { prefix: '/api/stream' });

  app.get('/health', async () => ({ status: 'ok', timestamp: new Date().toISOString() }));

  const port = parseInt(env.API_PORT);
  await app.listen({ port, host: '0.0.0.0' });
  logger.info(`API server running on port ${port}`);
}

start().catch((err) => { logger.error(err); process.exit(1); });
'''

server_files["apps/api/src/server/routes/auth.routes.ts"] = '''import { FastifyInstance } from 'fastify';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../../config/database';
import { env } from '../../config/env';

export async function authRoutes(app: FastifyInstance) {
  app.post('/register', async (req, reply) => {
    const { email, password, name } = req.body as any;
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) return reply.status(400).send({ error: 'Email already exists' });

    const hashed = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({ data: { email, name, password: hashed } });
    const token = jwt.sign({ userId: user.id }, env.NEXTAUTH_SECRET, { expiresIn: '7d' });
    return { user: { id: user.id, email: user.email, name: user.name }, token };
  });

  app.post('/login', async (req, reply) => {
    const { email, password } = req.body as any;
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !(user as any).password) return reply.status(401).send({ error: 'Invalid credentials' });
    const valid = await bcrypt.compare(password, (user as any).password);
    if (!valid) return reply.status(401).send({ error: 'Invalid credentials' });
    const token = jwt.sign({ userId: user.id }, env.NEXTAUTH_SECRET, { expiresIn: '7d' });
    return { user: { id: user.id, email: user.email, name: user.name }, token };
  });

  app.get('/me', async (req, reply) => {
    const auth = req.headers.authorization;
    if (!auth?.startsWith('Bearer ')) return reply.status(401).send({ error: 'Unauthorized' });
    try {
      const decoded = jwt.verify(auth.slice(7), env.NEXTAUTH_SECRET) as any;
      const user = await prisma.user.findUnique({ where: { id: decoded.userId } });
      return { user: { id: user?.id, email: user?.email, name: user?.name } };
    } catch { return reply.status(401).send({ error: 'Invalid token' }); }
  });
}
'''

server_files["apps/api/src/server/routes/project.routes.ts"] = '''import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { ProjectService } from '../../services/ProjectService';

const projectService = new ProjectService();
const createSchema = z.object({ name: z.string().min(1), description: z.string().min(1), config: z.object({}).optional(), executionMode: z.enum(['AUTO', 'SUPERVISED', 'MANUAL']).optional() });

export async function projectRoutes(app: FastifyInstance) {
  app.post('/', async (req) => {
    const data = createSchema.parse(req.body);
    const userId = (req as any).user?.id || 'temp-user-id';
    return projectService.createProject(userId, data);
  });

  app.get('/', async (req) => {
    const userId = (req as any).user?.id || 'temp-user-id';
    return projectService.listProjects(userId);
  });

  app.get('/:id', async (req) => {
    const { id } = req.params as { id: string };
    const userId = (req as any).user?.id || 'temp-user-id';
    return projectService.getProject(userId, id);
  });

  app.post('/:id/start', async (req) => {
    const { id } = req.params as { id: string };
    const userId = (req as any).user?.id || 'temp-user-id';
    return projectService.startProject(userId, id);
  });

  app.post('/:id/pause', async (req) => {
    const { id } = req.params as { id: string };
    const userId = (req as any).user?.id || 'temp-user-id';
    return projectService.pauseProject(userId, id);
  });

  app.post('/:id/resume', async (req) => {
    const { id } = req.params as { id: string };
    const userId = (req as any).user?.id || 'temp-user-id';
    return projectService.resumeProject(userId, id);
  });

  app.post('/:id/cancel', async (req) => {
    const { id } = req.params as { id: string };
    const userId = (req as any).user?.id || 'temp-user-id';
    return projectService.cancelProject(userId, id);
  });

  app.delete('/:id', async (req) => {
    const { id } = req.params as { id: string };
    const userId = (req as any).user?.id || 'temp-user-id';
    return projectService.deleteProject(userId, id);
  });
}
'''

server_files["apps/api/src/server/routes/task.routes.ts"] = '''import { FastifyInstance } from 'fastify';
import { TaskService } from '../../services/TaskService';

const taskService = new TaskService();

export async function taskRoutes(app: FastifyInstance) {
  app.get('/:id', async (req) => {
    const { id } = req.params as { id: string };
    return taskService.getTask(id);
  });

  app.post('/:id/retry', async (req) => {
    const { id } = req.params as { id: string };
    return taskService.retryTask(id);
  });

  app.post('/:id/skip', async (req) => {
    const { id } = req.params as { id: string };
    return taskService.skipTask(id);
  });
}
'''

server_files["apps/api/src/server/routes/file.routes.ts"] = '''import { FastifyInstance } from 'fastify';
import { FileService } from '../../services/FileService';

const fileService = new FileService();

export async function fileRoutes(app: FastifyInstance) {
  app.get('/project/:projectId', async (req) => {
    const { projectId } = req.params as { projectId: string };
    return fileService.getFiles(projectId);
  });

  app.get('/project/:projectId/*', async (req) => {
    const { projectId } = req.params as { projectId: string };
    const filePath = (req.params as any)['*'];
    return fileService.getFile(projectId, filePath);
  });

  app.post('/project/:projectId/*', async (req) => {
    const { projectId } = req.params as { projectId: string };
    const filePath = (req.params as any)['*'];
    const { content } = req.body as any;
    return fileService.updateFile(projectId, filePath, content);
  });

  app.delete('/project/:projectId/*', async (req) => {
    const { projectId } = req.params as { projectId: string };
    const filePath = (req.params as any)['*'];
    return fileService.deleteFile(projectId, filePath);
  });
}
'''

server_files["apps/api/src/server/routes/log.routes.ts"] = '''import { FastifyInstance } from 'fastify';
import { LogService } from '../../services/LogService';

const logService = new LogService();

export async function logRoutes(app: FastifyInstance) {
  app.get('/', async (req) => {
    const { projectId, limit, offset, type } = req.query as any;
    return logService.getLogs(projectId, { limit: limit ? parseInt(limit) : undefined, offset: offset ? parseInt(offset) : undefined, type });
  });
}
'''

server_files["apps/api/src/server/routes/sse.routes.ts"] = '''import { FastifyInstance } from 'fastify';
import { ProjectService } from '../../services/ProjectService';

const projectService = new ProjectService();

export async function sseRoutes(app: FastifyInstance) {
  app.get('/:projectId', async (req, reply) => {
    const { projectId } = req.params as { projectId: string };
    reply.raw.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', 'Connection': 'keep-alive' });

    const sse = projectService.getSSEService();
    sse.addClient(projectId, reply);

    const interval = setInterval(() => { try { reply.raw.write(':heartbeat\\n\\n'); } catch {} }, 30000);
    req.raw.on('close', () => { sse.removeClient(projectId, reply); clearInterval(interval); });
  });
}
'''

for path, content in server_files.items():
    with open(f"{base}/{path}", "w") as f:
        f.write(content)

print("Server + all routes created")

# FRONTEND CONFIG
frontend_config = {}

frontend_config["apps/web/package.json"] = '''{
  "name": "@aac/web",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint"
  },
  "dependencies": {
    "next": "14.2.0",
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "zustand": "^4.5.0",
    "lucide-react": "^0.344.0",
    "framer-motion": "^11.0.0",
    "recharts": "^2.12.0",
    "@monaco-editor/react": "^4.6.0",
    "clsx": "^2.1.0",
    "tailwind-merge": "^2.2.0"
  },
  "devDependencies": {
    "@types/react": "^18.2.0",
    "@types/node": "^20.0.0",
    "typescript": "^5.3.0",
    "tailwindcss": "^3.4.0",
    "postcss": "^8.4.0",
    "autoprefixer": "^10.4.0"
  }
}'''

frontend_config["apps/web/tsconfig.json"] = '''{
  "compilerOptions": {
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [{ "name": "next" }],
    "paths": { "@/*": ["./*"] }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}'''

frontend_config["apps/web/next.config.js"] = '''/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: { appDir: true },
  async rewrites() {
    return [
      { source: '/api/:path*', destination: 'http://localhost:4000/api/:path*' },
    ];
  },
};

module.exports = nextConfig;
'''

frontend_config["apps/web/tailwind.config.ts"] = '''import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{js,ts,jsx,tsx,mdx}', './components/**/*.{js,ts,jsx,tsx,mdx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        gray: { 950: '#0a0a0f', 900: '#12121a', 850: '#1a1a25', 800: '#1e1e2e', 750: '#252535', 700: '#2a2a3c' },
        indigo: { 500: '#6366f1', 600: '#4f46e5', 700: '#4338ca' },
      },
    },
  },
  plugins: [],
};

export default config;
'''

frontend_config["apps/web/postcss.config.js"] = '''module.exports = {
  plugins: { tailwindcss: {}, autoprefixer: {} },
};
'''

for path, content in frontend_config.items():
    with open(f"{base}/{path}", "w") as f:
        f.write(content)

print("Frontend config created")
