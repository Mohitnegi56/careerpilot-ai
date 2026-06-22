import json
from typing import List, Dict, Any
from backend.app.mcp_client_manager import MCPClientManager

async def search_jobs(query: str, location: str = "Remote") -> List[Dict[str, Any]]:
    """
    Searches for jobs matching query and location by calling the MCP server.
    """
    try:
        session = await MCPClientManager.get_session()
        result = await session.call_tool(
            "search_jobs", 
            arguments={"query": query, "location": location}
        )
        if result and result.content:
            return json.loads(result.content[0].text)
        return []
    except Exception as e:
        print(f"Error calling search_jobs MCP tool: {str(e)}")
        return []
