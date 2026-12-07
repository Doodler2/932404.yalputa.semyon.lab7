const express = require('express');
const path = require('path');
const Database = require('better-sqlite3');

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const db = new Database(path.join(__dirname, 'database.db'));

db.exec(`
    CREATE TABLE IF NOT EXISTS photos (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        album_id INTEGER NOT NULL,
        filename TEXT NOT NULL,
        caption TEXT,
        sort_order INTEGER NOT NULL
    )
`);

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

const insertPhoto = db.prepare(`
    INSERT INTO photos (album_id, filename, caption, sort_order)
    VALUES (?, ?, ?, ?)
`);

const getAllPhotos = db.prepare(`
    SELECT * FROM photos ORDER BY sort_order ASC
`);

const getPhotosByAlbum = db.prepare(`
    SELECT * FROM photos WHERE album_id = ? ORDER BY sort_order ASC
`);

const getPhotoById = db.prepare(`
    SELECT * FROM photos WHERE id = ?
`);

const updatePhoto = db.prepare(`
    UPDATE photos SET sort_order = ? WHERE id = ?
`);

const deletePhoto = db.prepare(`
    DELETE FROM photos WHERE id = ?
`);

const reorderPhotos = db.prepare(`
    UPDATE photos SET sort_order = ? WHERE id = ?
`);

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/about', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'about.html'));
});

app.get('/api/status', (req, res) => {
    res.json({
        status: 'ok',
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

app.get('/api/photos', (req, res) => {
    const albumId = req.query.album_id;
    let photos;
    if (albumId) {
        photos = getPhotosByAlbum.all(parseInt(albumId));
    } else {
        photos = getAllPhotos.all();
    }
    res.json(photos);
});

app.post('/api/photos', (req, res) => {
    const { album_id, filename, caption, sort_order } = req.body;
    if (!album_id || !filename || sort_order === undefined) {
        return res.status(400).json({ error: 'Missing required fields' });
    }
    if (sort_order < 0) {
        return res.status(400).json({ error: 'sort_order cannot be negative' });
    }
    const result = insertPhoto.run(album_id, filename, caption, sort_order);
    res.status(201).json({ id: result.lastInsertRowid, album_id, filename, caption, sort_order });
});

app.put('/api/photos/:id', (req, res) => {
    const id = parseInt(req.params.id);
    const { sort_order } = req.body;
    if (sort_order === undefined) {
        return res.status(400).json({ error: 'sort_order is required' });
    }
    if (sort_order < 0) {
        return res.status(400).json({ error: 'sort_order cannot be negative' });
    }
    const photo = getPhotoById.get(id);
    if (!photo) {
        return res.status(404).json({ error: 'Photo not found' });
    }
    updatePhoto.run(sort_order, id);
    res.json({ id, album_id: photo.album_id, filename: photo.filename, caption: photo.caption, sort_order });
});

app.delete('/api/photos/:id', (req, res) => {
    const id = parseInt(req.params.id);
    const photo = getPhotoById.get(id);
    if (!photo) {
        return res.status(404).json({ error: 'Photo not found' });
    }
    const albumId = photo.album_id;
    const deletedOrder = photo.sort_order;
    const transaction = db.transaction(() => {
        deletePhoto.run(id);
        const remaining = getPhotosByAlbum.all(albumId);
        let newOrder = 1;
        for (const p of remaining) {
            if (p.sort_order > deletedOrder) {
                reorderPhotos.run(newOrder, p.id);
            }
            newOrder++;
        }
    });
    transaction();
    res.json({ message: 'Photo deleted and order updated' });
});

app.listen(PORT, () => {
    console.log('Сервер запущен: http://localhost:' + PORT);
});