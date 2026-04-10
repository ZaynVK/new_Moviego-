import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import React, { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import { getUpcomingDateTimeData } from "../lib/getUpcomingDateTimeData";

const DateSelect = ({ dateTime = {}, id }) => {
    const navigate = useNavigate();

    const upcomingDateTimeData = useMemo(() => getUpcomingDateTimeData(dateTime), [dateTime]);
    const dates = useMemo(() => Object.keys(upcomingDateTimeData), [upcomingDateTimeData]);
    const [selectedDate, setSelectedDate] = useState("");

    useEffect(() => {
        setSelectedDate("");
    }, [id, upcomingDateTimeData]);

    const onBookHandler = () => {
        if (!selectedDate) {
            return toast("Please select a date");
        }

        navigate(`/movies/${id}/${selectedDate}`);
        scrollTo(0, 0);
    };

    if (!dates.length) return null;

    return (
        <div id="dateSelect">
            <div className="relative flex flex-col gap-8 rounded-2xl border border-black/15 bg-white p-6 shadow-[0_12px_36px_rgba(0,0,0,0.08)] md:flex-row md:items-center md:justify-between md:p-8">

                <div className="w-full">
                    <p className="text-lg font-semibold text-black">Choose Date</p>

                    <div className="mt-5 flex items-center gap-4">
                        <ChevronLeftIcon className="text-zinc-500" size={24} />

                        <div className="flex flex-wrap gap-3">
                            {dates.map((date) => {
                                const isActive = selectedDate === date;

                                return (
                                    <button 
                                        key={date}
                                        type="button"
                                        onClick={() => setSelectedDate(date)}
                                        className={`flex h-14 w-14 flex-col items-center justify-center rounded-lg border text-xs transition ${isActive
                                                ? "date-pill-selected"
                                                : "border-zinc-300 bg-white text-zinc-700 hover:border-black/40"
                                            }`}
                                    >
                                        <span className="font-semibold">
                                            {new Date(date).getDate()}
                                        </span>
                                        <span>
                                            {new Date(date).toLocaleDateString("en-US", {
                                                month: "short",
                                            })}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>

                        <ChevronRightIcon className="text-zinc-500" size={24} />
                    </div>

                    <p className="mt-4 text-sm text-zinc-500">
                        Showtime details are not added yet.
                    </p>
                </div>

                <button
                    onClick={onBookHandler}
                    className="btn-premium rounded-md px-8 py-2 text-sm font-medium"
                >
                    Book Now
                </button>
            </div>
        </div>
    );
};

export default DateSelect;
