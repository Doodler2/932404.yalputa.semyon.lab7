const express = require('express');
const { getPhotos, addPhoto, updateOrder, deletePhoto } = require('./db');

const app = express();
app.use(express.json());

app.get('/api/photos', (req, res) => {
  const album = req.query.album_id;
  if (album !== undefined && (typeof album !== 'string' || !/^\d+$/.test(album))) {
    return res.status(400).json({ error: 'Некорректный album_id' });
  }
  res.json(getPhotos(album));
});

function checkOrder(req, res, next) {
  const order = req.body?.sort_order;
  if (!Number.isSafeInteger(order) || order < 0) {
    return res.status(400).json({ error: 'sort_order должен быть целым числом от 0' });
  }
  next();
}

app.post('/api/photos', checkOrder, (req, res) => {
  const { album_id, filename, caption = '' } = req.body;
  if (!Number.isSafeInteger(album_id) || album_id < 0 ||
      typeof filename !== 'string' || !filename.trim() || typeof caption !== 'string') {
    return res.status(400).json({ error: 'Проверьте album_id, filename и caption' });
  }
  res.status(201).json(addPhoto(req.body));
});

app.put('/api/photos/:id', checkOrder, (req, res) => {
  const photo = updateOrder(req.params.id, req.body.sort_order);
  if (!photo) return res.status(404).json({ error: 'Фото не найдено' });
  res.json(photo);
});

app.delete('/api/photos/:id', (req, res) => {
  if (!deletePhoto(req.params.id)) {
    return res.status(404).json({ error: 'Фото не найдено' });
  }
  res.sendStatus(204);
});


app.listen(3001, '127.0.0.1', () => {
  console.log('http://127.0.0.1:3001/api/photos');
});
