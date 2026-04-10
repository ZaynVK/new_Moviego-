import Stripe from "stripe";
import Booking from "../models/Booking.js";
import Show from "../models/Show.js";
import { sendBookingConfirmationEmail } from "../utils/bookingConfirmation.js";

const syncShowOccupiedSeats = async (showId) => {
  const paidBookings = await Booking.find({ show: showId, isPaid: true }).select(
    "bookedSeats",
  );
  const occupiedSeats = [...new Set(paidBookings.flatMap((booking) => booking.bookedSeats || []))];
  const occupiedSeatMap = Object.fromEntries(
    occupiedSeats.map((seat) => [seat, true]),
  );

  await Show.findByIdAndUpdate(showId, {
    occupiedSeats: occupiedSeatMap,
  });
};

export const stripeWebhook = async (req, res) => {
  if (!process.env.STRIPE_SECRET_KEY || !process.env.STRIPE_WEBHOOK_SECRET) {
    return res.status(500).send("Stripe webhook is not configured.");
  }

  const stripeInstance = new Stripe(process.env.STRIPE_SECRET_KEY);
  const signature = req.headers["stripe-signature"];

  if (!signature) {
    return res.status(400).send("Missing Stripe signature.");
  }

  let event;

  try {
    event = stripeInstance.webhooks.constructEvent(
      req.body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET,
    );
  } catch (error) {
    return res.status(400).send(`Webhook Error: ${error.message}`);
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object;
        const bookingId = session.metadata?.bookingId;

        if (bookingId) {
          const booking = await Booking.findById(bookingId);

          if (!booking) {
            break;
          }

          booking.isPaid = true;
          booking.paymentLink = "";
          await booking.save();

          if (booking?.show) {
            await syncShowOccupiedSeats(booking.show);
          }

          await sendBookingConfirmationEmail({
            bookingId: booking._id.toString(),
            source: "stripeWebhook",
          });
        }
        break;
      }

      case "checkout.session.expired": {
        const session = event.data.object;
        const bookingId = session.metadata?.bookingId;

        if (bookingId) {
          await Booking.findByIdAndUpdate(bookingId, {
            isPaid: false,
            paymentLink: "",
          });
        }

        break;
      }

      default:
        console.log(`Unhandled event type ${event.type}`);
    }

    return res.json({ received: true });
  } catch (error) {
    console.error("Error processing webhook:", error);
    return res.status(500).send("Internal Server Error");
  }
};
