import { Router } from 'express';
import {
  changeStage,
  create,
  getOne,
  list,
  remove,
  undoStage,
  update,
} from '../controllers/applicationController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

// Every application route needs a logged-in user.
router.use(requireAuth);

router.get('/', list);
router.post('/', create);
router.get('/:id', getOne);
router.put('/:id', update);
router.delete('/:id', remove);
router.patch('/:id/stage', changeStage);
router.post('/:id/stage/undo', undoStage);

export default router;
