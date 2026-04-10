import express from 'express';
import { createBooking, createPaymentLink, getOccupiedSeats, verifyStripeSession } from '../controllers/bookingController.js';

const bookingRouter = express.Router();

bookingRouter.post('/create', createBooking);
bookingRouter.post('/pay/:bookingId', createPaymentLink);
bookingRouter.get('/verify-session', verifyStripeSession);
bookingRouter.get('/seats/:showId', getOccupiedSeats);

export default bookingRouter;
