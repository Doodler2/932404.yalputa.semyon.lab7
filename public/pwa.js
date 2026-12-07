if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker
            .register('/sw.js')
            .then((reg) => console.log('Service Worker зарегистрирован:', reg.scope))
            .catch((err) => console.error('Ошибка регистрации SW:', err));
    });
}

function initQuote() {
    const quoteBtn = document.getElementById('quoteBtn');
    const quoteText = document.getElementById('quoteText');
    const quoteAuthor = document.getElementById('quoteAuthor');
    const quoteLang = document.getElementById('quoteLang');

    if (!quoteBtn || !quoteText || !quoteAuthor) {
        console.error('Элементы блока цитаты не найдены');
        return;
    }

    async function loadQuote() {
        quoteText.textContent = 'Загрузка...';
        quoteAuthor.textContent = '';
        let url = '/api/quote';
        if (quoteLang && quoteLang.value) {
            url += '?lang=' + encodeURIComponent(quoteLang.value);
        }
        try {
            const res = await fetch(url);
            const data = await res.json();
            if (!res.ok) {
                throw new Error(data.error || 'Ошибка сервера');
            }
            quoteText.textContent = '«' + data.text + '»';
            quoteAuthor.textContent = '— ' + data.author;
        } catch (e) {
            quoteText.textContent = 'Сервер недоступен, попробуйте позже.';
            console.error('Ошибка загрузки цитаты:', e);
        }
    }

    quoteBtn.addEventListener('click', loadQuote);
    loadQuote();
}

document.addEventListener('DOMContentLoaded', initQuote);