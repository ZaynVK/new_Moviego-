import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";

import Loading from "../../components/Loading";
import Title from "../../components/admin/Title";
import { useAppContext } from "../../context/AppContext";

const ListShows = () => {
  const currency = import.meta.env.VITE_CURRENCY || "Rs.";
  const { axios, getToken } = useAppContext();

  const [shows, setShows] = useState([]);
  const [loading, setLoading] = useState(true);

  const getAllShows = async () => {
    try {
      setLoading(true);
      const token = await getToken();
      const { data } = await axios.get("/api/admin/all-shows", {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!data.success) {
        throw new Error(data.message || "Unable to load shows.");
      }

      setShows(data.shows || []);
    } catch (error) {
      console.error("Error fetching all shows:", error);
      toast.error(
        error.response?.data?.message || error.message || "Unable to load shows.",
      );
    } finally {
      setLoading(false);
    }
  };

  const formatShowDate = (date) =>
    new Date(date).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });

  useEffect(() => {
    getAllShows();
  }, []);

  if (loading) {
    return <Loading />;
  }

  return (
    <section className="min-h-[calc(100vh-144px)] rounded-[28px] border border-black/10 bg-white px-5 py-6 text-black shadow-[0_24px_60px_rgba(15,23,42,0.08)] md:px-7">
      <Title text1="List" text2="Shows" />

      <div className="mt-6 overflow-hidden rounded-xl border border-black/10 bg-white">
        <div className="overflow-x-auto">
          <table className="min-w-full border-collapse text-left text-sm">
            <thead>
              <tr className="bg-black text-white">
                <th className="px-5 py-3 font-semibold">Movie Name</th>
                <th className="px-5 py-3 font-semibold">Show Time</th>
                <th className="px-5 py-3 font-semibold">Total Bookings</th>
                <th className="px-5 py-3 font-semibold">Earnings</th>
              </tr>
            </thead>
            <tbody>
              {shows.map((show, index) => {
                const bookingsCount = Object.keys(show.occupiedSeats || {}).length;
                const earnings = bookingsCount * (show.showPrice || 0);

                return (
                  <tr
                    key={show._id}
                    className={`border-t border-black/8 text-gray-700 transition-colors hover:bg-black/5 ${
                      index % 2 === 0 ? "bg-white" : "bg-[#fafafa]"
                    }`}
                  >
                    <td className="px-5 py-3.5 font-medium text-black">
                      {show.movie?.title || "Unknown Movie"}
                    </td>
                    <td className="px-5 py-3.5 text-gray-600">
                      {formatShowDate(show.showDateTime)}
                    </td>
                    <td className="px-5 py-3.5 text-black">{bookingsCount}</td>
                    <td className="px-5 py-3.5 text-black">
                      {currency} {earnings}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};

export default ListShows;
