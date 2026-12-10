import { Router } from 'express';
import { BookingController } from '../controllers/BookingController';
import { EventController } from '../controllers/EventController';
import { adminMiddleware } from '../middlewares/adminMiddleware';
import { authMiddleware } from '../middlewares/authMiddleware';

export function createEventRoutes(
  eventController: EventController,
  bookingController: BookingController,
): Router {
  const router = Router();

  router.use(authMiddleware);

  router.get('/', eventController.listUpcoming);
  router.get('/search', eventController.search);
  router.get('/:id', eventController.getById);
  router.post('/', adminMiddleware, eventController.create);
  router.put('/:id', adminMiddleware, eventController.update);
  router.delete('/:id', adminMiddleware, eventController.remove);

  router.post('/:id/book', bookingController.book);
  router.post('/:id/add-seats', adminMiddleware, eventController.addSeats);

  return router;
}
