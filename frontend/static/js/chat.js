const HouseChat = (function () {
    let currentAbortController = null;

    function appendHumanMessage(content) {
        const container = document.getElementById('chat-messages');
        const msg = document.createElement('div');
        msg.className = 'message message--human';

        const avatar = document.createElement('div');
        avatar.className = 'message__avatar';
        avatar.textContent = 'U';

        const contentDiv = document.createElement('div');
        contentDiv.className = 'message__content';
        contentDiv.textContent = content;

        msg.appendChild(avatar);
        msg.appendChild(contentDiv);
        container.appendChild(msg);
        scrollToBottom();
    }

    function createAIMessageBubble() {
        const container = document.getElementById('chat-messages');
        const msg = document.createElement('div');
        msg.className = 'message message--ai';

        const avatar = document.createElement('div');
        avatar.className = 'message__avatar';
        avatar.textContent = 'A';

        const contentDiv = document.createElement('div');
        contentDiv.className = 'message__content';

        const textSpan = document.createElement('span');
        textSpan.className = 'ai-text';

        const cursor = document.createElement('span');
        cursor.className = 'streaming-cursor';

        contentDiv.appendChild(textSpan);
        contentDiv.appendChild(cursor);
        msg.appendChild(avatar);
        msg.appendChild(contentDiv);
        container.appendChild(msg);

        return { textSpan, cursor, contentDiv };
    }

    function appendToken(textSpan, token) {
        textSpan.textContent += token;
        scrollToBottom();
    }

    function finalizeAIMessage(textSpan, cursor) {
        if (cursor && cursor.parentNode) {
            cursor.remove();
        }
        if (textSpan) {
            textSpan.innerHTML = renderMarkdown(textSpan.textContent);
        }
        scrollToBottom();
    }

    function appendSystemMessage(content) {
        const container = document.getElementById('chat-messages');
        const msg = document.createElement('div');
        msg.className = 'message message--ai';

        const avatar = document.createElement('div');
        avatar.className = 'message__avatar';
        avatar.textContent = 'A';

        const contentDiv = document.createElement('div');
        contentDiv.className = 'message__content';
        contentDiv.innerHTML = renderMarkdown(content);

        msg.appendChild(avatar);
        msg.appendChild(contentDiv);
        container.appendChild(msg);
        scrollToBottom();
    }

    function renderMarkdown(text) {
        if (!text) return '';
        let html = text
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');
        html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
        html = html.replace(/\n/g, '<br>');
        return html;
    }

    function scrollToBottom() {
        const container = document.getElementById('chat-messages');
        requestAnimationFrame(() => {
            container.scrollTop = container.scrollHeight;
        });
    }

    function showWelcome() {
        const container = document.getElementById('chat-messages');
        container.innerHTML = '';
        const welcome = document.createElement('div');
        welcome.className = 'welcome';
        welcome.innerHTML = '<h3>欢迎使用房源推荐助手</h3><p>请问有什么可以帮您的？您可以告诉我您想在哪个城市租房、预算等信息。</p>';
        container.appendChild(welcome);
    }

    function clearMessages() {
        document.getElementById('chat-messages').innerHTML = '';
    }

    function abortCurrent() {
        if (currentAbortController) {
            currentAbortController.abort();
            currentAbortController = null;
        }
    }

    function setLoading(loading) {
        const input = document.getElementById('chat-input');
        const btn = document.querySelector('.chat__input-area button');
        input.disabled = loading;
        btn.disabled = loading;
        document.getElementById('chat-status').textContent = loading ? '正在回复...' : '';
    }

    async function processStream(response, threadId, userId) {
        const { textSpan, cursor } = createAIMessageBubble();
        let fullContent = '';
        let interrupted = false;
        let interruptValue = '';

        try {
            for await (const event of HouseAPI.parseSSEStream(response)) {
                const { event: eventType, data } = event;

                if (data && typeof data === 'object') {
                    if (data.__interrupt__) {
                        interrupted = true;
                        const interrupts = data.__interrupt__;
                        if (Array.isArray(interrupts) && interrupts.length > 0) {
                            interruptValue = interrupts[0].value || '';
                        }
                        break;
                    }

                    if (eventType && eventType.includes('events/')) {
                        const chunk = data.data && data.data.chunk;
                        if (chunk && chunk.content) {
                            fullContent += chunk.content;
                            appendToken(textSpan, chunk.content);
                        }
                    }
                }
            }
        } catch (e) {
            if (e.name === 'AbortError') return;
            console.error('Stream error:', e);
        }

        if (interrupted && interruptValue) {
            if (cursor && cursor.parentNode) cursor.remove();
            if (fullContent) {
                textSpan.innerHTML = renderMarkdown(fullContent);
            } else {
                const bubble = textSpan.closest('.message');
                if (bubble) bubble.remove();
            }
            HouseInterrupt.detectAndHandleInterrupt(
                interruptValue, threadId, userId,
                (answer) => handleResume(threadId, answer, userId)
            );
        } else {
            finalizeAIMessage(textSpan, cursor);
        }

        setLoading(false);
    }

    async function handleResume(threadId, answer, userId) {
        setLoading(true);
        try {
            currentAbortController = new AbortController();
            const response = await HouseAPI.resumeInterrupt(
                threadId, answer, userId, currentAbortController.signal
            );
            await processStream(response, threadId, userId);
        } catch (e) {
            if (e.name !== 'AbortError') {
                console.error('Resume error:', e);
                appendSystemMessage('连接中断，请重试。');
            }
            setLoading(false);
        }
    }

    async function sendMessage(content, threadId, userId) {
        if (!content.trim() || !threadId) return;

        const welcome = document.querySelector('.welcome');
        if (welcome) welcome.remove();

        appendHumanMessage(content);
        setLoading(true);

        try {
            currentAbortController = new AbortController();
            const response = await HouseAPI.sendMessage(
                threadId, content, userId, currentAbortController.signal
            );
            await processStream(response, threadId, userId);
        } catch (e) {
            if (e.name !== 'AbortError') {
                console.error('Send error:', e);
                appendSystemMessage('发送失败，请重试。');
            }
            setLoading(false);
        }
    }

    function renderMessages(messages) {
        clearMessages();
        if (!messages || messages.length === 0) {
            showWelcome();
            return;
        }
        for (const msg of messages) {
            if (msg.type === 'human' || msg.role === 'human') {
                const content = typeof msg.content === 'string' ? msg.content : JSON.stringify(msg.content);
                if (content) appendHumanMessage(content);
            } else if (msg.type === 'ai' || msg.role === 'ai' || msg.type === 'assistant') {
                const content = typeof msg.content === 'string' ? msg.content : '';
                if (content) appendSystemMessage(content);
            }
        }
    }

    return {
        sendMessage, appendHumanMessage, appendSystemMessage,
        showWelcome, clearMessages, abortCurrent, setLoading,
        renderMessages, scrollToBottom, processStream
    };
})();
