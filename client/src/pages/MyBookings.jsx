import React, { useEffect, useMemo, useState } from "react";
import { CheckCircle2, CircleAlert, Ticket, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import { useLocation, useNavigate } from "react-router-dom";
import BlurCircle from "../components/BlurCircle";
import Loading from "../components/Loading";
import { dateFormat } from "../lib/dateFormat";
import timeFormat from "../lib/timeFormat";
import { useAppContext } from "../context/AppContext";

const MyBookings = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const currency = import.meta.env.VITE_CURRENCY || "Rs. ";
  const [bookings, setBookings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const { axios, getToken, user } = useAppContext();
  const bookingHoldMs = 10 * 60 * 1000;

  const getMyBookings = async () => {
    setIsLoading(true);

    try {
      const token = await getToken();

      if (!token) {
        setBookings([]);
        return;
      }

      const { data } = await axios.get("/api/user/bookings", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (data.success) {
        const visibleBookings = (data.bookings || []).filter((booking) => {
          if (booking.isPaid) {
            return true;
          }

          if (!booking.createdAt) {
            return false;
          }

          return Date.now() - new Date(booking.createdAt).getTime() < bookingHoldMs;
        });

        setBookings(visibleBookings);
      } else {
        toast.error(data.message || "Unable to load your bookings.");
        setBookings([]);
      }
    } catch (error) {
      console.log(error);
      toast.error(
        error.response?.data?.message ||
          error.message ||
          "Unable to load your bookings.",
      );
      setBookings([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      getMyBookings();
    } else {
      setBookings([]);
      setIsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!user) {
      return undefined;
    }

    const refreshBookings = () => {
      if (document.visibilityState === "visible") {
        getMyBookings();
      }
    };

    window.addEventListener("focus", refreshBookings);
    document.addEventListener("visibilitychange", refreshBookings);

    return () => {
      window.removeEventListener("focus", refreshBookings);
      document.removeEventListener("visibilitychange", refreshBookings);
    };
  }, [user]);

  useEffect(() => {
    const verifyReturnedPayment = async () => {
      if (!user) {
        return;
      }

      const sessionId = new URLSearchParams(location.search).get("session_id");
      if (!sessionId) {
        return;
      }

      try {
        const { data } = await axios.get(
          `/api/booking/verify-session?sessionId=${encodeURIComponent(sessionId)}`,
        );

        if (data.success) {
          toast.success("Payment confirmed. Your ticket is booked.");
        }
      } catch (error) {
        console.log(error);
      } finally {
        navigate("/my-bookings", { replace: true });
        getMyBookings();
      }
    };

    verifyReturnedPayment();
  }, [location.search, user]);

  const summary = useMemo(() => {
    const total = bookings.length;
    const paid = bookings.filter((item) => item.isPaid).length;
    const pending = total - paid;
    const totalSpent = bookings.reduce(
      (sum, item) => sum + (item.amount || 0),
      0,
    );
    return { total, paid, pending, totalSpent };
  }, [bookings]);

  const onPayNow = async (booking) => {
    try {
      if (booking.paymentLink) {
        window.open(booking.paymentLink, "_blank", "noopener,noreferrer");
        return;
      }

      const token = await getToken();
      const { data } = await axios.post(
        `/api/booking/pay/${booking._id}`,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      if (!data.success) {
        throw new Error(data.message || "Unable to create payment link.");
      }

      if (data.url) {
        window.open(data.url, "_blank", "noopener,noreferrer");
        return;
      }

      toast(data.message || "Booking is already paid.");
      getMyBookings();
    } catch (error) {
      console.log(error);
      toast.error(
        error.response?.data?.message ||
          error.message ||
          "Unable to continue payment.",
      );
    }
  };

  const onCancelBooking = (bookingIndex) => {
    setBookings((prev) => prev.filter((_, index) => index !== bookingIndex));
    toast.success("Booking removed from the list.");
  };

  if (isLoading) {
    return <Loading message="Loading your bookings..." />;
  }

  return (
    <section className="relative min-h-screen overflow-hidden px-4 pb-14 pt-24 sm:px-6 md:px-12 md:pt-32 lg:px-20">
      <BlurCircle
        top="20px"
        left="-60px"
        size="280px"
        opacity={0.45}
        color="24, 24, 27"
      />
      <BlurCircle
        bottom="-40px"
        right="-100px"
        size="340px"
        opacity={0.35}
        color="39, 39, 42"
      />

      <div className="relative mx-auto w-full max-w-5xl">
        <div className="rounded-2xl border border-zinc-300 bg-white/90 p-5 shadow-[0_16px_44px_rgba(0,0,0,0.1)] backdrop-blur-sm md:p-7">
          <h1 className="text-xl font-semibold text-zinc-900 md:text-2xl">
            My Bookings
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Track payment status and ticket details.
          </p>

          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg border border-zinc-300 bg-zinc-50 p-3">
              <p className="text-xs text-zinc-500">Total bookings</p>
              <p className="mt-1 text-xl font-semibold text-zinc-900">
                {summary.total}
              </p>
            </div>
            <div className="rounded-lg border border-zinc-300 bg-zinc-50 p-3">
              <p className="text-xs text-zinc-500">Paid</p>
              <p className="mt-1 text-xl font-semibold text-zinc-900">
                {summary.paid}
              </p>
            </div>
            <div className="rounded-lg border border-zinc-300 bg-zinc-50 p-3">
              <p className="text-xs text-zinc-500">Pending</p>
              <p className="mt-1 text-xl font-semibold text-zinc-900">
                {summary.pending}
              </p>
            </div>
            <div className="rounded-lg border border-zinc-300 bg-zinc-50 p-3">
              <p className="text-xs text-zinc-500">Total amount</p>
              <p className="mt-1 text-xl font-semibold text-zinc-900">
                {currency}
                {summary.totalSpent}
              </p>
            </div>
          </div>
        </div>

        {!bookings.length ? (
          <div className="mt-5 rounded-2xl border border-dashed border-zinc-300 bg-white/80 p-10 text-center">
            <p className="text-base font-medium text-zinc-900">
              No bookings yet
            </p>
            <p className="mt-2 text-sm text-zinc-600">
              Your booked tickets will show up here.
            </p>
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            {bookings.map((item, index) => (
              <article
                key={`${item._id}-${index}`}
                className="grid gap-4 rounded-2xl border border-zinc-300 bg-white/90 p-4 shadow-[0_10px_24px_rgba(0,0,0,0.07)] md:grid-cols-[1fr_auto]"
              >
                <div className="flex gap-4">
                  <img
                    src={item.show?.movie?.poster_path}
                    alt={item.show?.movie?.title || "Movie poster"}
                    className="h-28 w-20 rounded-lg border border-zinc-300 object-cover sm:h-32 sm:w-24"
                  />

                  <div className="flex min-w-0 flex-1 flex-col">
                    <p className="line-clamp-1 text-base font-semibold text-zinc-900 sm:text-lg">
                      {item.show?.movie?.title || "Untitled Movie"}
                    </p>
                    <p className="mt-1 text-sm text-zinc-600">
                      {timeFormat(item.show?.movie?.runtime || 0)}
                    </p>
                    <p className="mt-1 text-sm text-zinc-600">
                      {item.show?.showDateTime
                        ? dateFormat(item.show.showDateTime)
                        : "Show time unavailable"}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                      <span className="inline-flex items-center gap-1 rounded-full border border-zinc-300 bg-zinc-100 px-2.5 py-1 text-zinc-700">
                        <Ticket className="h-3.5 w-3.5" />
                        {item.bookedSeats?.length || 0} ticket
                        {(item.bookedSeats?.length || 0) > 1 ? "s" : ""}
                      </span>
                      <span className="rounded-full border border-zinc-300 bg-zinc-100 px-2.5 py-1 text-zinc-700">
                        Seats: {item.bookedSeats?.join(", ") || "N/A"}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col justify-between gap-4 border-t border-zinc-200 pt-3 md:min-w-60 md:border-t-0 md:border-l md:pl-5 md:pt-0">
                  <div>
                    <p className="text-xs text-zinc-500">Amount</p>
                    <p className="text-2xl font-semibold text-zinc-900">
                      {currency}
                      {item.amount}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-3 md:flex-col md:items-stretch">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium ${
                        item.isPaid
                          ? "border-emerald-300 bg-gradient-to-r from-emerald-50 to-green-50 text-emerald-700"
                          : "border-amber-300 bg-gradient-to-r from-amber-50 to-orange-50 text-amber-700"
                      }`}
                    >
                      {item.isPaid ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Booked
                        </>
                      ) : (
                        <>
                          <CircleAlert className="h-3.5 w-3.5" />
                          Payment Pending
                        </>
                      )}
                    </span>

                    {!item.isPaid && (
                      <button
                        type="button"
                        onClick={() => onPayNow(item)}
                        className="inline-flex min-w-[138px] items-center justify-center rounded-full border border-emerald-900 bg-gradient-to-r from-emerald-950 via-emerald-900 to-emerald-800 px-4 py-2.5 text-xs font-semibold tracking-[0.02em] text-white shadow-[0_10px_24px_rgba(6,78,59,0.28)] transition-all hover:-translate-y-0.5 hover:from-emerald-900 hover:via-emerald-800 hover:to-emerald-700"
                      >
                        Pay Now
                      </button>
                    )}

                    {!item.isPaid && (
                      <button
                        type="button"
                        onClick={() => onCancelBooking(index)}
                        className="inline-flex min-w-[138px] items-center justify-center gap-1.5 rounded-full border border-zinc-200 bg-white px-4 py-2.5 text-xs font-medium text-zinc-600 transition-all hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default MyBookings;
