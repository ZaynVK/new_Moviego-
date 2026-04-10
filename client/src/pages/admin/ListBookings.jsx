import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";

import Loading from "../../components/Loading";
import Title from "../../components/admin/Title";
import { dateFormat } from "../../lib/dateFormat";
import { useAppContext } from "../../context/AppContext";

const ListBookings = () => {
  const currency = import.meta.env.VITE_CURRENCY || "Rs.";
  const { axios, getToken } = useAppContext();

  const [bookings, setBookings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const getAllBookings = async () => {
    try {
      setIsLoading(true);
      const token = await getToken();
      const { data } = await axios.get("/api/admin/all-bookings", {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!data.success) {
        throw new Error(data.message || "Unable to load bookings.");
      }

      setBookings(data.bookings || []);
    } catch (error) {
      console.error("Error fetching all bookings:", error);
      toast.error(
        error.response?.data?.message || error.message || "Unable to load bookings.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  const formatSeats = (bookedSeats) => {
    if (Array.isArray(bookedSeats)) {
      return bookedSeats.join(", ");
    }

    if (bookedSeats && typeof bookedSeats === "object") {
      return Object.values(bookedSeats).join(", ");
    }

    return "-";
  };

  useEffect(() => {
    getAllBookings();
  }, []);

  return !isLoading ? (
    <>
      <Title text1="List" text2="Bookings" />
      <div className="mt-6 max-w-4xl overflow-x-auto">
        <table
          className="w-full overflow-hidden rounded-md border-collapse
          text-nowrap"
        >
          <thead>
            <tr className="bg-primary/20 text-left text-white">
              <th className="p-2 pl-5 font-medium">User Name</th>
              <th className="p-2 font-medium">Movie Name</th>
              <th className="p-2 font-medium">Show Time</th>
              <th className="p-2 font-medium">Seats</th>
              <th className="p-2 font-medium">Amount</th>
            </tr>
          </thead>
          <tbody className="text-sm font-light">
            {bookings.map((item, index) => (
              <tr
                key={item._id || index}
                className="border-b border-primary/20
                      bg-primary/5 even:bg-primary/10"
              >
                <td className="min-w-45 p-2 pl-5">
                  {item.user?.name || item.user?.firstName || "Unknown User"}
                </td>
                <td className="p-2">{item.show?.movie?.title || "Unknown Movie"}</td>
                <td className="p-2">
                  {item.show?.showDateTime ? dateFormat(item.show.showDateTime) : "-"}
                </td>
                <td className="p-2">{formatSeats(item.bookedSeats)}</td>
                <td className="p-2">
                  {currency} {item.amount || 0}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  ) : (
    <Loading />
  );
};

export default ListBookings;
