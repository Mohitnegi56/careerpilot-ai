import json
from typing import Dict, Any
from backend.app.mcp_client_manager import MCPClientManager

async def read_github_profile(username: str) -> Dict[str, Any]:
    """
    Fetches GitHub profile metadata by calling the MCP server.
    """
    try:
        session = await MCPClientManager.get_session()
        result = await session.call_tool("fetch_github_profile", arguments={"username": username})
        if result and result.content:
            return json.loads(result.content[0].text)
        return {"error": "No content returned from MCP fetch_github_profile tool."}
    except Exception as e:
        return {"error": f"Error calling fetch_github_profile MCP tool: {str(e)}"}
