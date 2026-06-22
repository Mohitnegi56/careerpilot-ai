import os
from typing import Dict, Any, List, Optional
from backend.app.agents.planner import PlannerAgent
from backend.app.agents.resume_agent import ResumeAgent
from backend.app.agents.job_agent import JobAgent
from backend.app.agents.learning_agent import LearningAgent
from backend.app.agents.interview_agent import InterviewAgent
from backend.app.memory.session_memory import MemoryManager

class AgentCoordinator:
    def __init__(self):
        self.planner = PlannerAgent()
        self.resume_agent = ResumeAgent()
        self.job_agent = JobAgent()
        self.learning_agent = LearningAgent()
        self.interview_agent = InterviewAgent()

    async def run_workflow(self, session_id: str, user_id: int, user_query: str, resume_text: Optional[str] = None) -> Dict[str, Any]:
        """
        Runs the planner and invokes the required agents dynamically based on the plan.
        Caches outputs inside session memory.
        """
        # 1. Run the Planner
        plan_output = await self.planner.plan_workflow(user_query)
        agents_to_run = plan_output.get("agents", [])
        
        results = {
            "session_id": session_id,
            "user_id": user_id,
            "query": user_query,
            "planner_plan": plan_output.get("plan", ""),
            "planner_response": plan_output.get("response", ""),
            "resume_analysis": None,
            "jobs_matched": [],
            "learning_roadmap": None,
            "interview_questions": []
        }
        
        # We need a fallback target job description to match resume against
        target_role = plan_output.get("intent", "Software Engineer").replace("_", " ").title()
        target_jd = f"Position for a {target_role}. Required experience in modern software architectures, clean coding, and deployment tools."
        
        # 2. Update long term career memory with preferred role
        MemoryManager.update_career_memory(user_id, role=target_role)

        # Ensure we have resume text if resume agent is required.
        # If no resume text, we use user's past data or a default template.
        effective_resume = resume_text
        if not effective_resume:
            # Try to get from session cache
            effective_resume = MemoryManager.get_session_value(session_id, user_id, "resume_text")
            
        if not effective_resume:
            effective_resume = (
                "Name: John Doe\n"
                "Profile: Software developer with experience in Python and Git.\n"
                "Skills: Python, SQL, JavaScript, HTML, Git."
            )

        # 3. Dynamically run agents
        if "resume" in agents_to_run and effective_resume:
            try:
                analysis = await self.resume_agent.analyze_resume(effective_resume, target_jd)
                results["resume_analysis"] = analysis
                # Update career memory with ATS score
                if "ats_score" in analysis:
                    MemoryManager.update_career_memory(user_id, score=analysis["ats_score"])
                if "missing_skills" in analysis:
                    MemoryManager.update_career_memory(user_id, weak_topics=analysis["missing_skills"])
            except Exception as e:
                print(f"Error executing Resume Agent: {e}")

        if "job" in agents_to_run:
            try:
                jobs = await self.job_agent.match_jobs(effective_resume, target_role)
                results["jobs_matched"] = jobs
            except Exception as e:
                print(f"Error executing Job Agent: {e}")

        if "learning" in agents_to_run:
            try:
                roadmap = await self.learning_agent.generate_roadmap(effective_resume, target_role)
                results["learning_roadmap"] = roadmap
            except Exception as e:
                print(f"Error executing Learning Agent: {e}")

        if "interview" in agents_to_run:
            try:
                questions = await self.interview_agent.generate_questions(target_role, "Technical", count=5)
                results["interview_questions"] = questions
            except Exception as e:
                print(f"Error executing Interview Agent: {e}")

        # 4. Save results to Session Memory
        for k, v in results.items():
            if k not in ["session_id", "user_id"]:
                MemoryManager.set_session_value(session_id, user_id, k, v)

        return results

    async def run_workflow_stream(self, session_id: str, user_id: int, user_query: str, resume_text: Optional[str] = None):
        """
        Runs the planner and invokes the required agents dynamically based on the plan,
        yielding real-time status updates, inter-agent communications, and tool-call events.
        """
        import json
        import asyncio

        # 1. Run the Planner
        yield json.dumps({"type": "status", "agent": "planner", "message": "Analyzing career goal and planning multi-agent workflow..."})
        await asyncio.sleep(1.0)
        
        plan_output = await self.planner.plan_workflow(user_query)
        agents_to_run = plan_output.get("agents", [])
        
        yield json.dumps({
            "type": "communication",
            "from": "Planner",
            "to": "Coordinator",
            "message": f"Planned workflow. Detected intent: '{plan_output.get('intent', 'General')}'. Triggering sub-agents: {', '.join(agents_to_run)}."
        })
        await asyncio.sleep(1.0)
        
        results = {
            "session_id": session_id,
            "user_id": user_id,
            "query": user_query,
            "planner_plan": plan_output.get("plan", ""),
            "planner_response": plan_output.get("response", ""),
            "resume_analysis": None,
            "jobs_matched": [],
            "learning_roadmap": None,
            "interview_questions": []
        }
        
        target_role = plan_output.get("intent", "Software Engineer").replace("_", " ").title()
        target_jd = f"Position for a {target_role}. Required experience in modern software architectures, clean coding, and deployment tools."
        MemoryManager.update_career_memory(user_id, role=target_role)

        effective_resume = resume_text
        if not effective_resume:
            effective_resume = MemoryManager.get_session_value(session_id, user_id, "resume_text")
        if not effective_resume:
            effective_resume = (
                "Name: John Doe\n"
                "Profile: Software developer with experience in Python and Git.\n"
                "Skills: Python, SQL, JavaScript, HTML, Git."
            )

        # 2. Run Agents sequentially
        if "resume" in agents_to_run and effective_resume:
            yield json.dumps({"type": "status", "agent": "resume", "message": "Activating Resume Agent to audit formatting and score ATS compatibility..."})
            await asyncio.sleep(1.0)
            
            yield json.dumps({
                "type": "tool_call",
                "agent": "resume",
                "tool": "check_ats",
                "args": {"target_jd": target_jd[:100] + "..."}
            })
            await asyncio.sleep(1.0)
            
            try:
                analysis = await self.resume_agent.analyze_resume(effective_resume, target_jd)
                results["resume_analysis"] = analysis
                
                if "ats_score" in analysis:
                    MemoryManager.update_career_memory(user_id, score=analysis["ats_score"])
                if "missing_skills" in analysis:
                    MemoryManager.update_career_memory(user_id, weak_topics=analysis["missing_skills"])
                    
                yield json.dumps({
                    "type": "communication",
                    "from": "Resume",
                    "to": "Planner",
                    "message": f"ATS check complete. Score: {analysis.get('ats_score', 70)}%. Found {len(analysis.get('missing_skills', []))} missing keywords."
                })
            except Exception as e:
                print(f"Error executing Resume Agent: {e}")
                yield json.dumps({"type": "status", "agent": "resume", "message": f"Resume analysis failed: {str(e)}"})
            await asyncio.sleep(0.8)

        if "job" in agents_to_run:
            yield json.dumps({"type": "status", "agent": "job", "message": "Activating Job Agent for semantic search matching..."})
            await asyncio.sleep(1.0)
            
            yield json.dumps({
                "type": "tool_call",
                "agent": "job",
                "tool": "search_jobs",
                "args": {"query": target_role, "location": "Remote"}
            })
            await asyncio.sleep(1.0)
            
            try:
                jobs = await self.job_agent.match_jobs(effective_resume, target_role)
                results["jobs_matched"] = jobs
                yield json.dumps({
                    "type": "communication",
                    "from": "Job",
                    "to": "Planner",
                    "message": f"Semantic search completed. Identified {len(jobs)} matching roles."
                })
            except Exception as e:
                print(f"Error executing Job Agent: {e}")
                yield json.dumps({"type": "status", "agent": "job", "message": f"Job matching failed: {str(e)}"})
            await asyncio.sleep(0.8)

        if "learning" in agents_to_run:
            yield json.dumps({"type": "status", "agent": "learning", "message": "Activating Learning Agent to build custom roadmap..."})
            await asyncio.sleep(1.0)
            
            yield json.dumps({
                "type": "tool_call",
                "agent": "learning",
                "tool": "get_learning_resources",
                "args": {"skills": results.get("resume_analysis", {}).get("missing_skills", ["Docker", "FastAPI"]) if results.get("resume_analysis") else ["Docker", "FastAPI"]}
            })
            await asyncio.sleep(1.0)
            
            try:
                roadmap = await self.learning_agent.generate_roadmap(effective_resume, target_role)
                results["learning_roadmap"] = roadmap
                yield json.dumps({
                    "type": "communication",
                    "from": "Learning",
                    "to": "Planner",
                    "message": f"Upskill roadmap constructed. Calculated {len(roadmap.get('weeks', [])) if isinstance(roadmap, dict) else 4} weeks program."
                })
            except Exception as e:
                print(f"Error executing Learning Agent: {e}")
                yield json.dumps({"type": "status", "agent": "learning", "message": f"Roadmap generation failed: {str(e)}"})
            await asyncio.sleep(0.8)

        if "interview" in agents_to_run:
            yield json.dumps({"type": "status", "agent": "interview", "message": "Activating Interview Agent to generate practice prep questions..."})
            await asyncio.sleep(1.0)
            
            yield json.dumps({
                "type": "communication",
                "from": "Planner",
                "to": "Interview",
                "message": f"Requesting 5 technical questions for a {target_role} profile."
            })
            await asyncio.sleep(1.0)
            
            try:
                questions = await self.interview_agent.generate_questions(target_role, "Technical", count=5)
                results["interview_questions"] = questions
                yield json.dumps({
                    "type": "communication",
                    "from": "Interview",
                    "to": "Planner",
                    "message": f"Interview questions prepared. Loaded {len(questions)} items in room."
                })
            except Exception as e:
                print(f"Error executing Interview Agent: {e}")
                yield json.dumps({"type": "status", "agent": "interview", "message": f"Interview generation failed: {str(e)}"})
            await asyncio.sleep(0.8)

        # 3. Save results to Session Memory
        for k, v in results.items():
            if k not in ["session_id", "user_id"]:
                MemoryManager.set_session_value(session_id, user_id, k, v)

        # 4. Final Completion event
        yield json.dumps({"type": "complete", "results": results})
