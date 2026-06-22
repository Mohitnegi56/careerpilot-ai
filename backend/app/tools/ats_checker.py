import json
from typing import Dict, Any
from backend.app.mcp_client_manager import MCPClientManager

async def check_ats(resume_text: str, job_description: str) -> Dict[str, Any]:
    """
    Computes ATS score, matching skills, and missing skills by calling the MCP server.
    """
    try:
        session = await MCPClientManager.get_session()
        result = await session.call_tool(
            "calculate_ats", 
            arguments={"resume_text": resume_text, "job_description": job_description}
        )
        if result and result.content:
            return json.loads(result.content[0].text)
        return {"error": "No content returned from MCP calculate_ats tool."}
    except Exception as e:
        return {"error": f"Error calling calculate_ats MCP tool: {str(e)}"}
