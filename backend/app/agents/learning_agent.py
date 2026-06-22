import json
from typing import Dict, Any, List
from backend.app.agents.llm import LLMHelper
from backend.app.tools.learning_tool import check_skill_gap, fetch_learning_resources

class LearningAgent:
    def __init__(self):
        self.system_instruction = (
            "You are the Learning Agent, a senior educator and mentor.\n"
            "Your task is to take a list of skill gaps and design a weekly, 30-day (4-week) upskilling roadmap.\n"
            "For each week, define a clear theme, learning topics, and reference learning resources.\n"
            "Make the roadmap extremely action-oriented with a weekly project assignment.\n"
            "Return a JSON object containing:\n"
            "1. 'title': Title of the roadmap\n"
            "2. 'weeks': A list of 4 weekly plans. Each weekly plan must contain:\n"
            "   a. 'week': Integer (1 to 4)\n"
            "   b. 'title': Weekly focus theme\n"
            "   c. 'topics': List of specific concepts/technologies to master\n"
            "   d. 'weekly_project': A small hands-on project to build\n"
            "   e. 'resources': A list of study links (YouTube/GitHub/Courses) mapped to those skills."
        )

    async def generate_roadmap(self, resume_text: str, target_role: str) -> Dict[str, Any]:
        # 1. Identify skill gaps using the MCP skill gap tool
        gap_data = await check_skill_gap(resume_text, target_role)
        missing_skills = gap_data.get("missing", ["FastAPI", "Docker", "LangGraph"])
        
        # If missing list is empty, mock some advanced topics so they still get a roadmap
        if not missing_skills:
            missing_skills = ["Advanced Backend Scaling", "System Design", "Cloud Infrastructure (AWS/Docker)"]
            
        # 2. Get curated learning resources from MCP tool
        resources = await fetch_learning_resources(missing_skills)
        
        # 3. Create the 30-day study roadmap using LLM
        prompt = (
            f"Target Role: {target_role}\n"
            f"Missing Skills: {', '.join(missing_skills)}\n"
            f"Curated Resource Suggestions: {json.dumps(resources)}\n"
            "Generate a highly professional, weekly 30-day roadmap."
        )
        
        response_text = await LLMHelper.generate(
            prompt=prompt,
            system_instruction=self.system_instruction,
            json_mode=True
        )
        
        try:
            res = json.loads(response_text)
            if "weeks" not in res or not isinstance(res["weeks"], list) or not res["weeks"]:
                raise ValueError("Parsed JSON does not contain a valid 'weeks' list")
            return res
        except Exception as e:
            print(f"Error parsing learning agent output: {e}")
            # Dynamic fallback
            weeks = []
            for i in range(1, 5):
                skill_index = (i - 1) % len(missing_skills)
                skill = missing_skills[skill_index]
                weeks.append({
                    "week": i,
                    "title": f"Mastering {skill}",
                    "topics": [f"{skill} fundamentals", f"Building with {skill}", f"Best practices & deployment of {skill}"],
                    "weekly_project": f"Create a micro-project using {skill}",
                    "resources": [
                        {"title": f"Intro to {skill} on YouTube", "url": "https://youtube.com"},
                        {"title": f"Awesome {skill} on GitHub", "url": "https://github.com"}
                    ]
                })
                
            return {
                "title": f"30-Day {target_role} Upskilling Roadmap",
                "weeks": weeks
            }
