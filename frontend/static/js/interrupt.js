const HouseInterrupt = (function () {
    function detectAndHandleInterrupt(interruptValue, threadId, userId, onResume) {
        if (interruptValue.includes('是否需要帮您预订房源')) {
            renderBinaryChoice(interruptValue, threadId, userId, onResume, '需要', '不需要');
        } else if (interruptValue.includes('为了给您推荐合适的房源')) {
            renderMissingInfoInput(interruptValue, threadId, userId, onResume);
        } else if (interruptValue.includes('请输入要预定的房源名')) {
            renderTextInput(interruptValue, threadId, userId, onResume, '房源名称');
        } else if (interruptValue.includes('请输入要预定的电话号码')) {
            renderTextInput(interruptValue, threadId, userId, onResume, '电话号码');
        } else if (interruptValue.includes('请输入要预定的身份证号码')) {
            renderTextInput(interruptValue, threadId, userId, onResume, '身份证号码');
        } else {
            renderTextInput(interruptValue, threadId, userId, onResume, '输入');
        }
    }

    function createCard(promptText) {
        const card = document.createElement('div');
        card.className = 'interrupt-card';

        const badge = document.createElement('div');
        badge.className = 'interrupt-card__badge';
        badge.textContent = '需要您的输入';
        card.appendChild(badge);

        const prompt = document.createElement('div');
        prompt.className = 'interrupt-card__prompt';
        prompt.textContent = promptText;
        card.appendChild(prompt);

        const actions = document.createElement('div');
        actions.className = 'interrupt-card__actions';
        card.appendChild(actions);

        return { card, actions };
    }

    function disableActions(actionsDiv) {
        const buttons = actionsDiv.querySelectorAll('button');
        const inputs = actionsDiv.querySelectorAll('input');
        buttons.forEach(b => b.disabled = true);
        inputs.forEach(i => i.disabled = true);
    }

    function renderBinaryChoice(promptText, threadId, userId, onResume, yesLabel, noLabel) {
        const container = document.getElementById('chat-messages');
        const { card, actions } = createCard(promptText);

        const yesBtn = document.createElement('button');
        yesBtn.className = 'btn btn--primary';
        yesBtn.textContent = yesLabel;

        const noBtn = document.createElement('button');
        noBtn.className = 'btn btn--outline';
        noBtn.textContent = noLabel;

        actions.appendChild(yesBtn);
        actions.appendChild(noBtn);
        container.appendChild(card);
        scrollToBottom();

        function handleClick(value) {
            disableActions(actions);
            HouseChat.appendHumanMessage(value);
            onResume(value);
        }

        yesBtn.addEventListener('click', () => handleClick(yesLabel));
        noBtn.addEventListener('click', () => handleClick(noLabel));
    }

    function renderTextInput(promptText, threadId, userId, onResume, placeholder) {
        const container = document.getElementById('chat-messages');
        const { card, actions } = createCard(promptText);

        const input = document.createElement('input');
        input.type = 'text';
        input.placeholder = `请输入${placeholder}...`;

        const submitBtn = document.createElement('button');
        submitBtn.className = 'btn btn--primary';
        submitBtn.textContent = '确认';

        actions.appendChild(input);
        actions.appendChild(submitBtn);
        container.appendChild(card);
        scrollToBottom();
        input.focus();

        function handleSubmit() {
            const value = input.value.trim();
            if (!value) return;
            disableActions(actions);
            HouseChat.appendHumanMessage(value);
            onResume(value);
        }

        submitBtn.addEventListener('click', handleSubmit);
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') handleSubmit();
        });
    }

    function renderMissingInfoInput(promptText, threadId, userId, onResume) {
        const container = document.getElementById('chat-messages');
        const { card, actions } = createCard(promptText);

        const input = document.createElement('input');
        input.type = 'text';
        input.placeholder = '例如：西安，预算2000-3000元/月';

        const submitBtn = document.createElement('button');
        submitBtn.className = 'btn btn--primary';
        submitBtn.textContent = '确认';

        const skipBtn = document.createElement('button');
        skipBtn.className = 'btn btn--outline';
        skipBtn.textContent = '不提供';

        actions.appendChild(input);
        actions.appendChild(submitBtn);
        actions.appendChild(skipBtn);
        container.appendChild(card);
        scrollToBottom();
        input.focus();

        function handleSubmit() {
            const value = input.value.trim();
            if (!value) return;
            disableActions(actions);
            HouseChat.appendHumanMessage(value);
            onResume(value);
        }

        function handleSkip() {
            disableActions(actions);
            HouseChat.appendHumanMessage('不提供');
            onResume('不提供');
        }

        submitBtn.addEventListener('click', handleSubmit);
        skipBtn.addEventListener('click', handleSkip);
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') handleSubmit();
        });
    }

    function scrollToBottom() {
        const container = document.getElementById('chat-messages');
        container.scrollTop = container.scrollHeight;
    }

    return { detectAndHandleInterrupt };
})();
