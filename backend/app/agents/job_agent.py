import json
from typing import List, Dict, Any
from backend.app.agents.llm import LLMHelper
from backend.app.tools.job_search import search_jobs

class JobAgent:
    def __init__(self):
        self.system_instruction = (
            "You are the Job Match Agent, an expert recruiter.\n"
            "Your task is to take a user's skills/resume, a list of available jobs, "
            "and rank the jobs in order of suitability for this user.\n"
            "For each job, calculate a match percentage (incorporating the pre-calculated semantic_score if provided) and write a 1-sentence explanation of why it fits and what the skill gap is.\n"
            "Return a JSON list of ranked jobs, where each job contains:\n"
            "1. 'id': The job ID\n"
            "2. 'title': Job title\n"
            "3. 'company': Company name\n"
            "4. 'location': Job location\n"
            "5. 'salary': Salary details\n"
            "6. 'match_percentage': Integer between 0 and 100\n"
            "7. 'fit_reason': Explains why the user matches and what they need to learn.\n"
            "8. 'why_reason': A detailed Explainable AI rationale explaining 'Why this suggestion?' to build candidate trust."
        )

    async def match_jobs(self, resume_text: str, query: str, location: str = "Remote") -> List[Dict[str, Any]]:
        # 1. Fetch available jobs using the MCP tool
        jobs = await search_jobs(query, location)
        
        if not jobs:
            return []
            
        # Calculate embeddings and semantic similarity
        scored_jobs = []
        try:
            resume_emb = await LLMHelper.get_embedding(resume_text[:2000])
            for job in jobs:
                job_content = f"{job['title']} at {job['company']}. {job['description']}. Skills: {', '.join(job['skills_required'])}"
                job_emb = await LLMHelper.get_embedding(job_content)
                
                # Cosine similarity
                dot_product = sum(x*y for x, y in zip(resume_emb, job_emb))
                norm_r = sum(x*x for x in resume_emb) ** 0.5
                norm_j = sum(y*y for y in job_emb) ** 0.5
                similarity = dot_product / (norm_r * norm_j) if norm_r > 0 and norm_j > 0 else 0.0
                
                # Scale similarity to percentage (typically cosine similarities are 0.5-0.95)
                # Map 0.4 -> 40%, 0.85 -> 95%
                pct = int(30 + (similarity - 0.3) * 120)
                pct = max(min(pct, 97), 35)
                
                scored_jobs.append((job, pct))
                
            # Sort jobs by semantic match percentage
            scored_jobs.sort(key=lambda x: x[1], reverse=True)
            
            # Prepare jobs list for LLM analysis with semantic match percentages pre-filled
            jobs_for_llm = []
            for job, pct in scored_jobs:
                j_copy = job.copy()
                j_copy["semantic_score"] = pct
                jobs_for_llm.append(j_copy)
                
        except Exception as e:
            print(f"Error doing semantic job matching embeddings: {e}")
            jobs_for_llm = jobs
            scored_jobs = [(j, 75 - i*5) for i, j in enumerate(jobs)]
            
        # 2. Enrich and explain using LLM
        prompt = (
            f"Candidate Profile Summary/Resume:\n{resume_text[:2000]}\n\n"
            f"Available Jobs (with computed semantic_scores):\n{json.dumps(jobs_for_llm)}\n\n"
            "Rank these jobs for the candidate. Use the semantic_scores as the primary signal for match_percentage."
        )
        
        response_text = await LLMHelper.generate(
            prompt=prompt,
            system_instruction=self.system_instruction,
            json_mode=True
        )
        
        try:
            res = json.loads(response_text)
            if not isinstance(res, list) or not res:
                raise ValueError("Expected a non-empty list from Job Agent")
            for item in res:
                if not isinstance(item, dict):
                    raise ValueError("List elements must be dictionaries")
                required = ["id", "title", "company", "location", "salary", "match_percentage", "fit_reason", "why_reason"]
                if not all(k in item for k in required):
                    raise ValueError(f"Missing keys in job item: {required}")
            return res
        except Exception as e:
            print(f"Error parsing job agent output: {e}")
            # Fallback ranking (just return mock ranked items with explanation)
            ranked_jobs = []
            for idx, (job, pct) in enumerate(scored_jobs):
                ranked_jobs.append({
                    "id": job["id"],
                    "title": job["title"],
                    "company": job["company"],
                    "location": job["location"],
                    "salary": job["salary"],
                    "match_percentage": pct,
                    "fit_reason": f"Semantic match based on your skills in {', '.join(job['skills_required'][:2])}.",
                    "why_reason": f"This suggestion is generated because your resume contains skills that closely align with the core requirements of {job['title']} at {job['company']}."
                })
            return ranked_jobs

    async def generate_cover_letter(self, resume_text: str, job_title: str, company: str, job_desc: str) -> str:
        prompt = (
            f"Candidate Resume:\n{resume_text[:2000]}\n\n"
            f"Job Details: {job_title} at {company}\n"
            f"Job Description: {job_desc}\n\n"
            "Write a highly professional, tailored cover letter. Keep it engaging, "
            "concise (approx. 250-300 words), and highlight why the candidate's skills "
            "make them an excellent fit. Use placeholders for contact details if needed."
        )
        
        return await LLMHelper.generate(
            prompt=prompt,
            system_instruction="You are a professional cover letter writer. Deliver only the cover letter text, no metadata."
        )
