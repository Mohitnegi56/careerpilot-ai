import json
from typing import List
from backend.app.mcp_client_manager import MCPClientManager

async def web_search(query: str) -> List[str]:
    """
    Performs web search simulation by calling the MCP server.
    """
    try:
        session = await MCPClientManager.get_session()
        result = await session.call_tool("search_web", arguments={"query": query})
        if result and result.content:
            return json.loads(result.content[0].text)
        return []
    except Exception as e:
        print(f"Error calling search_web MCP tool: {str(e)}")
        return []
