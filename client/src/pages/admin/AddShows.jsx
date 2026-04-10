import {
  CheckIcon,
  Clock3Icon,
  IndianRupeeIcon,
  PlusIcon,
  StarIcon,
  XIcon,
} from "lucide-react";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";

import Loading from "../../components/Loading";
import Title from "../../components/admin/Title";
import { kConverter } from "../../lib/kConverter";
import { useAppContext } from "../../context/AppContext";

const AddShows = () => {
  const { axios, getToken, fetchShows } = useAppContext();

  const currency = import.meta.env.VITE_CURRENCY || "Rs.";
  const [nowPlayingMovies, setNowPlayingMovies] = useState([]);
  const [isFetchingMovies, setIsFetchingMovies] = useState(true);
  const [selectedMovieId, setSelectedMovieId] = useState("");
  const [movieDetailsById, setMovieDetailsById] = useState({});
  const [movieShowDrafts, setMovieShowDrafts] = useState({});
  const [dateTimeInput, setDateTimeInput] = useState("");
  const [addingShow, setAddingShow] = useState(false);
  //funtion fetech movies data via api call from tmdb
  const fetchNowPlayingMovies = useCallback(async () => {
    setIsFetchingMovies(true);

    try {
      const { data } = await axios.get("/api/show/now-playing");

      if (data.success) {
        setNowPlayingMovies(data.movies);
        return;
      }

      setNowPlayingMovies([]);
      toast.error(data.message || "Unable to fetch now playing movies.");
    } catch (error) {
      console.error("Error fetching now playing movies:", error);
      setNowPlayingMovies([]);
      toast.error(
        error.response?.data?.message || "Unable to fetch now playing movies.",
      );
    } finally {
      setIsFetchingMovies(false);
    }
  }, [axios]);

  useEffect(() => {
    const loadMovies = async () => {
      await fetchNowPlayingMovies();
    };

    loadMovies();
  }, [fetchNowPlayingMovies]);

  useEffect(() => {
    if (!selectedMovieId && nowPlayingMovies.length) {
      setSelectedMovieId(nowPlayingMovies[0]._id);
    }
  }, [nowPlayingMovies, selectedMovieId]);

  useEffect(() => {
    const fetchSelectedMovieDetails = async () => {
      if (!selectedMovieId || movieDetailsById[selectedMovieId]) {
        return;
      }

      try {
        const { data } = await axios.get(`/api/show/details/${selectedMovieId}`);

        if (data.success && data.movie) {
          setMovieDetailsById((current) => ({
            ...current,
            [selectedMovieId]: data.movie,
          }));
        }
      } catch (error) {
        console.error("Error fetching movie details:", error);
      }
    };

    fetchSelectedMovieDetails();
  }, [axios, movieDetailsById, selectedMovieId]);

  const selectedMovie = useMemo(
    () => {
      const baseMovie =
        nowPlayingMovies.find((movie) => movie._id === selectedMovieId) || null;

      if (!baseMovie) {
        return null;
      }

      return {
        ...baseMovie,
        ...(movieDetailsById[selectedMovieId] || {}),
      };
    },
    [movieDetailsById, nowPlayingMovies, selectedMovieId],
  );

  const selectedMovieDraft = movieShowDrafts[selectedMovieId] || {
    showTimes: [],
    showPrice: "",
    isSaved: false,
    isCurrentlyRunning: false,
  };
  const showTimes = selectedMovieDraft.showTimes;
  const showPrice = selectedMovieDraft.showPrice;
  const isSaved = selectedMovieDraft.isSaved;
  const isCurrentlyRunning = selectedMovieDraft.isCurrentlyRunning;

  const handleAddShowTime = () => {
    if (!selectedMovieId) {
      toast.error("Select a movie first");
      return;
    }

    if (!dateTimeInput) {
      toast.error("Choose a show date and time");
      return;
    }

    if (showTimes.includes(dateTimeInput)) {
      toast.error("That show time is already added");
      return;
    }

    const sortedShowTimes = [...showTimes, dateTimeInput].sort(
      (first, second) => new Date(first) - new Date(second),
    );

    setMovieShowDrafts((currentDrafts) => ({
      ...currentDrafts,
      [selectedMovieId]: {
        ...selectedMovieDraft,
        showTimes: sortedShowTimes,
        isSaved: false,
      },
    }));
    setDateTimeInput("");
    toast.success("Show time added");
  };

  const handleRemoveShowTime = (timeToRemove) => {
    setMovieShowDrafts((currentDrafts) => ({
      ...currentDrafts,
      [selectedMovieId]: {
        ...selectedMovieDraft,
        showTimes: showTimes.filter((time) => time !== timeToRemove),
        isSaved: false,
      },
    }));
  };

  const handleSaveShows = async () => {
    if (!selectedMovieId) {
      toast.error("Select a movie");
      return;
    }

    if (!showTimes.length) {
      toast.error("Add at least one show time");
      return;
    }

    if (!showPrice || Number(showPrice) <= 0) {
      toast.error("Enter a valid ticket price");
      return;
    }

    try {
      setAddingShow(true);

      const token = await getToken();
      const showsInput = showTimes.reduce((groups, time) => {
        const [date, hourMinute] = time.split("T");
        const timeValue = hourMinute?.slice(0, 5);

        if (!date || !timeValue) {
          return groups;
        }

        const existingGroup = groups.find((group) => group.date === date);
        if (existingGroup) {
          existingGroup.time.push(timeValue);
          return groups;
        }

        groups.push({ date, time: [timeValue] });
        return groups;
      }, []);

      const { data } = await axios.post(
        "/api/show/add",
        {
          movieId: selectedMovie._id,
          movieData: selectedMovie,
          showsInput,
          showPrice: Number(showPrice),
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );

      if (!data.success) {
        throw new Error(data.message || "Unable to add shows.");
      }

      setMovieShowDrafts((currentDrafts) => ({
        ...currentDrafts,
        [selectedMovieId]: {
          ...selectedMovieDraft,
          isSaved: true,
          isCurrentlyRunning: true,
        },
      }));

      await fetchShows();
      toast.success(
        data.message ||
          `Added ${showTimes.length} show${showTimes.length > 1 ? "s" : ""} for ${selectedMovie.title}`,
      );
    } catch (error) {
      console.error("Error adding shows:", error);
      toast.error(
        error.response?.data?.message || error.message || "Unable to add shows.",
      );
    } finally {
      setAddingShow(false);
    }
  };

  const formatShowTime = (value) =>
    new Date(value).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });

  if (isFetchingMovies) {
    return <Loading message="Loading TMDB movies..." />;
  }



  if (!nowPlayingMovies.length) {
    return (
      <section className="min-h-[calc(100vh-144px)] rounded-[28px] border border-black/10 bg-white px-5 py-6 text-black shadow-[0_24px_60px_rgba(15,23,42,0.08)] md:px-7">
        <Title text1="Add" text2="Shows" />
        <div className="mt-8 rounded-2xl border border-dashed border-black/10 bg-[#fcfcfc] px-4 py-10 text-center">
          <p className="text-base font-medium text-black">
            No TMDB movies available right now.
          </p>
          <p className="mt-2 text-sm text-gray-500">
            Check your admin access and TMDB API configuration, then try again.
          </p>
          <button
            type="button"
            onClick={fetchNowPlayingMovies}
            className="mt-5 rounded-xl bg-primary px-4 py-3 text-sm font-medium text-white transition hover:opacity-90"
          >
            Retry Fetch
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="min-h-[calc(100vh-144px)] rounded-[28px] border border-black/10 bg-white px-5 py-6 text-black shadow-[0_24px_60px_rgba(15,23,42,0.08)] md:px-7">
      <Title text1="Add" text2="Shows" />

      <p className="mt-8 text-lg font-medium text-black">Now Playing Movies</p>

      <div className="mt-4 overflow-x-auto pb-2">
        <div className="flex w-max gap-4 pr-4">
          {nowPlayingMovies.map((movie) => {
            const isSelected = selectedMovieId === movie._id;

            return (
              <button
                key={movie._id}
                type="button"
                onClick={() => setSelectedMovieId(movie._id)}
                className={`relative w-40 overflow-hidden rounded-2xl border text-left transition duration-300 ${
                  isSelected
                    ? "border-primary shadow-[0_10px_30px_rgba(0,0,0,0.08)]"
                    : "border-black/10 hover:-translate-y-1 hover:border-black/20"
                }`}
              >
                <div className="relative aspect-[2/3] overflow-hidden">
                  <img
                    src={movie.poster_path}
                    alt={movie.title}
                    className="h-full w-full object-cover brightness-90"
                  />
                  <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-black/70 p-2 text-xs">
                    <p className="flex items-center gap-1 text-gray-200">
                      <StarIcon className="h-3.5 w-3.5 fill-primary text-primary" />
                      {movie.vote_average.toFixed(1)}
                    </p>
                    <p className="text-gray-300">
                      {kConverter(movie.vote_count)} votes
                    </p>
                  </div>
                </div>

                <div className="bg-white px-3 py-2">
                  <p className="truncate text-sm font-medium text-black">
                    {movie.title}
                  </p>
                  <p className="mt-1 text-xs text-gray-500">
                    {movie.release_date}
                  </p>
                </div>

                {isSelected && (
                  <div className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-primary">
                    <CheckIcon
                      className="h-4 w-4 text-white"
                      strokeWidth={2.5}
                    />
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 rounded-2xl border border-black/10 bg-[#fcfcfc] p-5">
          <p className="text-sm uppercase tracking-[0.24em] text-gray-500">
            Show Setup
          </p>

          <div className="mt-5 grid gap-4 md:grid-cols-[1fr_auto]">
            <label className="block">
              <span className="text-sm text-gray-600">Show Date & Time</span>
              <input
                type="datetime-local"
                value={dateTimeInput}
                onChange={(event) => setDateTimeInput(event.target.value)}
                className="mt-2 w-full rounded-xl border border-black/10 bg-white px-4 py-3 text-sm text-black outline-none transition focus:border-primary"
              />
            </label>

            <button
              type="button"
              onClick={handleAddShowTime}
              className="mt-6 inline-flex h-fit items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-medium text-white transition hover:opacity-90"
            >
              <PlusIcon className="h-4 w-4" />
              Add Time
            </button>
          </div>

          <label className="mt-5 block">
            <span className="text-sm text-gray-600">Ticket Price</span>
            <div className="mt-2 flex items-center rounded-xl border border-black/10 bg-white px-4">
              <IndianRupeeIcon className="h-4 w-4 text-gray-500" />
              <input
                type="number"
                min="0"
                value={showPrice}
                onChange={(event) =>
                  setMovieShowDrafts((currentDrafts) => ({
                    ...currentDrafts,
                    [selectedMovieId]: {
                      ...selectedMovieDraft,
                      showPrice: event.target.value,
                      isSaved: false,
                    },
                  }))
                }
                placeholder={`${currency} 0`}
                className="w-full bg-transparent px-3 py-3 text-sm text-black outline-none"
              />
            </div>
          </label>

          <div className="mt-5">
            <p className="text-sm text-gray-600">Selected Show Times</p>

            {showTimes.length ? (
              <div className="mt-3 flex flex-wrap gap-3">
                {showTimes.map((time) => (
                  <div
                    key={time}
                    className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-white px-3 py-2 text-sm text-gray-700 shadow-sm"
                  >
                    <Clock3Icon className="h-4 w-4 text-primary" />
                    <span>{formatShowTime(time)}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveShowTime(time)}
                      className="text-gray-400 transition hover:text-black"
                    >
                      <XIcon className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-sm text-gray-500">
                No show times added yet.
              </p>
            )}
          </div>
        </div>

        <div className="min-w-0 rounded-2xl border border-black/10 bg-[#fcfcfc] p-5">
          <p className="text-sm uppercase tracking-[0.24em] text-gray-500">
            Preview
          </p>

          {selectedMovie ? (
            <>
              <div className="mt-5 flex min-w-0 items-start gap-3">
                <img
                  src={selectedMovie.poster_path}
                  alt={selectedMovie.title}
                  className="h-24 w-16 shrink-0 rounded-xl object-cover"
                />

                <div className="min-w-0 flex-1 overflow-hidden">
                  <p className="truncate text-base font-medium text-black">
                    {selectedMovie.title}
                  </p>
                  <p className="mt-1 line-clamp-3 text-sm text-gray-600">
                    {selectedMovie.overview}
                  </p>
                </div>
              </div>

              <div className="mt-5 space-y-3 text-sm text-gray-600">
                <div className="flex items-center justify-between border-b border-black/8 pb-3">
                  <span>Language</span>
                  <span className="uppercase text-black">
                    {selectedMovie.original_language}
                  </span>
                </div>
                <div className="flex items-center justify-between border-b border-black/8 pb-3">
                  <span>Runtime</span>
                  <span className="text-black">
                    {selectedMovie.runtime ? `${selectedMovie.runtime} min` : "Loading..."}
                  </span>
                </div>
                <div className="flex items-center justify-between border-b border-black/8 pb-3">
                  <span>Ticket Price</span>
                  <span className="text-black">
                    {showPrice ? `${currency} ${showPrice}` : "Not set"}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Total Shows</span>
                  <span className="text-black">{showTimes.length}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleSaveShows}
                disabled={addingShow}
                className="mt-6 w-full rounded-xl bg-black px-4 py-3 text-sm font-semibold text-white transition hover:bg-black/85"
              >
                {addingShow
                  ? "Adding Shows..."
                  : isCurrentlyRunning
                    ? "Shows Added"
                    : isSaved
                      ? "Add Shows"
                      : "Add Shows"}
              </button>
            </>
          ) : (
            <div className="mt-5 rounded-2xl border border-dashed border-black/10 bg-white px-4 py-10 text-center text-sm text-gray-500">
              Select a movie to configure its shows.
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default AddShows;
