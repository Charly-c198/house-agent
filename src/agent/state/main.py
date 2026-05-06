from typing import TypedDict

from langgraph.graph import MessagesState


class State(MessagesState):
    user_reference: str
    user_intent:str

class NeedReserveOutput(TypedDict):
    reserve: str
