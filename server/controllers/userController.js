import { clerkClient } from "@clerk/express";
import Booking from "../models/Booking.js";
import Show from "../models/Show.js";
import User from "../models/User.js";
import Movie from "../models/Movie.js";
import Stripe from "stripe";

const getCheckoutSessionIdFromUrl = (paymentLink = "") => {
  const match = paymentLink.match(/\/(?:c\/pay|pay)\/(cs_[^/?#]+)/);
  return match?.[1] || null;
};
// Use 35 minutes to safely exceed Stripe's 30-minute timeout
const EXPIRED_BOOKING_CUTOFF = () => new Date(Date.now() - 35 * 60 * 1000);
const isExpiredUnpaidBooking = (booking) =>
  !booking.isPaid &&
  (!booking.createdAt ||
    new Date(booking.createdAt) <= EXPIRED_BOOKING_CUTOFF());

//API Controller Function to Get User Bookings
export const getUserBookings = async (req, res) => {
  try {
    const user = req.auth().userId;

    await Booking.deleteMany({
      user,
      isPaid: false,
      createdAt: { $lte: EXPIRED_BOOKING_CUTOFF() },
    });

    let bookings = await Booking.find({ user })
      .populate({
        path: "show",
        populate: {
          path: "movie",
        },
      })
      .sort({ createdAt: -1 });

    if (process.env.STRIPE_SECRET_KEY) {
      const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

      await Promise.all(
        bookings.map(async (booking) => {
          if (booking.isPaid || !booking.paymentLink) {
            return;
          }

          const sessionId = getCheckoutSessionIdFromUrl(booking.paymentLink);
          if (!sessionId) {
            return;
          }

          try {
            const session = await stripe.checkout.sessions.retrieve(sessionId);

            if (session.payment_status === "paid") {
              booking.isPaid = true;
              booking.paymentLink = "";
              await booking.save();
            }
          } catch (error) {
            console.log(
              `Stripe sync failed for booking ${booking._id}:`,
              error.message,
            );
          }
        }),
      );

      bookings = await Booking.find({ user })
        .populate({
          path: "show",
          populate: {
            path: "movie",
          },
        })
        .sort({ createdAt: -1 });
    }

    const visibleBookings = bookings.filter(
      (booking) => !isExpiredUnpaidBooking(booking),
    );
    res.json({ success: true, bookings: visibleBookings });
  } catch (error) {
    console.log(error.message);
    res.json({ success: false, message: error.message });
  }
};

//API Controller Function to update Favorite Movie in clerk User Metadata
export const updateFavorite = async (req, res) => {
  try {
    const userId = req.auth().userId;
    const { movieId } = req.body;
    const user = await clerkClient.users.getUser(userId);
    if (!user.privateMetadata.favorites) {
      user.privateMetadata.favorites = [];
    }
    if (!user.privateMetadata.favorites.includes(movieId)) {
      user.privateMetadata.favorites.push(movieId);
    } else {
      user.privateMetadata.favorites = user.privateMetadata.favorites.filter(
        (item) => item !== movieId,
      );
    }
    await clerkClient.users.updateUserMetadata(userId, {
      privateMetadata: user.privateMetadata,
    });
    res.json({
      success: true,
      message: "Movie updated in favorites successfully",
    });
  } catch (error) {
    console.log(error.message);
    res.json({ success: false, message: error.message });
  }
};

export const getFavorite = async (req, res) => {
  try {
    const user = await clerkClient.users.getUser(req.auth().userId);
    const favorites = user.privateMetadata.favorites;
    //Getting movies form the database
    const movies = await Movie.find({ _id: { $in: favorites } });
    res.json({ success: true, movies });
  } catch (error) {
    console.log(error.message);
    res.json({ success: false, message: error.message });
  }
};
