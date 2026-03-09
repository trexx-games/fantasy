import { Router } from 'express';
import * as poolsController from '../controllers/pools.controller.js';
import * as betsController from '../controllers/bets.controller.js';
import * as ordersController from '../controllers/orders.controller.js';
import * as authController from '../controllers/auth.controller.js';
import * as commentsController from '../controllers/comments.controller.js';

const router = Router();

router.get('/pools', poolsController.listPools);
router.get('/pools/slug/:slug', poolsController.getPoolBySlug);
router.get('/pools/:eventId/comments', commentsController.listComments);
router.get('/pools/:id', poolsController.getPoolById);

router.post('/auth/credentials', authController.createCredentials);

router.post('/bets', betsController.placeBet);
router.post('/bets/signed', betsController.placeSignedBet);

router.get('/orders', ordersController.listOrders);
router.post('/orders', ordersController.listOrders);

export default router;
