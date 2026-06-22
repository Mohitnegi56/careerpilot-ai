import os
import re
import asyncio
from typing import Optional, List

# Attempt to import the new google-genai SDK
try:
    from google import genai
    from google.genai import types
    HAS_GENAI = True
except ImportError:
    HAS_GENAI = False

class LLMHelper:
    _client = None

    @classmethod
    def get_client(cls):
        if cls._client is not None:
            return cls._client
            
        api_key = os.getenv("GEMINI_API_KEY")
        if not api_key:
            # Fallback to mock mode
            return None
            
        if HAS_GENAI:
            try:
                cls._client = genai.Client(api_key=api_key)
                return cls._client
            except Exception as e:
                print(f"Error initializing Gemini client: {e}")
                return None
        return None

    @classmethod
    async def get_embedding(cls, text: str) -> List[float]:
        client = cls.get_client()
        if client is None:
            return await cls._simulated_embedding(text)
            
        try:
            def run_call():
                response = client.models.embed_content(
                    model='text-embedding-004',
                    contents=text
                )
                if response.embeddings:
                    return response.embeddings[0].values
                return None
            val = await asyncio.to_thread(run_call)
            if val:
                return val
            return await cls._simulated_embedding(text)
        except Exception as e:
            print(f"Embedding API call failed: {e}. Falling back to simulator.")
            return await cls._simulated_embedding(text)

    @classmethod
    async def _simulated_embedding(cls, text: str) -> List[float]:
        """
        Generates a deterministic vector of 768 dimensions using hashing,
        so that similarity calculations behave realistically.
        """
        import hashlib
        vector = []
        for i in range(768):
            h = hashlib.md5(f"{text}_{i}".encode('utf-8')).hexdigest()
            # float value between -1 and 1
            val = (int(h[:8], 16) / 4294967295.0) * 2 - 1
            vector.append(val)
        return vector

    @classmethod
    async def generate(cls, prompt: str, system_instruction: Optional[str] = None, json_mode: bool = False) -> str:
        client = cls.get_client()
        
        if client is None:
            # Return smart simulated fallback
            return await cls._simulated_ai(prompt, system_instruction, json_mode)
            
        try:
            # Run the synchronous SDK call in an executor thread
            def run_call():
                config = {}
                if system_instruction:
                    config["system_instruction"] = system_instruction
                if json_mode:
                    config["response_mime_type"] = "application/json"
                    
                # Using gemini-1.5-flash as the standard stable model
                response = client.models.generate_content(
                    model='gemini-1.5-flash',
                    contents=prompt,
                    config=config
                )
                return response.text
                
            return await asyncio.to_thread(run_call)
        except Exception as e:
            print(f"Gemini API call failed: {e}. Falling back to simulator.")
            return await cls._simulated_ai(prompt, system_instruction, json_mode)

    @classmethod
    async def _simulated_ai(cls, prompt: str, system_instruction: Optional[str], json_mode: bool) -> str:
        """
        Simulates AI responses based on common templates when GEMINI_API_KEY is not set or fails.
        """
        await asyncio.sleep(0.5) # Simulate API latency
        prompt_lower = prompt.lower()
        
        if json_mode:
            # Determine which JSON output to simulate
            if "plan" in prompt_lower or "coordinate" in prompt_lower or "intent" in prompt_lower:
                return """{
                    "intent": "general",
                    "plan": "Review current resume, search relevant jobs, evaluate skills, and construct a personalized study guide.",
                    "agents": ["resume", "job", "learning", "interview"],
                    "response": "Sure! I can help you with your career goals. Let's start by checking your resume, identifying matching jobs, building a learning plan, and preparing you for mock interviews."
                }"""
            elif "ats" in prompt_lower or "score" in prompt_lower:
                return """{
                    "score": 78,
                    "matching_skills": ["Python", "FastAPI", "SQL", "Git"],
                    "missing_skills": ["Docker", "LangGraph", "Next.js"],
                    "suggestions": [
                        "Add Docker containers experience to your project bullet points.",
                        "Learn LangGraph for agentic workflow building.",
                        "Add details about React/Next.js frontend development if relevant."
                    ]
                }"""
            elif "roadmap" in prompt_lower or "day" in prompt_lower:
                return """{
                    "title": "30-Day Technical Upskilling Roadmap",
                    "weeks": [
                        {
                            "week": 1,
                            "title": "Advanced Python & APIs",
                            "topics": ["Asynchronous programming in Python", "FastAPI routing and models"],
                            "resources": [
                                {"title": "FastAPI Tutorial (YouTube)", "url": "https://youtube.com"},
                                {"title": "Awesome-FastAPI Github Repo", "url": "https://github.com"}
                            ],
                            "weekly_project": "Build an asynchronous CRUD API using FastAPI."
                        },
                        {
                            "week": 2,
                            "title": "Containerization & Tools",
                            "topics": ["Docker images and volumes", "Docker Compose for multi-container deployments"],
                            "resources": [
                                {"title": "Docker for Beginners Video", "url": "https://youtube.com"},
                                {"title": "Play with Docker Labs", "url": "https://docker.com"}
                            ],
                            "weekly_project": "Containerize your FastAPI application and connect it to a PostgreSQL database."
                        },
                        {
                            "week": 3,
                            "title": "Next.js & Frontend Core",
                            "topics": ["React Hooks and Server Actions", "Next.js App Router layouts"],
                            "resources": [
                                {"title": "Vercel Next.js Learn", "url": "https://nextjs.org"},
                                {"title": "Next.js Boilerplates", "url": "https://github.com"}
                            ],
                            "weekly_project": "Develop a dashboard UI in Next.js that interacts with the backend."
                        },
                        {
                            "week": 4,
                            "title": "Advanced Agentic Workflows",
                            "topics": ["LangGraph states and routing", "Deploying APIs to Render/Vercel"],
                            "resources": [
                                {"title": "LangGraph Quickstart", "url": "https://github.com"},
                                {"title": "Multi-Agent Repository", "url": "https://github.com"}
                            ],
                            "weekly_project": "Create a simple multi-agent flow and deploy it."
                        }
                    ]
                }"""
            elif "job" in prompt_lower or "rank" in prompt_lower:
                return """[
                    {
                        "id": "job_1",
                        "title": "Machine Learning Engineer Intern",
                        "company": "NeuroTech AI",
                        "location": "Remote",
                        "salary": "12 LPA",
                        "match_percentage": 94,
                        "fit_reason": "Excellent match based on your Python and Scikit-Learn background. Skill gap: PyTorch."
                    },
                    {
                        "id": "job_3",
                        "title": "Backend Developer (FastAPI & LangGraph)",
                        "company": "AgenticFlow",
                        "location": "Remote",
                        "salary": "15 LPA",
                        "match_percentage": 88,
                        "fit_reason": "Matches your FastAPI and SQL experience closely. Skill gap: Docker, LangGraph."
                    },
                    {
                        "id": "job_5",
                        "title": "Full Stack Engineer",
                        "company": "SaaSify Inc",
                        "location": "Remote",
                        "salary": "10 LPA",
                        "match_percentage": 82,
                        "fit_reason": "Matches your general backend profile. Skill gap: Next.js frontend."
                    }
                ]"""
            elif "interview" in prompt_lower or "question" in prompt_lower:
                # If evaluating a single answer
                if "user's answer" in prompt_lower or "user_answer" in prompt_lower:
                    # Dynamic Regex extraction from prompt
                    question_match = re.search(r"Question:\s*(.*?)\s*User's Answer:", prompt, re.DOTALL | re.IGNORECASE)
                    if not question_match:
                        question_match = re.search(r"Question:\s*(.*?)\s*User", prompt, re.DOTALL | re.IGNORECASE)
                        
                    answer_match = re.search(r"User's Answer:\s*(.*?)\s*Please evaluate", prompt, re.DOTALL | re.IGNORECASE)
                    if not answer_match:
                        answer_match = re.search(r"User's Answer:\s*(.*)", prompt, re.DOTALL | re.IGNORECASE)
                        
                    question_text = question_match.group(1).strip() if question_match else "the interview question"
                    answer_text = answer_match.group(1).strip() if answer_match else ""
                    
                    word_count = len(answer_text.split())
                    
                    # Rule-based dynamic evaluation
                    if word_count < 15:
                        score = 42
                        feedback = f"Your response is very brief ({word_count} words). An interviewer expects you to elaborate on the context, your specific contributions, and the final project result."
                        suggestions = "Use the STAR framework. Describe the Situation, the Task at hand, the Action you took, and the final Result. Try to write at least 3-4 descriptive sentences."
                    elif word_count < 40:
                        score = 65
                        feedback = f"You gave a direct response ({word_count} words), but it lacks technical depth, action verbs, and quantitative outcome details."
                        suggestions = "Detail the exact frameworks or tools you utilized (e.g. FastAPI, Docker, Next.js). Explain how you solved the problem, and provide a result metric (e.g. performance speedups or time saved)."
                    else:
                        # Calculate a score based on keyword richness
                        tech_kws = ["fastapi", "docker", "next.js", "react", "git", "sql", "postgres", "mongodb", "aws", "gcp"]
                        action_kws = ["optimized", "designed", "scaled", "built", "implemented", "resolved", "debugged", "integrated"]
                        result_kws = ["percent", "%", "reduced", "improved", "saved", "increased", "boosted"]
                        
                        matched_tech = [kw for kw in tech_kws if kw in answer_text.lower()]
                        matched_action = [kw for kw in action_kws if kw in answer_text.lower()]
                        matched_result = [kw for kw in result_kws if kw in answer_text.lower()]
                        
                        # Base score + bonus for keyword matches
                        score = 72 + min(len(matched_tech) * 3, 9) + min(len(matched_action) * 3, 9) + min(len(matched_result) * 4, 8)
                        score = min(score, 96) # limit to 96 max
                        
                        sug_list = []
                        if not matched_result:
                            sug_list.append("Add quantitative results (e.g. 'reduced API response times by 30%' or 'increased code coverage to 90%') to prove impact.")
                        if not matched_tech:
                            sug_list.append("Specify the exact technologies and software tools you worked with to demonstrate hands-on mastery.")
                        if not matched_action:
                            sug_list.append("Use more proactive action verbs (e.g. 'architected', 'optimized') to emphasize your individual contributions.")
                            
                        if not sug_list:
                            sug_list.append("Excellent answer structure! You successfully integrated technical details, action verbs, and outcome metrics.")
                            
                        feedback = f"Strong response! You provided a detailed description of your experience ({word_count} words) with solid technical terms and logical structure."
                        suggestions = " ".join(sug_list)
                        
                    model_answer = f"An exemplary response would be: 'In my previous project, when handling queries related to {question_text.lower().rstrip('?')}, we implemented a containerized FastAPI service. By designing optimized database indices and setting up query caching, we reduced API latencies by 35% and successfully scaled the throughput to support 10k monthly active users.'"
                    
                    result = {
                        "score": score,
                        "feedback": feedback,
                        "suggestions": suggestions,
                        "model_answer": model_answer
                    }
                    return json.dumps(result)
                # Else generating a list of questions
                return """[
                    {
                        "id": "q_1",
                        "question": "Can you explain how dependency injection works in FastAPI and how you would utilize it for database connections?",
                        "category": "Technical",
                        "difficulty": "Medium"
                    },
                    {
                        "id": "q_2",
                        "question": "How do you optimize slow queries in a PostgreSQL database under load?",
                        "category": "Technical",
                        "difficulty": "Hard"
                    },
                    {
                        "id": "q_3",
                        "question": "Describe a time when you had to adapt to a major change in project requirements mid-sprint. How did you handle it?",
                        "category": "HR",
                        "difficulty": "Easy"
                    }
                ]"""
            elif "github" in prompt_lower or "repository" in prompt_lower or "readme" in prompt_lower:
                return """{
                    "username": "candidate_developer",
                    "profile_score": 82,
                    "language_distribution": {"Python": 70, "JavaScript": 20, "CSS": 10},
                    "repositories": [
                        {
                            "name": "fastapi-agent-orchestrator",
                            "stars": 12,
                            "readme_grade": "B",
                            "feedback": "The API logic is well-structured, but the repository lacks setup instructions and Docker files in the README.",
                            "why_suggestion": "Recruiters and hiring managers expect to see concrete instructions on how to install and boot up your APIs in under 60 seconds."
                        },
                        {
                            "name": "nextjs-dashboard-premium",
                            "stars": 8,
                            "readme_grade": "A",
                            "feedback": "Visual design looks premium. Consider adding a live hosted link in the repository description.",
                            "why_suggestion": "Most recruiters won't clone your repository to run it locally; a live url gives them instant access to see your UX designs."
                        },
                        {
                            "name": "ml-model-deployment",
                            "stars": 5,
                            "readme_grade": "C",
                            "feedback": "Good inference script, but documentation lacks performance benchmarks (e.g. latency metrics).",
                            "why_suggestion": "Highlighting performance metrics proves that you understand optimization constraints, which is crucial for Machine Learning roles."
                        }
                    ],
                    "overall_recommendations": [
                        {
                            "text": "Add visual architecture diagrams (such as Mermaid graphs) in your READMEs.",
                            "why_suggestion": "Diagrams convey complex backend structures clearly during a brief 10-second review."
                        },
                        {
                            "text": "Pins your top repositories and ensure all of them have clear license files.",
                            "why_suggestion": "Clean open-source licensing displays developer professionalism and corporate compliance awareness."
                        }
                    ]
                }"""
            else:
                return '{"message": "Simulated AI response in JSON mode."}'
        else:
            # Text responses
            if "machine learning" in prompt_lower:
                return "To get a Machine Learning Internship, you should focus on solidifying your Python skills, understanding data libraries (Pandas, Numpy), training core models (Scikit-Learn, PyTorch), and deploying models via FastAPI/Docker."
            return "Based on your request, I suggest reviewing your resume ATS compatibility first, then looking at matched roles and setting up a learning plan for missing skills."
