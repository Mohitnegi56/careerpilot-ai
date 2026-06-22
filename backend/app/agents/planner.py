import json
from typing import Dict, Any, List
from backend.app.agents.llm import LLMHelper

class PlannerAgent:
    def __init__(self):
        self.system_instruction = (
            "You are the Planner Agent, the coordinator of CareerPilot AI.\n"
            "Your job is to analyze the user's request, classify their career intent, "
            "break it down into specific actionable subtasks, and decide which sub-agents to trigger.\n"
            "Available sub-agents: 'resume' (for parsing/ATS/improvements), 'job' (for search & ranking), "
            "'interview' (for practice & evaluation), 'learning' (for roadmaps).\n"
            "Return a JSON object with the following fields:\n"
            "1. 'intent': A short summary of user's core intent (e.g., 'machine_learning_internship', 'frontend_developer')\n"
            "2. 'plan': A detailed step-by-step career readiness plan\n"
            "3. 'agents': A list of sub-agent names to execute (subset of ['resume', 'job', 'learning', 'interview'])\n"
            "4. 'response': A friendly conversational message explaining the plan to the user."
        )

    async def plan_workflow(self, user_query: str) -> Dict[str, Any]:
        prompt = f"User Request: '{user_query}'\nCreate a coordination plan."
        
        response_text = await LLMHelper.generate(
            prompt=prompt,
            system_instruction=self.system_instruction,
            json_mode=True
        )
        
        try:
            return json.loads(response_text)
        except Exception as e:
            # Safe parsing backup
            print(f"Error parsing planner agent output: {e}")
            return {
                "intent": "general",
                "plan": "Complete resume review, match jobs, detect skill gaps, build roadmap, and set up interviews.",
                "agents": ["resume", "job", "learning", "interview"],
                "response": "Here is what we should do: let's analyze your resume first, find jobs, create a learning roadmap, and practice mock interviews!"
            }
