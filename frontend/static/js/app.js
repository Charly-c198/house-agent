(function () {
    document.addEventListener('DOMContentLoaded', init);

    async function init() {
        HouseThread.load();

        const form = document.getElementById('chat-form');
        const input = document.getElementById('chat-input');
        const newThreadBtn = document.getElementById('btn-new-thread');

        form.addEventListener('submit', (e) => {
            e.preventDefault();
            handleSubmit();
        });

        newThreadBtn.addEventListener('click', async () => {
            await HouseThread.createNew();
        });

        const threads = JSON.parse(localStorage.getItem('house_agent_threads') || '[]');
        const activeId = localStorage.getItem('house_agent_active_thread');

        if (threads.length > 0 && activeId) {
            HouseThread.render();
            await HouseThread.switchTo(activeId);
        } else {
            await HouseThread.createNew();
        }
    }

    async function handleSubmit() {
        const input = document.getElementById('chat-input');
        const content = input.value.trim();
        if (!content) return;

        const threadId = HouseThread.getActiveThreadId();
        if (!threadId) return;

        const userId = document.getElementById('input-user-id').value || 'default_user';

        const threads = JSON.parse(localStorage.getItem('house_agent_threads') || '[]');
        const thread = threads.find(t => t.id === threadId);
        if (thread && thread.label === '新会话') {
            HouseThread.updateLabel(threadId, content);
        }

        input.value = '';
        await HouseChat.sendMessage(content, threadId, userId);
    }
})();
