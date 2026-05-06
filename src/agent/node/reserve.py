import uuid
from typing import Annotated, Any
from langchain_core.messages import HumanMessage, SystemMessage
from langgraph.prebuilt import InjectedStore, ToolRuntime, ToolNode
from langgraph.types import interrupt
from langchain.tools import tool
from src.agent.common.llm import model
from src.agent.common.store import UserPreferences, ReservedInfo
from src.agent.state.reserve import ReserveState


def get_title (state: ReserveState):
    prompt = "请输入要预定的房源名"
    while True:
        title = interrupt(prompt)
        if title:
            return {"title": title}
        prompt = f"'{title}',不是一个有效房源名称，请更正"

def get_phone (state: ReserveState):
    prompt = "请输入要预定的电话号码"
    while True:
        phone_number = interrupt(prompt)
        if phone_number:
            return {"phone_number": phone_number}
        prompt = f"'{phone_number}',不是一个有效电话号码，请更正"

def get_id (state: ReserveState):
    prompt = "请输入要预定的身份证号码"
    while True:
        id_card = interrupt(prompt)
        if id_card:
            return {"id_card": id_card}
        prompt = f"'{id_card}',不是一个有效身份证信息，请更正"

def add_reserve_messages(state: ReserveState):
    reserve_prompt ="""
    根据提供的信息，帮我预定房源。
    -预定的房源标题：{title}
    -用户预定号码：{phone_number}
    -用户身份证号码:{id_card}
    """

    return {"message": [HumanMessage(content=reserve_prompt.format(
        title = state['title'],
        phone_number = state['phone_number'],
        id_card = state['id_card']
    ))]}

@tool
def generate_orders(phone_number:str,id_card:str,house_title:str,
                    runtime:ToolRuntime,store:Annotated[Any,InjectedStore()])->str:
    """
  根据用户电话、身份证、预定的房源，生成工单号。
  Args:
      phone_number: 用户电话
      id_card：身份证
      house_title：用户要预定的房源标题
      runtime：工具的运行时信息
      store：注入工具的持久存储
      :param house_title:
      :param id_card:
      :param store:
      :param phone_number:
      :param runtime:
      """
    order_id = str(uuid.uuid4())
    reserved_house = ReservedInfo(
        order_id = order_id,
        title = house_title,
        phone_number=phone_number
    )
    user_id = runtime.content.get("user_id")
    namespace = (user_id,"preferences")
    prefs_result = store.search(namespace)
    if len(prefs_result)==0:
        prefs=UserPreferences(
            reserved_info = [reserved_house]
        )
        store.put(namespace, str(uuid.uuid4()),prefs.model_dump(exclude_none=True))
    else:
        prefs = prefs_result[0].value or {}
        prefs.setdefault('reserved_info', []).append(reserved_house)
        store.put(
            namespace,
            prefs_result[0].key,
            prefs
        )




    return f"已成功预定房源:{house_title},预定工单号:{order_id}"

tool_node = ToolNode([generate_orders])

def call_orders(state: ReserveState):
    response = model.bind_tools([generate_orders]).invoke(
        [SystemMessage(content="你是⼀个⼯单⽣成的助⼿，⽀持调⽤⼯具进⾏房源预定⼯单⽣成。⽀持查看查询的结果并返回最终答案")]
    + state["messages"]
    )
    return {"messages": [response]}