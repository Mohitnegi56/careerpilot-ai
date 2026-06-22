import json
from typing import Dict, List, Any
from backend.app.mcp_client_manager import MCPClientManager

async def fetch_learning_resources(skills: List[str]) -> Dict[str, Any]:
    """
    Retrieves educational resources for a list of skills by calling the MCP server.
    """
    try:
        session = await MCPClientManager.get_session()
        result = await session.call_tool("get_learning_resources", arguments={"skills": skills})
        if result and result.content:
            return json.loads(result.content[0].text)
        return {}
    except Exception as e:
        print(f"Error calling get_learning_resources MCP tool: {str(e)}")
        return {}

async def check_skill_gap(resume_text: str, target_role: str) -> Dict[str, Any]:
    """
    Evaluates missing skills against a target role by calling the MCP server.
    """
    try:
        session = await MCPClientManager.get_session()
        result = await session.call_tool(
            "calculate_skill_gap", 
            arguments={"resume_text": resume_text, "target_role": target_role}
        )
        if result and result.content:
            return json.loads(result.content[0].text)
        return {"error": "No content returned from MCP calculate_skill_gap tool."}
    except Exception as e:
        return {"error": f"Error calling calculate_skill_gap MCP tool: {str(e)}"}
