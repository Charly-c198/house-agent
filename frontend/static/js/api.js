const HouseAPI = (function () {
    const BASE = '/api';

    async function createThread() {
        const resp = await fetch(`${BASE}/threads`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({}),
        });
        return resp.json();
    }

    async function getThreadState(threadId) {
        const resp = await fetch(`${BASE}/threads/${threadId}/state`);
        return resp.json();
    }

    async function sendMessage(threadId, content, userId, signal) {
        const body = {
            assistant_id: 'house_agent',
            input: { messages: [{ role: 'human', content }] },
            config: { configurable: { user_id: userId } },
        };
        const resp = await fetch(`${BASE}/threads/${threadId}/runs/stream`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
            signal,
        });
        return resp;
    }

    async function resumeInterrupt(threadId, answer, userId, signal) {
        const body = {
            assistant_id: 'house_agent',
            command: { resume: answer },
            config: { configurable: { user_id: userId } },
        };
        const resp = await fetch(`${BASE}/threads/${threadId}/runs/stream`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
            signal,
        });
        return resp;
    }

    async function* parseSSEStream(response) {
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        try {
            while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                buffer += decoder.decode(value, { stream: true });
                const parts = buffer.split('\n\n');
                buffer = parts.pop();

                for (const part of parts) {
                    if (!part.trim()) continue;
                    const lines = part.split('\n');
                    let eventType = '';
                    let data = '';
                    for (const line of lines) {
                        if (line.startsWith('event: ')) {
                            eventType = line.slice(7);
                        } else if (line.startsWith('data: ')) {
                            data = line.slice(6);
                        }
                    }
                    if (data) {
                        try {
                            yield { event: eventType, data: JSON.parse(data) };
                        } catch {
                            yield { event: eventType, data: data };
                        }
                    }
                }
            }
        } finally {
            reader.releaseLock();
        }
    }

    return { createThread, getThreadState, sendMessage, resumeInterrupt, parseSSEStream };
})();
