const HouseThread = (function () {
    const STORAGE_KEY = 'house_agent_threads';
    const ACTIVE_KEY = 'house_agent_active_thread';

    let threads = [];
    let currentThreadId = null;

    function load() {
        try {
            const stored = localStorage.getItem(STORAGE_KEY);
            threads = stored ? JSON.parse(stored) : [];
            currentThreadId = localStorage.getItem(ACTIVE_KEY);
        } catch {
            threads = [];
            currentThreadId = null;
        }
    }

    function save() {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(threads));
        if (currentThreadId) {
            localStorage.setItem(ACTIVE_KEY, currentThreadId);
        }
    }

    function addThread(threadId, label) {
        threads.unshift({ id: threadId, label: label || '新会话' });
        currentThreadId = threadId;
        save();
        render();
    }

    function getActiveThreadId() {
        return currentThreadId;
    }

    async function switchTo(threadId) {
        HouseChat.abortCurrent();
        currentThreadId = threadId;
        save();
        render();
        HouseChat.clearMessages();

        try {
            const state = await HouseAPI.getThreadState(threadId);
            const values = state.values || {};
            const messages = values.messages || [];
            HouseChat.renderMessages(messages);

            if (state.tasks && state.tasks.length > 0) {
                for (const task of state.tasks) {
                    if (task.interrupts && task.interrupts.length > 0) {
                        const interruptValue = task.interrupts[0].value;
                        const userId = document.getElementById('input-user-id').value || 'default_user';
                        HouseInterrupt.detectAndHandleInterrupt(
                            interruptValue, threadId, userId,
                            (answer) => handleResume(threadId, answer, userId)
                        );
                        break;
                    }
                }
            }
        } catch (e) {
            console.error('Failed to load thread state:', e);
            HouseChat.showWelcome();
        }
    }

    async function handleResume(threadId, answer, userId) {
        HouseChat.setLoading(true);
        try {
            const response = await HouseAPI.resumeInterrupt(threadId, answer, userId);
            await HouseChat.processStream(response, threadId, userId);
        } catch (e) {
            console.error('Resume error:', e);
            HouseChat.appendSystemMessage('连接中断，请重试。');
            HouseChat.setLoading(false);
        }
    }

    function updateLabel(threadId, label) {
        const thread = threads.find(t => t.id === threadId);
        if (thread) {
            thread.label = label.slice(0, 25) || '新会话';
            save();
            render();
        }
    }

    function render() {
        const list = document.getElementById('thread-list');
        list.innerHTML = '';

        for (const thread of threads) {
            const li = document.createElement('li');
            li.textContent = thread.label;
            li.dataset.threadId = thread.id;
            if (thread.id === currentThreadId) {
                li.className = 'active';
            }
            li.addEventListener('click', () => switchTo(thread.id));
            list.appendChild(li);
        }
    }

    async function createNew() {
        try {
            const result = await HouseAPI.createThread();
            const threadId = result.thread_id;
            addThread(threadId);
            await switchTo(threadId);
            return threadId;
        } catch (e) {
            console.error('Failed to create thread:', e);
            return null;
        }
    }

    return { load, addThread, getActiveThreadId, switchTo, updateLabel, render, createNew };
})();
