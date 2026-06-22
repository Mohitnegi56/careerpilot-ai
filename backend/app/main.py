import os
import shutil
import uuid
from contextlib import asynccontextmanager
from typing import Dict, Any, List, Optional
from fastapi import FastAPI, Depends, File, UploadFile, HTTPException, Form, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from backend.app.security.auth import (
    User, UserCreate, Token, get_current_user, get_password_hash, 
    verify_password, create_access_token, get_db_connection, ACCESS_TOKEN_EXPIRE_MINUTES
)
from backend.app.security.pii_masking import PIIMasker
from backend.app.memory.session_memory import MemoryManager
from backend.app.coordinator import AgentCoordinator
from backend.app.agents.interview_agent import InterviewAgent
from backend.app.agents.job_agent import JobAgent
from backend.app.agents.github_agent import GitHubAgent
from backend.app.mcp_client_manager import MCPClientManager
from backend.app.tools.pdf_reader import read_pdf
from fastapi.responses import StreamingResponse

# Helper to manage startup/shutdown of MCP server process
@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: Start the local MCP server subprocess
    try:
        await MCPClientManager.get_session()
    except Exception as e:
        print(f"CRITICAL: Failed to start MCP Server: {e}")
    yield
    # Shutdown: Stop the local MCP server subprocess
    await MCPClientManager.stop_server()

app = FastAPI(
    title="CareerPilot AI API",
    description="Multi-Agent AI Career Assistance backend powered by Google Gemini and MCP.",
    version="1.0.0",
    lifespan=lifespan
)

# Enable CORS for the Next.js Frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000", "http://localhost:3001"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize modules
pii_masker = PIIMasker()
coordinator = AgentCoordinator()
interview_agent = InterviewAgent()
job_agent = JobAgent()
github_agent = GitHubAgent()

# Auth Schemas
class LoginRequest(BaseModel):
    username: str
    password: str

class UserUpdate(BaseModel):
    preferred_role: Optional[str] = ""
    preferred_location: Optional[str] = ""
    preferred_salary: Optional[str] = ""

# Authentication Endpoints
@app.post("/api/auth/register", response_model=User)
async def register(user_data: UserCreate):
    conn = get_db_connection()
    # Check if username or email exists
    existing = conn.execute("SELECT id FROM users WHERE username = ? OR email = ?", (user_data.username, user_data.email)).fetchone()
    if existing:
        conn.close()
        raise HTTPException(status_code=400, detail="Username or email already registered")
        
    password_hash = get_password_hash(user_data.password)
    
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO users (username, email, password_hash, full_name, phone, preferred_role, preferred_location, preferred_salary)
        VALUES (?, ?, ?, ?, ?, '', '', '')
    """, (user_data.username, user_data.email, password_hash, user_data.full_name, user_data.phone))
    
    conn.commit()
    user_id = cursor.lastrowid
    conn.close()
    
    return User(
        id=user_id,
        username=user_data.username,
        email=user_data.email,
        full_name=user_data.full_name,
        phone=user_data.phone
    )

@app.post("/api/auth/login", response_model=Token)
async def login(credentials: LoginRequest):
    conn = get_db_connection()
    row = conn.execute("SELECT * FROM users WHERE username = ?", (credentials.username,)).fetchone()
    conn.close()
    
    if not row or not verify_password(credentials.password, row["password_hash"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
        
    access_token = create_access_token(data={"sub": row["username"]})
    return Token(access_token=access_token, token_type="bearer")

@app.get("/api/auth/me", response_model=User)
async def get_me(current_user: User = Depends(get_current_user)):
    return current_user

@app.put("/api/auth/preferences", response_model=User)
async def update_preferences(prefs: UserUpdate, current_user: User = Depends(get_current_user)):
    conn = get_db_connection()
    conn.execute("""
        UPDATE users 
        SET preferred_role = ?, preferred_location = ?, preferred_salary = ? 
        WHERE id = ?
    """, (prefs.preferred_role, prefs.preferred_location, prefs.preferred_salary, current_user.id))
    conn.commit()
    conn.close()
    
    current_user.preferred_role = prefs.preferred_role
    current_user.preferred_location = prefs.preferred_location
    current_user.preferred_salary = prefs.preferred_salary
    
    # Update memory as well
    MemoryManager.update_career_memory(
        user_id=current_user.id,
        role=prefs.preferred_role,
        location=prefs.preferred_location,
        salary=prefs.preferred_salary
    )
    
    return current_user

# Resume Upload & PII Masking
@app.post("/api/resume/upload")
async def upload_resume(
    file: UploadFile = File(...),
    session_id: str = Form(...),
    current_user: User = Depends(get_current_user)
):
    """
    Uploads a resume PDF.
    Extracts text using MCP pdf reader, masks PII, caches masked text, and deletes temporary files.
    """
    if not file.filename.endswith('.pdf'):
        raise HTTPException(status_code=400, detail="Only PDF resumes are supported.")
        
    # Rate Limit Mock: Max 5 uploads per session
    uploads_count = MemoryManager.get_session_value(session_id, current_user.id, "uploads_count") or 0
    if uploads_count >= 5:
        raise HTTPException(status_code=429, detail="Rate Limit Exceeded: Max 5 resume uploads per minute.")
    
    # Save upload to temporary file
    temp_dir = "temp_resumes"
    os.makedirs(temp_dir, exist_ok=True)
    temp_file_path = os.path.join(temp_dir, f"{uuid.uuid4()}_{file.filename}")
    
    with open(temp_file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
        
    try:
        # Extract text via PDF reader (which calls the MCP server parse_resume tool)
        raw_text = await read_pdf(temp_file_path)
        
        if raw_text.startswith("Error"):
            raise HTTPException(status_code=500, detail=raw_text)
            
        # Apply PII Masking
        masked_text, pii_mappings = pii_masker.mask(
            text=raw_text,
            user_name=current_user.full_name,
            user_email=current_user.email,
            user_phone=current_user.phone
        )
        
        # Cache results in session storage
        MemoryManager.set_session_value(session_id, current_user.id, "resume_text", masked_text)
        MemoryManager.set_session_value(session_id, current_user.id, "pii_mappings", pii_mappings)
        MemoryManager.set_session_value(session_id, current_user.id, "uploads_count", uploads_count + 1)
        
        # Immediately delete the physical PDF file (No Resume Storage rule)
        if os.path.exists(temp_file_path):
            os.remove(temp_file_path)
            
        # Run Resume analysis immediately to build initial stats
        target_role = current_user.preferred_role or "Software Engineer"
        target_jd = f"Job listing for a {target_role} role. Seeking skills in modern backend design, APIs, database setup, and frontend integrations."
        
        # Automatically run Resume Agent
        from backend.app.agents.resume_agent import ResumeAgent
        resume_agent = ResumeAgent()
        analysis = await resume_agent.analyze_resume(masked_text, target_jd)
        
        # Cache analysis
        MemoryManager.set_session_value(session_id, current_user.id, "resume_analysis", analysis)
        MemoryManager.update_career_memory(
            user_id=current_user.id,
            score=analysis.get("ats_score", 70),
            weak_topics=analysis.get("missing_skills", [])
        )
        
        return {
            "message": "Resume uploaded and masked successfully.",
            "ats_score": analysis.get("ats_score", 70),
            "missing_skills": analysis.get("missing_skills", []),
            "improvements": analysis.get("improvements", []),
            "summary": analysis.get("tailored_summary", "")
        }
    except Exception as e:
        if os.path.exists(temp_file_path):
            os.remove(temp_file_path)
        raise HTTPException(status_code=500, detail=f"Failed to process resume: {str(e)}")

# Multi-Agent Coordination workflow
class WorkflowRequest(BaseModel):
    session_id: str
    query: str

@app.post("/api/coordinator/run")
async def run_agents_workflow(
    request: WorkflowRequest,
    current_user: User = Depends(get_current_user)
):
    """
    Main entrypoint for coordinating multi-agent career planning.
    """
    resume_text = MemoryManager.get_session_value(request.session_id, current_user.id, "resume_text")
    results = await coordinator.run_workflow(
        session_id=request.session_id,
        user_id=current_user.id,
        user_query=request.query,
        resume_text=resume_text
    )
    return results

@app.get("/api/coordinator/stream")
async def stream_agents_workflow(
    session_id: str,
    query: str,
    token: Optional[str] = None
):
    """
    Server-Sent Events (SSE) stream endpoint for real-time agent activity & communication visualization.
    Supports authenticating via query parameter token.
    """
    from backend.app.security.auth import get_user_by_username, SECRET_KEY, ALGORITHM
    from jose import jwt
    
    if not token:
        raise HTTPException(status_code=401, detail="Authentication token required")
        
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        username: str = payload.get("sub")
        if username is None:
            raise HTTPException(status_code=401, detail="Invalid token")
        user = get_user_by_username(username)
        if user is None:
            raise HTTPException(status_code=401, detail="User not found")
    except Exception:
        raise HTTPException(status_code=401, detail="Could not validate credentials")

    resume_text = MemoryManager.get_session_value(session_id, user.id, "resume_text")
    
    async def event_generator():
        async for event in coordinator.run_workflow_stream(
            session_id=session_id,
            user_id=user.id,
            user_query=query,
            resume_text=resume_text
        ):
            yield f"data: {event}\n\n"
            
    return StreamingResponse(event_generator(), media_type="text/event-stream")

# GitHub Portfolio Analysis
@app.get("/api/github/analyze")
async def analyze_github_portfolio(
    username: str,
    current_user: User = Depends(get_current_user)
):
    """
    Evaluates repository qualities, readme completion levels, and generates improvement recommendations.
    """
    analysis = await github_agent.analyze_portfolio(username)
    return analysis

# Interview Room Endpoints
class StartInterviewRequest(BaseModel):
    target_role: str
    category: str

class EvaluateAnswerRequest(BaseModel):
    question: str
    user_answer: str
    emotions: Optional[Dict[str, Any]] = None

@app.post("/api/interview/start")
async def start_mock_interview(
    request: StartInterviewRequest,
    current_user: User = Depends(get_current_user)
):
    questions = await interview_agent.generate_questions(request.target_role, request.category)
    return {"questions": questions}

@app.post("/api/interview/evaluate")
async def evaluate_interview_answer(
    request: EvaluateAnswerRequest,
    current_user: User = Depends(get_current_user)
):
    # Rate Limit check: max 10 answers evaluated per minute
    eval_count = MemoryManager.get_session_value("global_session", current_user.id, "eval_count") or 0
    if eval_count >= 10:
        raise HTTPException(status_code=429, detail="Rate Limit Exceeded: Max 10 mock interview queries per minute.")
    
    MemoryManager.set_session_value("global_session", current_user.id, "eval_count", eval_count + 1)
    evaluation = await interview_agent.evaluate_answer(request.question, request.user_answer, request.emotions)
    return evaluation

# Learning Roadmap Endpoints
@app.get("/api/learning/roadmap")
async def get_learning_roadmap(
    session_id: str,
    current_user: User = Depends(get_current_user)
):
    roadmap = MemoryManager.get_session_value(session_id, current_user.id, "learning_roadmap")
    if not roadmap:
        # Generate automatically using current user preferences
        target_role = current_user.preferred_role or "Software Engineer"
        resume_text = MemoryManager.get_session_value(session_id, current_user.id, "resume_text") or ""
        from backend.app.agents.learning_agent import LearningAgent
        learning_agent = LearningAgent()
        roadmap = await learning_agent.generate_roadmap(resume_text, target_role)
        MemoryManager.set_session_value(session_id, current_user.id, "learning_roadmap", roadmap)
        
    return roadmap

# Jobs Matched Endpoints
@app.get("/api/jobs/matched")
async def get_matched_jobs(
    session_id: str,
    current_user: User = Depends(get_current_user)
):
    jobs = MemoryManager.get_session_value(session_id, current_user.id, "jobs_matched")
    if not jobs:
        # Generate automatically using current user preferences
        target_role = current_user.preferred_role or "Software Engineer"
        resume_text = MemoryManager.get_session_value(session_id, current_user.id, "resume_text") or ""
        jobs = await job_agent.match_jobs(resume_text, target_role)
        MemoryManager.set_session_value(session_id, current_user.id, "jobs_matched", jobs)
        
    return jobs

class CoverLetterRequest(BaseModel):
    job_title: str
    company: str
    job_description: str

@app.post("/api/jobs/cover-letter")
async def generate_job_cover_letter(
    request: CoverLetterRequest,
    session_id: str,
    current_user: User = Depends(get_current_user)
):
    resume_text = MemoryManager.get_session_value(session_id, current_user.id, "resume_text") or ""
    letter = await job_agent.generate_cover_letter(
        resume_text=resume_text,
        job_title=request.job_title,
        company=request.company,
        job_desc=request.job_description
    )
    return {"cover_letter": letter}

# Career Analytics Dashboard
@app.get("/api/analytics/dashboard")
async def get_dashboard_analytics(
    session_id: str,
    current_user: User = Depends(get_current_user)
):
    """
    Compiles analytics data from career memory and active session.
    """
    career_mem = MemoryManager.get_career_memory(current_user.id)
    resume_analysis = MemoryManager.get_session_value(session_id, current_user.id, "resume_analysis")
    
    # Calculate stats
    ats_score = career_mem.get("last_resume_score") or 0
    if ats_score == 0 and resume_analysis:
        ats_score = resume_analysis.get("ats_score", 0)
        
    missing_skills = career_mem.get("weak_topics", [])
    if not missing_skills and resume_analysis:
        missing_skills = resume_analysis.get("missing_skills", [])
        
    # Mocking standard analytics KPIs
    interview_confidence = 75 if ats_score > 0 else 0
    # Dynamic calculations based on score
    skill_match = max(min(ats_score + 5, 95), 10) if ats_score > 0 else 0
    probability_selection = max(min(int(ats_score * 0.85 + interview_confidence * 0.15), 98), 10) if ats_score > 0 else 0
    career_readiness = int((ats_score * 0.4) + (interview_confidence * 0.3) + (skill_match * 0.3))
    
    return {
        "career_readiness": career_readiness,
        "ats_score": ats_score,
        "interview_confidence": interview_confidence,
        "skill_match": skill_match,
        "missing_skills": missing_skills,
        "probability_of_selection": probability_selection,
        "preferred_role": career_mem.get("preferred_role") or current_user.preferred_role or "Not Set",
        "preferred_location": career_mem.get("preferred_location") or current_user.preferred_location or "Not Set"
    }

# Session Cache Clear
@app.post("/api/memory/clear")
async def clear_session_memory(
    session_id: str,
    current_user: User = Depends(get_current_user)
):
    MemoryManager.clear_session(session_id, current_user.id)
    return {"message": "Session cache successfully cleared."}
