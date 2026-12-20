"""LangGraph workflow: classify -> specialised agent (with tools)."""
from typing import Any, TypedDict

from google.genai import types
from langgraph.graph import END, StateGraph

from app.agents import llm
from app.agents.prompts import AGENT_NAMES, AGENT_PROMPTS, ROUTER_PROMPT
from app.agents.tools import build_tools


class AgentState(TypedDict):
    message: str
    history: list[dict]
    agent: str
    response: str
    db: Any
    user: Any
    store_id: int


def _to_contents(history: list[dict], message: str) -> list[types.Content]:
    contents = [
        types.Content(role="user" if m["role"] == "user" else "model", parts=[types.Part(text=m["content"])])
        for m in history
    ]
    contents.append(types.Content(role="user", parts=[types.Part(text=message)]))
    return contents


def _previous_agent(history: list[dict]) -> str | None:
    for m in reversed(history):
        if m.get("agent") in AGENT_NAMES:
            return m["agent"]
    return None


def classify_node(state: AgentState) -> dict:
    fallback = _previous_agent(state["history"]) or "shopping"
    try:
        raw = llm.generate(
            _to_contents(state["history"][-4:], state["message"]),
            system_instruction=ROUTER_PROMPT, temperature=0.0, retries=2,
        )
        choice = raw.strip().lower().split()[0].strip(".,:;\"'") if raw.strip() else ""
    except Exception:
        choice = ""
    return {"agent": choice if choice in AGENT_NAMES else fallback}


def agent_node(state: AgentState) -> dict:
    name = state["agent"]
    toolbox = build_tools(state["db"], state["user"], state["store_id"])
    text = llm.generate(
        _to_contents(state["history"], state["message"]),
        system_instruction=AGENT_PROMPTS[name],
        tools=toolbox[name],
    )
    return {"response": text}


def _build():
    g = StateGraph(AgentState)
    g.add_node("route", classify_node)
    g.add_node("respond", agent_node)
    g.set_entry_point("route")
    g.add_edge("route", "respond")
    g.add_edge("respond", END)
    return g.compile()


_graph = _build()


def run_agents(*, db, user, store_id: int, message: str, history: list[dict]) -> dict:
    result = _graph.invoke({
        "message": message, "history": history, "agent": "shopping", "response": "",
        "db": db, "user": user, "store_id": store_id,
    })
    return {"agent": result["agent"], "response": result["response"]}
