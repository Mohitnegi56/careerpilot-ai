from backend.app.mcp_client_manager import MCPClientManager

async def parse_resume(pdf_path: str) -> str:
    """
    Parses a PDF resume file by sending it to the MCP server.
    """
    try:
        session = await MCPClientManager.get_session()
        result = await session.call_tool("parse_resume", arguments={"pdf_path": pdf_path})
        if result and result.content:
            return result.content[0].text
        return "Error: No content returned from MCP Resume Parser tool."
    except Exception as e:
        return f"Error calling parse_resume MCP tool: {str(e)}"
