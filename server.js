const express = require('express');
const path = require('path');

const app = express();
const PORT = 3000;

const quotes = [
    { text: 'Дизайн — это не то, как выглядит и ощущается. Дизайн — это то, как работает.', author: 'Стив Джобс', lang: 'ru' },
    { text: 'Хороший дизайн очевиден. Великий дизайн прозрачен.', author: 'Джо Калано', lang: 'ru' },
    { text: 'Простота — высшая форма изощрённости.', author: 'Леонардо да Винчи', lang: 'ru' },
    { text: 'Дизайн — это мысленный план компоновки элементов для достижения цели.', author: 'Пол Рэнд', lang: 'ru' },
    { text: 'Дизайн — это не украшение, это способ мышления.', author: 'Ялпута Семён', lang: 'ru' },
    { text: 'Design is not just what it looks like and feels like. Design is how it works.', author: 'Steve Jobs', lang: 'en' },
    { text: 'Good design is obvious. Great design is transparent.', author: 'Joe Sparano', lang: 'en' },
    { text: 'Simplicity is the ultimate sophistication.', author: 'Leonardo da Vinci', lang: 'en' },
    { text: 'Design is thinking made visual.', author: 'Saul Bass', lang: 'en' }
];

app.use(express.static(path.join(__dirname, 'public')));

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/about', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'about.html'));
});

app.get('/api/status', (req, res) => {
    res.json({
        status: 'ok',
        quotesCount: quotes.length,
        uptime: Math.round(process.uptime())
    });
});

app.get('/api/quote', (req, res) => {
    const lang = req.query.lang;
    let pool = quotes;
    if (lang) {
        pool = quotes.filter((q) => q.lang === String(lang).toLowerCase());
    }
    if (pool.length === 0) {
        return res.status(500).json({ error: 'No quotes available' });
    }
    const random = pool[Math.floor(Math.random() * pool.length)];
    res.json(random);
});

app.listen(PORT, () => {
    console.log('Сервер запущен: http://localhost:' + PORT);
});