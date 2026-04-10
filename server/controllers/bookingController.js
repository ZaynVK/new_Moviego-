import { inngest } from "../ingest/index.js";
import Booking from "../models/Booking.js";
import Show from "../models/Show.js";
import { sendBookingConfirmationEmail } from "../utils/bookingConfirmation.js";
import stripe from "stripe";

const getStripeInstance = () => new stripe(process.env.STRIPE_SECRET_KEY);
const getOrigin = (req) =>
  req.headers.origin || process.env.CLIENT_URL || "http://localhost:5173";
const BOOKING_HOLD_MINUTES = 10;
const getExpiredBookingCutoff = () =>
  new Date(Date.now() - BOOKING_HOLD_MINUTES * 60 * 1000);
const normalizeSeats = (seats = []) => [...seats].sort().join(",");
const getPaidOccupiedSeats = async (showId) => {
  const paidBookings = await Booking.find({ show: showId, isPaid: true }).select(
    "bookedSeats",
  );

  return [...new Set(paidBookings.flatMap((booking) => booking.bookedSeats || []))];
};
const releaseExpiredUnpaidBookings = async (showId) => {
  const query = {
    isPaid: false,
    createdAt: { $lte: getExpiredBookingCutoff() },
  };

  if (showId) {
    query.show = showId;
  }

  await Booking.deleteMany(query);
};
const sendBookingConfirmation = async (booking, source = "bookingController") => {
  if (!booking) {
    console.warn("[BookingConfirmation] Skipping confirmation email: booking is missing.");
    return;
  }

  console.info("[BookingConfirmation] Evaluating booking for confirmation email", {
    bookingId: booking._id.toString(),
    source,
    isPaid: booking.isPaid,
    confirmationEmailSent: booking.confirmationEmailSent,
  });

  if (booking.confirmationEmailSent) {
    console.info("[BookingConfirmation] Confirmation already sent; skipping direct send", {
      bookingId: booking._id.toString(),
      source,
    });
    return;
  }

  try {
    console.info("[BookingConfirmation] Sending confirmation email directly", {
      bookingId: booking._id.toString(),
      source,
    });

    const result = await sendBookingConfirmationEmail({
      bookingId: booking._id.toString(),
      source,
    });

    console.info("[BookingConfirmation] Direct confirmation email completed", {
      bookingId: booking._id.toString(),
      source,
      result,
    });

    return result;
  } catch (error) {
    console.error("[BookingConfirmation] Failed to send confirmation email directly", {
      bookingId: booking._id.toString(),
      source,
      message: error instanceof Error ? error.message : String(error),
    });
    return null;
  }
};
const syncShowOccupiedSeats = async (showId) => {
  await releaseExpiredUnpaidBookings(showId);

  const occupiedSeats = await getPaidOccupiedSeats(showId);
  const occupiedSeatMap = Object.fromEntries(
    occupiedSeats.map((seat) => [seat, true]),
  );

  await Show.findByIdAndUpdate(showId, {
    occupiedSeats: occupiedSeatMap,
  });

  return occupiedSeats;
};
const buildStripeSession = async (req, booking, showData) => {
  const stripeInstance = getStripeInstance();
  const origin = getOrigin(req);

  const lineItems = [
    {
      price_data: {
        currency: "inr",
        product_data: {
          name: `${showData.movie?.title || "Movie"} Tickets`,
          description: `${booking.bookedSeats.length} seat(s) for ${new Date(
            showData.showDateTime,
          ).toLocaleString("en-IN")}`,
        },
        unit_amount: Math.round(booking.amount * 100),
      },
      quantity: 1,
    },
  ];

  return stripeInstance.checkout.sessions.create({
    success_url: `${origin}/my-bookings?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/movies/${showData.movie?._id}`,
    line_items: lineItems,
    mode: "payment",
    metadata: {
      bookingId: booking._id.toString(),
    },
    expires_at: Math.floor(Date.now() / 1000) + 30 * 60,
  });
};

//Function to check availability of seats for a movie
const checkAvailability = async (showId, selectedSeats) => {
  try {
    const showData = await Show.findById(showId);
    if (!showData) return false;
    const occupiedSeats = await getPaidOccupiedSeats(showId);
    const isAnySeatTaken = selectedSeats.some((seat) =>
      occupiedSeats.includes(seat),
    );
    return !isAnySeatTaken;
  } catch (error) {
    console.log(error.message);
    return false;
  }
};

export const createBooking = async (req, res) => {
  try {
    const auth = typeof req.auth === "function" ? req.auth() : req.auth;
    const userId = auth?.userId;
    const { showId, selectedSeats } = req.body;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Please sign in to book tickets.",
      });
    }

    if (!showId || !Array.isArray(selectedSeats) || !selectedSeats.length) {
      return res.json({
        success: false,
        message: "Show and selected seats are required.",
      });
    }

    //check if the seat is available for the selected show
    await releaseExpiredUnpaidBookings(showId);
    const isAvailable = await checkAvailability(showId, selectedSeats);
    if (!isAvailable) {
      return res.json({
        success: false,
        message: "Selected seats are not available",
      });
    }

    //Get the show data from the database
    const showData = await Show.findById(showId).populate("movie");
    if (!showData) {
      return res.json({
        success: false,
        message: "Show not found.",
      });
    }

    const normalizedSeats = normalizeSeats(selectedSeats);
    const existingPendingBooking = await Booking.findOne({
      user: userId,
      show: showId,
      isPaid: false,
      createdAt: { $gt: getExpiredBookingCutoff() },
    }).sort({ createdAt: -1 });

    if (
      existingPendingBooking &&
      normalizeSeats(existingPendingBooking.bookedSeats) === normalizedSeats
    ) {
      if (!process.env.STRIPE_SECRET_KEY) {
        existingPendingBooking.isPaid = true;
        existingPendingBooking.paymentLink = "";
        await existingPendingBooking.save();
        await syncShowOccupiedSeats(showId);

        return res.json({
          success: true,
          message: "Booking created successfully",
          booking: existingPendingBooking,
        });
      }

      if (!existingPendingBooking.paymentLink) {
        const session = await buildStripeSession(req, existingPendingBooking, showData);
        existingPendingBooking.paymentLink = session.url;
        await existingPendingBooking.save();
      }

      return res.json({
        success: true,
        booking: existingPendingBooking,
        url: existingPendingBooking.paymentLink,
      });
    }

    //create a new booking
    const booking = await Booking.create({
      user: userId,
      show: showId,
      amount: showData.showPrice * selectedSeats.length,
      bookedSeats: selectedSeats,
    });

    if (!process.env.STRIPE_SECRET_KEY) {
      booking.isPaid = true;
      booking.paymentLink = "";
      await booking.save();
      await syncShowOccupiedSeats(showId);
      await sendBookingConfirmation(booking, "createBooking");

      return res.json({
        success: true,
        message: "Booking created successfully",
        booking,
      });
    }

    // Initialize Stripe checkout for payment
    const session = await buildStripeSession(req, booking, showData);

    booking.paymentLink = session.url;
    await booking.save();

    //Run Inngest sheduler Function to check payment
    //status after 10 minutes of booking creation
    await inngest.send({
      name: "app/checkpayment",
      data: {
        bookingId: booking._id.toString()
       },
     });



    res.json({
      success: true,
      booking,
      url: session.url,
    });
  } catch (error) {
    console.log(error.message);
    return res.json({
      success: false,
      message: error.message,
    });
  }
};

export const createPaymentLink = async (req, res) => {
  try {
    const auth = typeof req.auth === "function" ? req.auth() : req.auth;
    const userId = auth?.userId;
    const { bookingId } = req.params;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Please sign in to continue.",
      });
    }

    if (!process.env.STRIPE_SECRET_KEY) {
      return res.json({
        success: false,
        message: "Stripe is not configured.",
      });
    }

    const booking = await Booking.findOne({ _id: bookingId, user: userId });
    if (!booking) {
      return res.json({
        success: false,
        message: "Booking not found.",
      });
    }

    if (booking.isPaid) {
      return res.json({
        success: true,
        message: "Booking is already paid.",
      });
    }

    if (booking.createdAt <= getExpiredBookingCutoff()) {
      await Booking.findByIdAndDelete(booking._id);
      await syncShowOccupiedSeats(booking.show);

      return res.json({
        success: false,
        message: "This booking hold expired. Please book the seats again.",
      });
    }

    const showData = await Show.findById(booking.show).populate("movie");
    if (!showData) {
      return res.json({
        success: false,
        message: "Show not found.",
      });
    }

    const session = await buildStripeSession(req, booking, showData);
    booking.paymentLink = session.url;
    await booking.save();

    return res.json({
      success: true,
      url: session.url,
    });
  } catch (error) {
    console.log(error.message);
    return res.json({
      success: false,
      message: error.message,
    });
  }
};

export const verifyStripeSession = async (req, res) => {
  try {
    const { sessionId } = req.query;

    if (!process.env.STRIPE_SECRET_KEY) {
      return res.json({
        success: false,
        message: "Stripe is not configured.",
      });
    }

    if (!sessionId) {
      return res.json({
        success: false,
        message: "Session id is required.",
      });
    }

    const stripeInstance = getStripeInstance();
    const session = await stripeInstance.checkout.sessions.retrieve(sessionId);
    const bookingId = session.metadata?.bookingId;

    if (session.payment_status === "paid" && bookingId) {
      const booking = await Booking.findById(bookingId);

      if (!booking) {
        return res.json({
          success: false,
          message: "Booking not found.",
        });
      }

      booking.isPaid = true;
      booking.paymentLink = "";
      await booking.save();

      if (booking?.show) {
        await syncShowOccupiedSeats(booking.show);
      }

      await sendBookingConfirmation(booking, "verifyStripeSession");

      return res.json({
        success: true,
        booking,
      });
    }

    return res.json({
      success: false,
      message: "Payment is not completed for this session.",
    });
  } catch (error) {
    console.log(error.message);
    return res.json({
      success: false,
      message: error.message,
    });
  }
};

export const getOccupiedSeats = async (req, res) => {
  try {
    const { showId } = req.params;
    const showData = await Show.findById(showId);

    if (!showData) {
      return res.json({
        success: false,
        message: "Show not found.",
      });
    }

    const occupiedSeats = await syncShowOccupiedSeats(showId);
    return res.json({
      success: true,
      occupiedSeats,
    });
  } catch (error) {
    console.log(error.message);
    return res.json({
      success: false,
      message: error.message,
    });
  }
};

export const cleanupExpiredBookings = async (showId) => {
  await releaseExpiredUnpaidBookings(showId);
  if (showId) {
    await syncShowOccupiedSeats(showId);
  }
};
