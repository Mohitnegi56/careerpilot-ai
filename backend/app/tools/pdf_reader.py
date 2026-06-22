from backend.app.mcp_client_manager import MCPClientManager

async def read_pdf(file_path: str) -> str:
    """
    General utility to extract text from any PDF by calling the MCP server.
    """
    try:
        session = await MCPClientManager.get_session()
        result = await session.call_tool("parse_resume", arguments={"pdf_path": file_path})
        if result and result.content:
            return result.content[0].text
        return "Error: No text extracted from PDF."
    except Exception as e:
        return f"Error calling parse_resume/pdf_reader MCP tool: {str(e)}"
