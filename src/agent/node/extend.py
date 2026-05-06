from langchain_core.messages import SystemMessage
from langgraph.graph import MessagesState
from src.agent.common.llm import model

def extend_node(state:MessagesState):
    response = model.invoke(
        [SystemMessage(content="你是⼀个乐于助⼈的助⼿，可以根据历史对话进⾏回复。")]
        + state["messages"]
    )
    return {
        "messages": [response]
    }
