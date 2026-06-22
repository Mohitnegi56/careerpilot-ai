# CareerPilot AI 🚀

CareerPilot AI is a premium, multi-agent AI career assistant designed to help candidates prepare for their dream roles. It features automated resume ATS checking, PII masking, semantic job matching, live multi-agent canvas orchestrations, simulated webcam composure mock interviews, interactive GitHub audits, and downloadable career reports.

---

## ✨ Key Features

1. **📡 Live Multi-Agent Simulation Canvas & Timeline**:
   * Displays real-time message passes between the **Planner Agent** and node agents (Resume, Job, Learning, Interview).
   * Visualizes active agent activity in a real-time progress timeline.
2. **🧠 Semantic Job Matching (Google Gemini Embeddings)**:
   * Uses `text-embedding-004` to compare resumes and vacancies semantically instead of basic keyword searches, providing cosine similarity score matches.
3. **🐙 GitHub Portfolio Audit**:
   * Evaluates public GitHub profiles via dynamic MCP tools, rating repository README qualities, grading repositories (A, B, C, D), and compiling weekly commits telemetry.
4. **📄 Career Report Generator**:
   * Generates a downloadable PDF of candidate analytics, matching вакансии, learning roadmaps, and profile audits optimized for A4 print.
5. **💡 Explainable AI ("Why this suggestion?")**:
   * Every analysis point, job suggestion, or repository audit provides clear explanations behind recommendations to build candidate trust.
6. **💼 Recruiter Simulation**:
   * Simulates a senior recruiter's 6-second scan behavior, outputting feedback cards and critiques.
7. **📷 Composure-Aware Mock Interview**:
   * Simulates webcam facial telemetry overlay, mapping stress indices and eye contact during voice-to-text interview simulations.

---

## 📸 Project Showcase

### 1. Welcome & Authentication
A sleek, modern glassmorphic dashboard welcoming candidates to CareerPilot AI.
![Login Interface](images/initial_load_1782055670971.png)

### 2. Multi-Agent Simulation Dashboard
Real-time orchestration canvas tracking node states, planner tasks, and tool calls.
![Simulation Dashboard](images/dashboard_view_1782037443611.png)

### 3. GitHub Portfolio Auditor
Audit real repositories, assess grades, and track weekly code contributions.
![GitHub Auditor](images/github_auditor_loaded_1782056033578.png)

### 4. Interactive Interview Setup
Configure technical interview rooms with simulated camera composure assessments.
![Interview Setup](images/interview_setup_page_1782037875851.png)

### 5. Career Analytics
View readiness ratings, performance stats, and recommended skills checklists.
![Career Analytics](images/analytics_page_1782059804190.png)

---

## 🏗️ System Architecture

```mermaid
graph TD
    User([User]) -->|Upload Resume / Chat| Frontend[Next.js Frontend]
    Frontend -->|API Requests| Backend[FastAPI Backend]
    
    subgraph Security Layer
        Backend -->|Regex & Profile Match| PIIMasker[PII Masking]
        Backend -->|JWT Verification| Auth[JWT Auth]
    end
    
    subgraph Multi-Agent System
        Backend -->|Run Workflow| Coordinator[Agent Coordinator]
        Coordinator --> Planner[Planner Agent]
        Planner -->|Delegates| Resume[Resume Agent]
        Planner -->|Delegates| Job[Job Match Agent]
        Planner -->|Delegates| Learn[Learning Agent]
        Planner -->|Delegates| Interview[Interview Agent]
    end

    subgraph Memory Store
        Backend -->|Session Variables| SessionDB[(SQLite Session Memory)]
        Backend -->|Long term profile| CareerDB[(SQLite Career Memory)]
    end

    subgraph Model Context Protocol
        Coordinator -->|Stdio Transport| MCPClient[MCP Client]
        MCPClient <-->|JSON-RPC Subprocess| MCPServer[MCP python Server]
        MCPServer --> Tool1[Resume Parser]
        MCPServer --> Tool2[ATS Checker]
        MCPServer --> Tool3[GitHub Reader]
        MCPServer --> Tool4[Job Search]
        MCPServer --> Tool5[Web Search]
        MCPServer --> Tool6[Learning Resource]
        MCPServer --> Tool7[Skill Gap Tool]
    end

    classDef security fill:#f96,stroke:#333,stroke-width:2px;
    classDef agent fill:#85C1E9,stroke:#333,stroke-width:2px;
    classDef database fill:#82E0AA,stroke:#333,stroke-width:2px;
    classDef mcp fill:#BB8FCE,stroke:#333,stroke-width:2px;
    
    class PIIMasker,Auth security;
    class Planner,Resume,Job,Learn,Interview agent;
    class SessionDB,CareerDB database;
    class MCPServer,Tool1,Tool2,Tool3,Tool4,Tool5,Tool6,Tool7 mcp;
```

---

## 📂 Folder Structure

```
CareerPilot/
├── .github/
│   └── workflows/
│       └── ci.yml           # GitHub Actions CI Workflow
├── backend/
│   ├── app/
│   │   ├── agents/          # Multi-Agent systems (Gemini LLM calls)
│   │   ├── tools/           # Backend wrapper modules connecting to MCP
│   │   ├── memory/          # SQLite Session & Career Memory Store
│   │   ├── security/        # JWT Authentication & PII Masking
│   │   ├── coordinator.py   # System workflow coordinator
│   │   ├── mcp_client_manager.py # Subprocess stdio MCP connection manager
│   │   └── main.py          # FastAPI application entrypoint
│   └── requirements.txt     # Backend python dependencies
├── mcp_server/
│   └── server.py            # Custom python Model Context Protocol server
├── frontend/                # Next.js Frontend
│   ├── app/                 # Page Layouts (Home, Upload, Jobs, Interview, Roadmap, Analytics)
│   ├── components/          # Reusable Glassmorphism UI components
│   └── styles/              # CSS Modules
├── images/                  # Project screenshots and assets
└── README.md
```

---

## 🛠️ Installation & Setup

### Prerequisites
- Python 3.10+
- Node.js 18+
- Gemini API Key (Get one from [Google AI Studio](https://aistudio.google.com/))

### 1. Backend Setup
1. Navigate to the project directory:
   ```bash
   cd backend
   ```
2. Create and activate a Python virtual environment:
   ```bash
   python -m venv venv
   # Powershell
   .\venv\Scripts\Activate.ps1
   # Git Bash / Linux
   source venv/bin/activate
   ```
3. Install Python dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Create a `.env` file in the `backend/` directory:
   ```env
   GEMINI_API_KEY=your-gemini-api-key-here
   JWT_SECRET=super-secret-key-career-pilot-ai-2026
   ```
5. Run the backend FastAPI server:
   ```bash
   uvicorn app.main:app --reload
   ```

### 2. Frontend Setup
1. Navigate to the frontend directory:
   ```bash
   cd ../frontend
   ```
2. Install npm dependencies:
   ```bash
   npm install
   ```
3. Run the development server:
   ```bash
   npm run dev
   ```
4. Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## ⚙️ GitHub Actions Workflow (CI/CD)

The project includes a GitHub Actions configuration at `.github/workflows/ci.yml` that triggers on push and pull requests to `main` and `master`:
* **backend-test**: Sets up Python 3.10, installs dependencies, and verifies python script compilation.
* **frontend-build**: Sets up Node.js 18, installs npm dependencies, and runs `npm run build` to confirm production Next.js builds.

---

## 🔒 Security & Privacy
1. **PII Masking**: Automatically replaces email addresses, phone numbers, and candidate names with placeholder tags before sending data to LLMs.
2. **Local Session Cache**: Stores resume uploads and matched vacanices temporarily in-session. You can erase all trace data using the "Clear Session" action.
