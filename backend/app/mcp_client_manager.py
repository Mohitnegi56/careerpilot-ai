import asyncio
import os
import sys
from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client

class MCPClientManager:
    _session = None
    _client_context = None
    _lock = asyncio.Lock()

    @classmethod
    async def get_session(cls) -> ClientSession:
        async with cls._lock:
            if cls._session is None:
                await cls.start_server()
            return cls._session

    @classmethod
    async def start_server(cls):
        # Locate server.py
        # Current file is backend/app/mcp_client_manager.py
        # server.py is at mcp_server/server.py
        base_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
        server_path = os.path.join(base_dir, "mcp_server", "server.py")
        
        if not os.path.exists(server_path):
            raise FileNotFoundError(f"MCP Server script not found at {server_path}")
            
        print(f"Starting MCP Server subprocess: {sys.executable} {server_path}")
        
        # Define stdio server parameters
        server_params = StdioServerParameters(
            command=sys.executable,
            args=[server_path],
            env=os.environ.copy()
        )
        
        # Initialize stdio client
        cls._client_context = stdio_client(server_params)
        read, write = await cls._client_context.__aenter__()
        
        cls._session = ClientSession(read, write)
        await cls._session.__aenter__()
        await cls._session.initialize()
        print("MCP Server subprocess successfully started and initialized!")

    @classmethod
    async def stop_server(cls):
        async with cls._lock:
            if cls._session:
                try:
                    await cls._session.__aexit__(None, None, None)
                except Exception as e:
                    print(f"Error closing session: {e}")
                cls._session = None
            if cls._client_context:
                try:
                    await cls._client_context.__aexit__(None, None, None)
                except Exception as e:
                    print(f"Error closing transport context: {e}")
                cls._client_context = None
            print("MCP Server subprocess stopped.")
