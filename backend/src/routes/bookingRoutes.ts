import { Router } from 'express';
import { BookingController } from '../controllers/BookingController';
import { authMiddleware } from '../middlewares/authMiddleware';

export function createBookingRoutes(bookingController: BookingController): Router {
  const router = Router();

  router.use(authMiddleware);

  router.get('/me', bookingController.myBookings);
  router.post('/:id/cancel', bookingController.cancel);

  return router;
}
