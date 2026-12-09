import { Router } from 'express';
import { listFolders, createFolder, deleteFolder } from '../services/store.js';

const router = Router();

router.get('/', async (_req, res) => {
  try {
    const folders = await listFolders();
    res.json({ folders });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const folder = await createFolder(req.body || {});
    res.status(201).json({ folder });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const ok = await deleteFolder(req.params.id);
    if (!ok) return res.status(404).json({ error: 'Folder not found' });
    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
