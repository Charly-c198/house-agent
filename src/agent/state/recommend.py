from langgraph.graph import MessagesState
from pydantic import Field  # 导入 Field 用于设置默认值

class RecommendState(MessagesState):
    # 用户偏好数据（共享主图状态）
    # 为什么？因为如果当用户提问：给我在西安租套房。
    # 此时问题中不包含预算信息，则可以通过历史偏好数据，进行设置！！增加智能化
    user_preferences: dict

    # 以下是用户输入的推荐的关键参数
    city: str = Field(default="未指定")
    budget_min: float = Field(default=0.0)
    budget_max: float = Field(default=0.0)
    district: str = Field(default="未指定")
    room_type: str = Field(default="未指定")
    orientation: str = Field(default="未指定")
    room_count: int = Field(default=5)
    others: str = Field(default="无")


# 获取推荐信息方法
def get_recommend_info(state: dict) -> str:
    info_prompt = """
提取用户期望推荐的房源信息如下：
- 城市: {city}
- 区域: {district}
- 预算: {budget_min} - {budget_max} 元/月
- 房屋类型: {room_type}
- 朝向: {orientation}
- 特殊要求: {others}
- 推荐数量: {room_count}
如果某些信息未指定，请使用合适的默认值或放宽条件。"""
    return info_prompt.format(
        city=state.get('city', '未指定'),
        district=state.get('district', '未指定'),
        budget_min=state.get('budget_min', '未指定'),
        budget_max=state.get('budget_max', '未指定'),
        room_type=state.get('room_type', '未指定'),
        orientation=state.get('orientation', '未指定'),
        others=state.get('others', '无'),
        room_count=state.get('room_count', 5)
    )
