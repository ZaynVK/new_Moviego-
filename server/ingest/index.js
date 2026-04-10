import { Inngest, NonRetriableError } from "inngest";
import { clerkClient } from "@clerk/express";
import dotenv from "dotenv";
import { fileURLToPath } from "url";
import mongoose from "mongoose";
import connectDB from "../configs/db.js";
import sendEmail from "../configs/nodeMailer.js";
import Booking from "../models/Booking.js";
import Movie from "../models/Movie.js";
import Show from "../models/Show.js";
import User from "../models/User.js";
import { buildBookingConfirmationEventData } from "../utils/bookingConfirmationEvent.js";

dotenv.config({ path: fileURLToPath(new URL("../.env", import.meta.url)) });
export const inngest = new Inngest({
  id: "movie-ticket-booking",
  eventKey: process.env.INNGEST_EVENT_KEY?.trim(),
});

const syncUserCreation = inngest.createFunction(
  {
    id: "sync-user-clerk",
    triggers: [{ event: "clerk/user.created" }],
  },
  async ({ event }) => {
    await connectDB();

    const { id, first_name, last_name, email_addresses, image_url } =
      event.data;
    const userData = {
      _id: id,
      name: `${first_name ?? ""} ${last_name ?? ""}`.trim(),
      email: email_addresses?.[0]?.email_address || "",
      image: image_url || "",
    };

    await User.findByIdAndUpdate(id, userData, {
      upsert: true,
      new: true,
      setDefaultsOnInsert: true,
    });
  },
);

const syncUserDeletion = inngest.createFunction(
  {
    id: "delete-user-with-clerk",
    triggers: [{ event: "clerk/user.deleted" }],
  },
  async ({ event }) => {
    await connectDB();
    await User.findByIdAndDelete(event.data.id);
  },
);

const syncUserUpdation = inngest.createFunction(
  {
    id: "update-user-from-clerk",
    triggers: [{ event: "clerk/user.updated" }],
  },
  async ({ event }) => {
    await connectDB();

    const { id, first_name, last_name, email_addresses, image_url } =
      event.data;
    const userData = {
      name: `${first_name ?? ""} ${last_name ?? ""}`.trim(),
      email: email_addresses?.[0]?.email_address || "",
      image: image_url || "",
    };

    await User.findByIdAndUpdate(id, userData, {
      upsert: true,
      new: true,
      setDefaultsOnInsert: true,
    });
  },
);

const releaseSeatsAndDeleteBooking = inngest.createFunction(
  {
    id: "release-seats-and-delete-booking",
    triggers: [{ event: "app/checkpayment" }],
  },
  async ({ event, step }) => {
    await connectDB();

    const thirtyFiveMinutesLater = new Date(Date.now() + 35 * 60 * 1000);
    await step.sleepUntil("wait-for-35-minutes", thirtyFiveMinutesLater);

    await step.run("check-payment-status", async () => {
      const bookingId = event.data.bookingId;
      const booking = await Booking.findById(bookingId);

      if (!booking || booking.isPaid) {
        return;
      }

      const paidBookings = await Booking.find({
        show: booking.show,
        isPaid: true,
      }).select("bookedSeats");

      const occupiedSeats = [
        ...new Set(
          paidBookings.flatMap((paidBooking) => paidBooking.bookedSeats || []),
        ),
      ];

      await Show.findByIdAndUpdate(booking.show, {
        occupiedSeats: Object.fromEntries(
          occupiedSeats.map((seat) => [seat, true]),
        ),
      });

      await Booking.findByIdAndDelete(booking._id);
    });
  },
);

const sendBookingConfirmationEmail = inngest.createFunction(
  {
    id: "send-booking-confirmation-email",
    triggers: [{ event: "app/show.booked" }],
  },
  async ({ event, step }) => {
    await connectDB();
    console.log(
      "send-booking-confirmation-email triggered for booking:",
      event.data.bookingId,
    );

    const confirmationData = await step.run("load-confirmation-data", async () => {
      const rawBookingId = event.data?.bookingId;
      const bookingId =
        typeof rawBookingId === "string"
          ? rawBookingId.trim()
          : String(rawBookingId || "").trim();

      if (!bookingId) {
        throw new NonRetriableError(
          "Missing bookingId in app/show.booked event.",
        );
      }

      const hasEventPayload =
        typeof event.data?.recipientEmail === "string" &&
        typeof event.data?.movieTitle === "string" &&
        event.data.movieTitle.trim() !== "";

      if (hasEventPayload) {
        return {
          bookingId,
          recipientEmail: String(event.data.recipientEmail || "").trim(),
          recipientName: String(event.data.recipientName || "MovieGo+ User").trim() || "MovieGo+ User",
          userId: String(event.data.userId || "").trim(),
          movieTitle: String(event.data.movieTitle || "").trim(),
          showDateTime: event.data.showDateTime,
          bookedSeats: Array.isArray(event.data.bookedSeats) ? event.data.bookedSeats : [],
          amount: Number(event.data.amount || 0),
        };
      }

      if (!mongoose.Types.ObjectId.isValid(bookingId)) {
        throw new NonRetriableError(`Invalid bookingId format: ${bookingId}`);
      }

      try {
        return await buildBookingConfirmationEventData(bookingId);
        console.log(bookingId, confirmationData);
      } catch (error) {
        throw new NonRetriableError(
          error instanceof Error
            ? error.message
            : `Booking not found for confirmation email. bookingId=${bookingId}`,
        );
      }
    });

    const recipient = await step.run("resolve-recipient", async () => {
      const storedUserId = confirmationData.userId;
      let recipientEmail = confirmationData.recipientEmail || "";
      let recipientName = confirmationData.recipientName || "MovieGo+ User";

      if (!recipientEmail && storedUserId) {
        const storedUser = await User.findById(storedUserId);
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
            "Clerk fallback failed for booking confirmation:",
            error instanceof Error ? error.message : error,
          );
        }
      }

      if (!recipientEmail) {
        throw new Error("No recipient email found for booking confirmation.");
      }

      return { recipientEmail, recipientName };
    });

    const emailResult = await step.run("send-email", async () => {
      const showDate = new Date(confirmationData.showDateTime);
      console.log(
        "Sending booking confirmation email to:",
        recipient.recipientEmail,
      );

      return sendEmail({
        to: recipient.recipientEmail,
        subject: `MovieGo+: "${confirmationData.movieTitle}" Booking Confirmation`,
        body: `<div style="max-width:600px;margin:auto;padding:24px;font-family:Arial,sans-serif;background:#ffffff;border:1px solid #e5e7eb;border-radius:12px;color:#111827;">
  <h2 style="margin-top:0;color:#f84565;">Booking Confirmed</h2>
  <p>Hi ${recipient.recipientName},</p>
  <p>Your booking for <strong>${confirmationData.movieTitle}</strong> is confirmed.</p>
  <p><strong>Date:</strong> ${showDate.toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" })}</p>
  <p><strong>Time:</strong> ${showDate.toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata" })}</p>
  <p><strong>Seats:</strong> ${(confirmationData.bookedSeats || []).join(", ") || "N/A"}</p>
  <p><strong>Total:</strong> INR ${confirmationData.amount}</p>
  <p>Enjoy the show!</p>
  <p>Thanks for booking with MovieGo+.</p>
</div>`,
      });
    });

    await step.run("mark-email-sent", async () => {
      await Booking.findByIdAndUpdate(confirmationData.bookingId, {
        confirmationEmailSent: true,
      }).catch(() => null);
    });

    return {
      bookingId: confirmationData.bookingId,
      recipientEmail: recipient.recipientEmail,
      emailResult,
    };
  },
);

export const functions = [
  syncUserCreation,
  syncUserDeletion,
  syncUserUpdation,
  releaseSeatsAndDeleteBooking,
  sendBookingConfirmationEmail,
];
