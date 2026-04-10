import { clerkClient } from "@clerk/express";
import mongoose from "mongoose";
import connectDB from "../configs/db.js";
import sendEmail from "../configs/nodeMailer.js";
import Booking from "../models/Booking.js";
import Movie from "../models/Movie.js";
import Show from "../models/Show.js";
import User from "../models/User.js";

const logConfirmation = (message, details = {}) => {
  console.info(`[BookingConfirmation] ${message}`, details);
};

const normalizeBookingId = (bookingId) =>
  typeof bookingId === "string" ? bookingId.trim() : String(bookingId || "").trim();

const loadBookingDetails = async (bookingId) => {
  const rawBooking = await Booking.findById(bookingId).select("user").lean();

  let loadedBooking = await Booking.findById(bookingId)
    .populate({
      path: "show",
      model: Show,
      populate: { path: "movie", model: Movie },
    })
    .populate({ path: "user", model: User })
    .lean();

  if (!loadedBooking) {
    logConfirmation("Booking not found on first attempt, retrying once", {
      bookingId,
    });

    await new Promise((resolve) => setTimeout(resolve, 1200));

    loadedBooking = await Booking.findById(bookingId)
      .populate({
        path: "show",
        model: Show,
        populate: { path: "movie", model: Movie },
      })
      .populate({ path: "user", model: User })
      .lean();
  }

  return {
    booking: loadedBooking,
    rawUserId: rawBooking?.user || "",
  };
};

const resolveRecipient = async (booking, bookingId, rawUserId = "") => {
  logConfirmation("Resolving recipient email", { bookingId });

  const populatedUser =
    booking.user && typeof booking.user === "object" ? booking.user : null;
  const storedUserId =
    rawUserId ||
    (typeof booking.user === "string" ? booking.user : populatedUser?._id);

  let recipientEmail = populatedUser?.email || "";
  let recipientName = populatedUser?.name || "MovieGo+ User";

  if (!recipientEmail && storedUserId) {
    const storedUser = await User.findById(storedUserId);
    recipientEmail = storedUser?.email || "";
    recipientName = storedUser?.name || recipientName;

    logConfirmation("Recipient resolved from stored user record", {
      bookingId,
      recipientEmail,
    });
  }

  if (!recipientEmail && storedUserId) {
    try {
      const clerkUser = await clerkClient.users.getUser(storedUserId);
      recipientEmail = clerkUser.emailAddresses?.[0]?.emailAddress || "";
      recipientName =
        `${clerkUser.firstName ?? ""} ${clerkUser.lastName ?? ""}`.trim() ||
        recipientName;

      logConfirmation("Recipient resolved from Clerk fallback", {
        bookingId,
        recipientEmail,
      });
    } catch (error) {
      console.error("Clerk fallback failed for booking confirmation:", {
        bookingId,
        message: error instanceof Error ? error.message : String(error),
      });
    }
  }

  if (!recipientEmail) {
    throw new Error("No recipient email found for booking confirmation.");
  }

  logConfirmation("Recipient resolved", {
    bookingId,
    recipientEmail,
    recipientName,
  });

  return { recipientEmail, recipientName };
};

const buildEmailBody = ({ recipientName, booking, showDate }) => `
<div style="max-width:600px;margin:auto;padding:24px;font-family:Arial,sans-serif;background:#ffffff;border:1px solid #e5e7eb;border-radius:12px;color:#111827;">
  <h2 style="margin-top:0;color:#f84565;">Booking Confirmed</h2>
  <p>Hi ${recipientName},</p>
  <p>Your booking for <strong>${booking.show.movie.title}</strong> is confirmed.</p>
  <p><strong>Date:</strong> ${showDate.toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" })}</p>
  <p><strong>Time:</strong> ${showDate.toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata" })}</p>
  <p><strong>Seats:</strong> ${(booking.bookedSeats || []).join(", ") || "N/A"}</p>
  <p><strong>Total:</strong> INR ${booking.amount}</p>
  <p>Enjoy the show!</p>
  <p>Thanks for booking with MovieGo+.</p>
</div>`;

export const sendBookingConfirmationEmail = async ({ bookingId, source = "unknown" } = {}) => {
  await connectDB();

  const normalizedBookingId = normalizeBookingId(bookingId);

  if (!normalizedBookingId) {
    throw new Error("Missing bookingId for confirmation email.");
  }

  logConfirmation("Preparing confirmation flow", {
    bookingId: normalizedBookingId,
    source,
  });

  if (!mongoose.Types.ObjectId.isValid(normalizedBookingId)) {
    throw new Error(`Invalid bookingId format: ${normalizedBookingId}`);
  }

  const claimedBooking = await Booking.findOneAndUpdate(
    {
      _id: normalizedBookingId,
      confirmationEmailSent: { $ne: true },
      confirmationEmailSending: { $ne: true },
    },
    {
      $set: { confirmationEmailSending: true },
    },
    { returnDocument: "after" },
  ).lean();

  if (!claimedBooking) {
    const statusBooking = await Booking.findById(normalizedBookingId)
      .select("confirmationEmailSent confirmationEmailSending")
      .lean();

    if (!statusBooking) {
      throw new Error(
        `Booking not found for confirmation email. bookingId=${normalizedBookingId}`,
      );
    }

    if (statusBooking.confirmationEmailSent) {
      logConfirmation("Confirmation already sent; skipping", {
        bookingId: normalizedBookingId,
        source,
      });
      return { skipped: true, reason: "already_sent" };
    }

    if (statusBooking.confirmationEmailSending) {
      logConfirmation("Confirmation already in progress; skipping", {
        bookingId: normalizedBookingId,
        source,
      });
      return { skipped: true, reason: "in_progress" };
    }

    logConfirmation("Confirmation claim failed; skipping", {
      bookingId: normalizedBookingId,
      source,
    });
    return { skipped: true, reason: "claim_failed" };
  }

  logConfirmation("Confirmation claim acquired", {
    bookingId: normalizedBookingId,
    source,
  });

  try {
    const { booking, rawUserId } = await loadBookingDetails(normalizedBookingId);

    if (!booking) {
      throw new Error(
        `Booking not found for confirmation email. bookingId=${normalizedBookingId}`,
      );
    }

    logConfirmation("Booking loaded", {
      bookingId: normalizedBookingId,
      source,
      isPaid: booking.isPaid,
      confirmationEmailSent: booking.confirmationEmailSent,
      rawUserId,
      hasUser: Boolean(booking.user),
      hasShow: Boolean(booking.show),
      hasMovie: Boolean(booking?.show?.movie),
    });

    if (!booking?.show?.movie?.title) {
      throw new Error("Movie details are missing for confirmation email.");
    }

    const recipient = await resolveRecipient(booking, normalizedBookingId, rawUserId);
    const showDate = new Date(booking.show.showDateTime);
    const subject = `MovieGo+: "${booking.show.movie.title}" Booking Confirmation`;

    logConfirmation("Sending confirmation email", {
      bookingId: normalizedBookingId,
      source,
      recipientEmail: recipient.recipientEmail,
      subject,
    });

    const emailResult = await sendEmail({
      to: recipient.recipientEmail,
      subject,
      body: buildEmailBody({
        recipientName: recipient.recipientName,
        booking,
        showDate,
      }),
    });

    await Booking.findByIdAndUpdate(normalizedBookingId, {
      confirmationEmailSent: true,
      confirmationEmailSending: false,
    });

    logConfirmation("Confirmation email sent successfully", {
      bookingId: normalizedBookingId,
      source,
      recipientEmail: recipient.recipientEmail,
      messageId: emailResult?.messageId,
      accepted: emailResult?.accepted,
      rejected: emailResult?.rejected,
    });

    return {
      bookingId: normalizedBookingId,
      recipientEmail: recipient.recipientEmail,
      emailResult,
    };
  } catch (error) {
    await Booking.findByIdAndUpdate(normalizedBookingId, {
      confirmationEmailSending: false,
    });

    console.error("[BookingConfirmation] Confirmation flow failed", {
      bookingId: normalizedBookingId,
      source,
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
    });

    throw error;
  }
};
