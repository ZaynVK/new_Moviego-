import React, { useEffect, useMemo, useState } from "react";
import { Building2, Clapperboard, ClockIcon, MapPin } from "lucide-react";
import toast from "react-hot-toast";
import { useNavigate, useParams } from "react-router-dom";
import Loading from "../components/Loading";
import { dummyTheaterCatalog } from "../assets/assets";
import { useAppContext } from "../context/AppContext";

const buildLayoutWithPrice = (layout = [], showPrice = 0) =>
  layout.map((section, index) => ({
    ...section,
    price: Math.max(showPrice + index * 40, showPrice || section.price || 0),
  }));

const SeatLayout = () => {
  const navigate = useNavigate();
  const { id, date } = useParams();
  const { axios, getToken, shows, user } = useAppContext();

  const [isLoading, setIsLoading] = useState(true);
  const [movie, setMovie] = useState(null);
  const [showDateTimeData, setShowDateTimeData] = useState({});
  const [occupiedSeats, setOccupiedSeats] = useState([]);
  const [selectedTheaterId, setSelectedTheaterId] = useState("");
  const [selectedFormat, setSelectedFormat] = useState("");
  const [selectedTime, setSelectedTime] = useState(null);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const loadShowData = async () => {
      setIsLoading(true);

      try {
        const localMovie = shows.find((item) => item._id === id) || null;
        if (localMovie) {
          setMovie(localMovie);
        }

        const { data } = await axios.get(`/api/show/${id}`);

        if (!data.success) {
          throw new Error(data.message || "Unable to load show details.");
        }

        setMovie(data.movie || localMovie);
        setShowDateTimeData(data.shows || {});
      } catch (error) {
        console.error("Error fetching show details:", error);
        toast.error(
          error.response?.data?.message ||
            error.message ||
            "Unable to load show details.",
        );
        setShowDateTimeData({});
      } finally {
        setIsLoading(false);
      }
    };

    loadShowData();
  }, [axios, id, shows]);

  const slotsForDate = useMemo(
    () => showDateTimeData?.[date] || [],
    [date, showDateTimeData],
  );

  const theatersForDate = useMemo(() => {
    if (!slotsForDate.length) {
      return [];
    }

    const groupedSlots = dummyTheaterCatalog.map((theater, index) => {
      const theaterSlots = slotsForDate.filter(
        (_, slotIndex) => slotIndex % dummyTheaterCatalog.length === index,
      );

      return {
        ...theater,
        shows: {
          "2D": theaterSlots.map((slot) => ({
            ...slot,
            label: "2D",
          })),
        },
      };
    });

    const theatersWithSlots = groupedSlots.filter(
      (theater) => theater.shows["2D"]?.length,
    );

    if (theatersWithSlots.length) {
      return theatersWithSlots;
    }

    return [
      {
        ...dummyTheaterCatalog[0],
        shows: {
          "2D": slotsForDate.map((slot) => ({
            ...slot,
            label: "2D",
          })),
        },
      },
    ];
  }, [slotsForDate]);

  const selectedTheater = useMemo(
    () =>
      theatersForDate.find((theater) => theater.id === selectedTheaterId) || null,
    [selectedTheaterId, theatersForDate],
  );

  const availableFormats = useMemo(
    () => (selectedTheater ? Object.keys(selectedTheater.shows) : []),
    [selectedTheater],
  );

  const availableSlots = useMemo(
    () =>
      selectedTheater && selectedFormat
        ? selectedTheater.shows[selectedFormat] || []
        : [],
    [selectedFormat, selectedTheater],
  );

  const seatLayout = useMemo(() => {
    const baseLayout = selectedTheater?.layout || [];
    const showPrice = selectedTime?.showPrice || 0;
    return buildLayoutWithPrice(baseLayout, showPrice);
  }, [selectedTheater, selectedTime]);

  useEffect(() => {
    const initialTheaterId = theatersForDate[0]?.id || "";
    setSelectedTheaterId(initialTheaterId);
  }, [theatersForDate]);

  useEffect(() => {
    const initialFormat = availableFormats[0] || "";
    setSelectedFormat(initialFormat);
    setSelectedTime(null);
    setSelectedSeats([]);
    setOccupiedSeats([]);
  }, [availableFormats, selectedTheaterId]);

  useEffect(() => {
    setSelectedTime(null);
    setSelectedSeats([]);
    setOccupiedSeats([]);
  }, [selectedFormat]);

  useEffect(() => {
    const loadOccupiedSeats = async () => {
      if (!selectedTime?.showId) {
        setOccupiedSeats([]);
        return;
      }

      try {
        const { data } = await axios.get(`/api/booking/seats/${selectedTime.showId}`);
        if (data.success) {
          setOccupiedSeats(data.occupiedSeats || []);
        } else {
          setOccupiedSeats([]);
        }
      } catch (error) {
        console.error("Error fetching occupied seats:", error);
        setOccupiedSeats([]);
      }
    };

    loadOccupiedSeats();
  }, [axios, selectedTime]);

  const seatPriceMap = useMemo(() => {
    const map = {};
    seatLayout.forEach((section) => {
      section.rows.forEach((rowDef) => {
        for (let i = 1; i <= rowDef.seats; i += 1) {
          map[`${rowDef.row}${i}`] = section.price;
        }
      });
    });
    return map;
  }, [seatLayout]);

  const totalAmount = selectedSeats.reduce(
    (sum, seatId) => sum + (seatPriceMap[seatId] || 0),
    0,
  );

  const toggleSeat = (seatId) => {
    if (occupiedSeats.includes(seatId)) {
      return;
    }

    setSelectedSeats((prev) =>
      prev.includes(seatId)
        ? prev.filter((seat) => seat !== seatId)
        : [...prev, seatId],
    );
  };

  const onBook = async () => {
    if (isSubmitting) {
      return;
    }

    if (!user) {
      return toast.error("Please sign in to book tickets.");
    }

    if (!selectedTheater) {
      return toast.error("Please select a theater");
    }

    if (!selectedTime?.showId) {
      return toast.error("Please select a show time");
    }

    if (!selectedSeats.length) {
      return toast.error("Please select at least one seat");
    }

    try {
      setIsSubmitting(true);
      const token = await getToken();
      const { data } = await axios.post("/api/booking/create", {
        showId: selectedTime.showId,
        selectedSeats,
      }, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!data.success) {
        throw new Error(data.message || "Booking failed.");
      }

      if (data.url) {
        window.location.href = data.url;
        return;
      }

      toast.success("Seats booked successfully.");
      navigate("/my-bookings");
    } catch (error) {
      console.error("Error creating booking:", error);
      toast.error(
        error.response?.data?.message || error.message || "Unable to book seats.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return <Loading message="Loading seat layout..." />;
  }

  if (!movie) {
    return (
      <div className="min-h-[70vh] px-6 pt-32 text-center md:px-16 lg:px-40">
        <p className="text-lg font-semibold text-black">Movie not found</p>
        <p className="mt-2 text-sm text-zinc-600">Invalid movie or show date.</p>
      </div>
    );
  }

  if (!slotsForDate.length) {
    return (
      <div className="min-h-[70vh] px-6 pt-32 text-center md:px-16 lg:px-40">
        <p className="text-lg font-semibold text-black">No shows available</p>
        <p className="mt-2 text-sm text-zinc-600">
          No theaters are available on this date yet.
        </p>
      </div>
    );
  }

  return (
    <section className="relative min-h-screen overflow-hidden bg-white px-4 pb-16 pt-24 sm:px-6 md:px-12 md:pt-32 lg:px-20">
      <div className="pointer-events-none absolute -top-32 left-1/2 h-[520px] w-[760px] -translate-x-1/2 rounded-full bg-zinc-100 blur-[160px]" />
      <div className="pointer-events-none absolute bottom-0 right-0 h-[420px] w-[520px] rounded-full bg-zinc-100/70 blur-[120px]" />

      <div className="relative mx-auto w-full max-w-[1450px] space-y-8">
        <div className="rounded-2xl border border-zinc-300 bg-white/90 p-5 backdrop-blur-sm md:p-6">
          <p className="text-base font-semibold text-zinc-900">Choose Theater</p>
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            {theatersForDate.map((theater) => {
              const active = theater.id === selectedTheaterId;
              return (
                <button
                  key={theater.id}
                  type="button"
                  onClick={() => setSelectedTheaterId(theater.id)}
                  className={`rounded-xl border p-4 text-left transition ${
                    active
                      ? "theater-selected"
                      : "border-zinc-300 bg-white text-zinc-800 hover:border-zinc-500"
                  }`}
                >
                  <p className="inline-flex items-center gap-2 text-sm font-semibold">
                    <Building2 className="h-4 w-4" />
                    {theater.name}
                  </p>
                  <p
                    className={`mt-2 inline-flex items-center gap-2 text-xs ${
                      active ? "text-zinc-100" : "text-zinc-500"
                    }`}
                  >
                    <MapPin className="h-3.5 w-3.5" />
                    {theater.location}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1fr_auto]">
          <div className="rounded-2xl border border-zinc-300 bg-white/90 p-5 backdrop-blur-sm">
            <p className="text-base font-semibold text-zinc-900">Format</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {availableFormats.map((format) => {
                const active = selectedFormat === format;
                return (
                  <button
                    key={format}
                    type="button"
                    onClick={() => setSelectedFormat(format)}
                    className={`inline-flex items-center gap-2 rounded-md border px-4 py-2 text-sm transition ${
                      active
                        ? "border-black bg-black text-white"
                        : "border-zinc-300 bg-white text-zinc-700 hover:border-zinc-500"
                    }`}
                  >
                    <Clapperboard className="h-4 w-4" />
                    {format}
                  </button>
                );
              })}
            </div>

            <p className="mt-6 text-base font-semibold text-zinc-900">
              Available Timings
            </p>
            <div className="no-scrollbar mt-4 flex gap-2 overflow-x-auto pb-1">
              {availableSlots.map((item) => {
                const active = selectedTime?.showId === item.showId;
                return (
                  <button
                    key={item.showId}
                    type="button"
                    onClick={() => setSelectedTime(item)}
                    className={`inline-flex shrink-0 items-center gap-2 rounded-md border px-4 py-2 text-sm transition ${
                      active
                        ? "border-black bg-black text-white"
                        : "border-zinc-300 bg-white text-zinc-700 hover:border-zinc-500 hover:bg-zinc-50"
                    }`}
                  >
                    <ClockIcon className="h-4 w-4" />
                    {new Date(item.time).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl border border-zinc-300 bg-white/90 p-5 backdrop-blur-sm lg:min-w-72">
            <p className="text-base font-semibold text-zinc-900">Seat Categories</p>
            <div className="mt-4 space-y-2">
              {seatLayout.map((section) => (
                <div
                  key={section.key}
                  className="flex items-center justify-between rounded-md border border-zinc-200 px-3 py-2 text-sm"
                >
                  <span className="font-medium text-zinc-800">{section.label}</span>
                  <span className="text-zinc-600">Rs. {section.price}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div>
          <h2 className="mb-6 text-center text-3xl font-semibold text-zinc-900">
            Select Your Seat
          </h2>

          <div className="mx-auto max-w-5xl">
            <div className="relative h-30">
              <svg viewBox="0 0 1200 180" className="h-full w-full">
                <path
                  d="M20 130 Q600 20 1180 130"
                  fill="none"
                  stroke="rgba(24,24,27,0.85)"
                  strokeWidth="10"
                  strokeLinecap="round"
                />
                <path
                  d="M20 130 Q600 20 1180 130"
                  fill="none"
                  stroke="rgba(24,24,27,0.25)"
                  strokeWidth="20"
                  strokeLinecap="round"
                />
              </svg>
            </div>
            <p className="mt-1 text-center text-xs font-semibold tracking-[0.2em] text-zinc-500">
              All Eyes this side
            </p>
          </div>

          <div className="no-scrollbar mt-10 overflow-x-auto pb-3">
            <div className="mx-auto w-max min-w-full max-w-7xl space-y-7">
              {seatLayout.map((section) => (
                <div key={section.key} className="space-y-2">
                  <p className="text-center text-xs font-semibold tracking-wide text-zinc-500">
                    {section.label}
                  </p>
                  {section.rows.map((rowDef) => (
                    <div
                      key={rowDef.row}
                      className="flex items-center justify-center gap-2"
                      style={{
                        paddingLeft: `${rowDef.curve}px`,
                        paddingRight: `${rowDef.curve}px`,
                      }}
                    >
                      <span className="mr-2 w-4 text-center text-xs font-medium text-zinc-500">
                        {rowDef.row}
                      </span>
                      {Array.from({ length: rowDef.seats }, (_, idx) => {
                        const seatNumber = idx + 1;
                        const seatId = `${rowDef.row}${seatNumber}`;
                        const isSelected = selectedSeats.includes(seatId);
                        const isOccupied = occupiedSeats.includes(seatId);

                        return (
                          <React.Fragment key={seatId}>
                            <button
                              type="button"
                              disabled={isOccupied}
                              onClick={() => toggleSeat(seatId)}
                              className={`h-8 w-8 rounded-md border text-[10px] font-semibold transition ${
                                isOccupied
                                  ? "cursor-not-allowed border-zinc-200 bg-zinc-200 text-zinc-400"
                                  : isSelected
                                    ? "accent-selected-green"
                                    : "border-zinc-400 bg-white text-zinc-700 hover:border-zinc-700 hover:bg-zinc-100"
                              }`}
                            >
                              {seatNumber}
                            </button>
                            {rowDef.aislesAfter.includes(seatNumber) && (
                              <span className="w-6" />
                            )}
                          </React.Fragment>
                        );
                      })}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>

          <div className="mx-auto mt-12 flex w-full max-w-xl flex-col items-center">
            <p className="text-center text-sm text-zinc-700">
              {selectedTheater?.name || "-"} | {selectedFormat || "-"} |{" "}
              {selectedTime
                ? new Date(selectedTime.time).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })
                : "No time selected"}
            </p>
            <p className="mt-2 text-sm text-zinc-700">
              Selected:{" "}
              <span className="font-semibold text-zinc-900">
                {selectedSeats.length ? selectedSeats.join(", ") : "None"}
              </span>
            </p>
            <p className="mt-1 text-sm text-zinc-600">
              Total: <span className="font-semibold text-zinc-900">Rs. {totalAmount}</span>
            </p>

            <button
              onClick={onBook}
              disabled={isSubmitting}
              className="btn-premium mt-5 inline-flex items-center gap-2 rounded-full border px-8 py-3 text-sm font-semibold"
            >
              {isSubmitting ? "Preparing checkout..." : "Proceed to checkout"}
              <span aria-hidden="true">-&gt;</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default SeatLayout;
