const { DatabaseSync } = require('node:sqlite');
const path = require('node:path');

const db = new DatabaseSync(path.join(__dirname, 'photos.db'));
db.exec(`
  CREATE TABLE IF NOT EXISTS photos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    album_id INTEGER NOT NULL,
    filename TEXT NOT NULL,
    caption TEXT NOT NULL DEFAULT '',
    sort_order INTEGER NOT NULL CHECK (sort_order >= 0)
  )
`);


function getPhotos(albumId) {
  if (albumId === undefined) {
    return db.prepare('SELECT * FROM photos ORDER BY sort_order ASC, id').all();
  }
  return db.prepare(
    'SELECT * FROM photos WHERE album_id = ? ORDER BY sort_order ASC, id'
  ).all(albumId);
}

function addPhoto({ album_id, filename, caption = '', sort_order }) {
  return db.prepare(`
    INSERT INTO photos (album_id, filename, caption, sort_order)
    VALUES (?, ?, ?, ?) RETURNING *
  `).get(album_id, filename, caption, sort_order);
}

function updateOrder(id, order) {
  return db.prepare('UPDATE photos SET sort_order = ? WHERE id = ? RETURNING *')
    .get(order, id);
}

function deletePhoto(id) {
  db.exec('BEGIN');
  try {
    const photo = db.prepare('DELETE FROM photos WHERE id = ? RETURNING album_id').get(id);
    if (photo) {
      const remaining = getPhotos(photo.album_id);
      remaining.forEach((item, index) => updateOrder(item.id, index + 1));
    }
    db.exec('COMMIT');
    return Boolean(photo);
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

module.exports = { getPhotos, addPhoto, updateOrder, deletePhoto };
