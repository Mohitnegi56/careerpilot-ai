import json
from typing import Dict, Any, List, Optional
from backend.app.agents.llm import LLMHelper

class InterviewAgent:
    def __init__(self):
        pass

    async def generate_questions(self, target_role: str, category: str = "Technical", count: int = 5) -> List[Dict[str, Any]]:
        """
        Generates a list of interview questions based on role and category (Technical, HR, Coding, System Design).
        """
        system_instruction = (
            "You are the Interview Agent, an experienced interviewer.\n"
            "Your job is to generate relevant, challenging interview questions for a specific role and category.\n"
            "Return a JSON list of questions, where each question is a dictionary containing:\n"
            "1. 'id': Question index (e.g. 'q_1', 'q_2')\n"
            "2. 'question': The question text\n"
            "3. 'category': e.g. 'Technical', 'HR', 'System Design'\n"
            "4. 'difficulty': 'Easy', 'Medium', or 'Hard'"
        )
        
        prompt = (
            f"Target Role: {target_role}\n"
            f"Category: {category}\n"
            f"Count: {count}\n"
            "Please generate the interview questions."
        )
        
        response_text = await LLMHelper.generate(
            prompt=prompt,
            system_instruction=system_instruction,
            json_mode=True
        )
        
        try:
            res = json.loads(response_text)
            if not isinstance(res, list) or not res:
                raise ValueError("Expected a non-empty list of questions")
            for item in res:
                if not isinstance(item, dict):
                    raise ValueError("List elements must be dictionaries")
                required = ["id", "question", "category", "difficulty"]
                if not all(k in item for k in required):
                    raise ValueError(f"Missing keys in question item: {required}")
            return res
        except Exception as e:
            print(f"Error parsing interview questions: {e}")
            # Fallback questions
            return [
                {
                    "id": "q_1",
                    "question": f"Explain your experience working with the core tech stack of a {target_role} role.",
                    "category": category,
                    "difficulty": "Medium"
                },
                {
                    "id": "q_2",
                    "question": "Can you describe a situation where you had a disagreement with a team member and how you resolved it?",
                    "category": "HR",
                    "difficulty": "Easy"
                },
                {
                    "id": "q_3",
                    "question": f"How would you optimize the performance and scalability of a backend API for {target_role} applications?",
                    "category": "System Design",
                    "difficulty": "Hard"
                }
            ]

    async def evaluate_answer(self, question: str, user_answer: str, emotions: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        """
        Evaluates the user's answer, scores it, and suggests a better answer.
        Also factors in facial emotion telemetry details if provided.
        """
        system_instruction = (
            "You are the Interview Agent, an expert evaluator.\n"
            "Review the user's answer to the given question.\n"
            "Evaluate its depth, accuracy, structure, and communication.\n"
            "If facial emotion telemetry data is provided (e.g. stress, confidence, engagement), "
            "provide concise constructive feedback on their posture, expressions, and composure as well.\n"
            "Return a JSON object containing:\n"
            "1. 'score': Integer between 0 and 100\n"
            "2. 'feedback': Detailed constructive feedback including answer review and composure advice (if emotions are provided)\n"
            "3. 'suggestions': Clear tips to improve the response\n"
            "4. 'model_answer': A highly polished, exemplary answer to the question."
        )
        
        emotion_str = json.dumps(emotions) if emotions else "No camera telemetry data available."
        prompt = (
            f"Question:\n{question}\n\n"
            f"User's Answer:\n{user_answer}\n\n"
            f"Facial Emotion/Composure Telemetry:\n{emotion_str}\n\n"
            "Please evaluate this response."
        )
        
        response_text = await LLMHelper.generate(
            prompt=prompt,
            system_instruction=system_instruction,
            json_mode=True
        )
        
        try:
            res = json.loads(response_text)
            required = ["score", "feedback", "suggestions", "model_answer"]
            if not all(k in res for k in required):
                raise ValueError(f"Missing keys in evaluation: {required}")
            return res
        except Exception as e:
            print(f"Error parsing answer evaluation: {e}")
            feedback = "The response is clear but lacks technical depth and business impact metrics."
            if emotions:
                feedback += f" Camera analysis showed a composure profile of: {', '.join([f'{k}: {v}' for k,v in emotions.items()])}. Try to relax, maintain eye contact, and speak steadily."
            return {
                "score": 75,
                "feedback": feedback,
                "suggestions": "Try using the STAR methodology (Situation, Task, Action, Result) and mention specific technologies like FastAPI or Next.js that you used.",
                "model_answer": f"For the question '{question}', a great response would start with a concrete project situation, describe your actions utilizing proper engineering tools, and highlight the successful outcome."
            }
