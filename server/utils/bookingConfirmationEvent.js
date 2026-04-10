import { clerkClient } from "@clerk/express";
import Booking from "../models/Booking.js";
import Movie from "../models/Movie.js";
import Show from "../models/Show.js";
import User from "../models/User.js";

const loadRecipient = async (userValue) => {
  const populatedUser =
    userValue && typeof userValue === "object" ? userValue : null;
  const storedUserId =
    typeof userValue === "string" ? userValue : populatedUser?._id;

  let recipientEmail = populatedUser?.email || "";
  let recipientName = populatedUser?.name || "MovieGo+ User";

  if (!recipientEmail && storedUserId) {
    const storedUser = await User.findById(storedUserId).lean();
    recipientEmail = storedUser?.email || "";
    recipientName = storedUser?.name || recipientName;
  }

  if (!recipientEmail && storedUserId) {
    try {
      const clerkUser = await clerkClient.users.getUser(storedUserId);
      recipientEmail = clerkUser.emailAddresses?.[0]?.emailAddress || "";
      recipientName =
        `${clerkUser.firstName ?? ""} ${clerkUser.lastName ?? ""}`.trim() ||
        recipientName;
    } catch (error) {
      console.error(
        "Clerk fallback failed for booking confirmation payload:",
        error instanceof Error ? error.message : error,
      );
    }
  }

  return { recipientEmail, recipientName, storedUserId };
};

export const buildBookingConfirmationEventData = async (bookingId) => {
  const booking = await Booking.findById(bookingId)
    .populate({
      path: "show",
      model: Show,
      populate: { path: "movie", model: Movie },
    })
    .populate({ path: "user", model: User })
    .lean();

  if (!booking) {
    throw new Error(`Booking not found while building confirmation payload: ${bookingId}`);
  }

  if (!booking?.show?.movie?.title) {
    throw new Error("Movie details are missing while building confirmation payload.");
  }

  const recipient = await loadRecipient(booking.user);

  return {
    bookingId: String(booking._id),
    recipientEmail: recipient.recipientEmail,
    recipientName: recipient.recipientName,
    userId: recipient.storedUserId || "",
    movieTitle: booking.show.movie.title,
    showDateTime: booking.show.showDateTime,
    bookedSeats: booking.bookedSeats || [],
    amount: booking.amount,
  };
};
