import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { CalendarDays, Clock3, Globe2, Heart, PlayCircleIcon, StarIcon } from "lucide-react";
import toast from "react-hot-toast";
import timeFormat from "../lib/timeFormat";
import { assets } from "../assets/assets";
import BlurCircle from "../components/BlurCircle";
import DateSelect from "../components/DateSelect";
import MovieCard from "../components/MovieCard";
import Loading from "../components/Loading";
import { useAppContext } from "../context/AppContext";

const MovieDetails = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const [castImageMap, setCastImageMap] = useState({});
  const [isPageLoading, setIsPageLoading] = useState(true);
  const [showDateTime, setShowDateTime] = useState({});
  const [movieDetails, setMovieDetails] = useState(null);
  const { shows, axios, getToken, user, fetchFavoriteMovies, favoriteMovies } = useAppContext();

  const baseMovie = useMemo(
    () => shows.find((item) => item._id === id),
    [shows, id]
  );

  const movie = useMemo(
    () => {
      if (!baseMovie && !movieDetails) {
        return null;
      }

      return {
        ...(baseMovie || {}),
        ...(movieDetails || {}),
        genres: movieDetails?.genres?.length ? movieDetails.genres : baseMovie?.genres || [],
        casts: movieDetails?.casts?.length ? movieDetails.casts : baseMovie?.casts || [],
        vote_average: Number(movieDetails?.vote_average ?? baseMovie?.vote_average ?? 0),
        runtime: Number(movieDetails?.runtime ?? baseMovie?.runtime ?? 0),
      };
    },
    [baseMovie, movieDetails]
  );

  const isFavorite = favoriteMovies.some(
    (favoriteMovie) => favoriteMovie._id === (movie?._id || id),
  );

  const getShow = async () => {
    try {
      const { data } = await axios.get(`/api/show/${id}`);
      if (data.success) {
        setShowDateTime(data.shows || {});
      }
    }
    catch (error) {
      console.log(error);
    }
  };

  const getMovieDetails = async () => {
    try {
      const { data } = await axios.get(`/api/show/details/${id}`);
      if (data.success) {
        setMovieDetails(data.movie || null);
      }
    } catch (error) {
      console.log(error);
    }
  };

  const handleFavotite = async () => {
    if (!user) {
      toast("Please sign in to manage favorites.");
      return;
    }

    try {
      const token = await getToken();
      const { data } = await axios.post(`/api/user/update-favorite`, { movieId: movie._id }, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (data.success) {
        await fetchFavoriteMovies();
        toast.success(data.message || "Updated favorites successfully.");
      }
    }
    catch (error) {
      console.log(error);
    }
  };

  useEffect(() => {
    setIsPageLoading(true);
    const timer = setTimeout(() => {
      setIsPageLoading(false);
    }, 450);
    return () => clearTimeout(timer);
  }, [id]);

  useEffect(() => {
    if (id) {
      getShow();
      getMovieDetails();
    }
  }, [id]);

  useEffect(() => {
    let active = true;

    const getWikiImage = async (name) => {
      const title = encodeURIComponent(name.replace(/\s+/g, "_"));

      // Try summary endpoint first (usually fastest and returns a clean thumbnail)
      const summaryRes = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${title}`);
      if (summaryRes.ok) {
        const summaryData = await summaryRes.json();
        if (summaryData?.thumbnail?.source) return summaryData.thumbnail.source;
      }

      // Fallback to action API image lookup
      const queryRes = await fetch(
        `https://en.wikipedia.org/w/api.php?action=query&titles=${title}&prop=pageimages&format=json&pithumbsize=400&origin=*`
      );
      if (!queryRes.ok) return "";
      const queryData = await queryRes.json();
      const pages = queryData?.query?.pages || {};
      const firstPage = Object.values(pages)[0];
      return firstPage?.thumbnail?.source || "";
    };

    const loadImages = async () => {
      if (!movie?.casts?.length) {
        if (active) setCastImageMap({});
        return;
      }

      const names = [...new Set(movie.casts.map((cast) => cast.name))];
      const entries = await Promise.all(
        names.map(async (name) => {
          try {
            const image = await getWikiImage(name);
            return [name, image];
          } catch {
            return [name, ""];
          }
        })
      );

      if (active) {
        setCastImageMap(Object.fromEntries(entries));
      }
    };

    loadImages();
    return () => {
      active = false;
    };
  }, [movie?._id, movie?.casts]);

  if (isPageLoading) {
    return <Loading message="Loading movie details..." />;
  }

  if (!movie) {
    return (
      <div className="min-h-[70vh] px-6 pt-32 text-center md:px-16 lg:px-40">
        <p className="text-lg font-semibold text-black">Movie not found</p>
        <p className="mt-2 text-sm text-zinc-600">
          The selected movie is unavailable in the current data.
        </p>
      </div>
    );
  }

  return (
    <section className="relative overflow-hidden px-4 pb-16 pt-24 sm:px-6 md:px-10 md:pt-32 lg:px-20 xl:px-32">
      <BlurCircle top="40px" left="-80px" size="320px" opacity={0.45} color="24, 24, 27" />
      <BlurCircle bottom="30px" right="-90px" size="360px" opacity={0.35} color="39, 39, 42" />

      <div className="relative mx-auto w-full max-w-6xl">
        <div className="grid items-start gap-8 border-b border-zinc-200 pb-10 md:grid-cols-[260px_minmax(0,1fr)] lg:grid-cols-[300px_minmax(0,1fr)] lg:gap-12">
          <div className="mx-auto w-full max-w-[260px]">
            <img
              src={movie.poster_path}
              alt={`${movie.title} poster`}
              onError={(e) => {
                if (e.currentTarget.src !== movie.backdrop_path) {
                  e.currentTarget.src = movie.backdrop_path || assets.screenImage;
                  return;
                }
                e.currentTarget.src = assets.screenImage;
              }}
              className="h-[360px] w-full rounded-[28px] border border-zinc-300 bg-white object-cover shadow-[0_20px_50px_rgba(0,0,0,0.12)] sm:h-[420px] lg:h-[460px]"
            />
          </div>

          <div className="flex min-h-full flex-col justify-center">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-zinc-500">
              {movie.original_language?.toUpperCase() || "ENGLISH"}
            </p>
            <h1 className="mt-3 text-4xl font-semibold tracking-[-0.04em] text-black sm:text-5xl">
              {movie.title}
            </h1>
            {!!movie.tagline && (
              <p className="mt-3 text-lg text-zinc-600">{movie.tagline}</p>
            )}

            <div className="mt-5 flex flex-wrap items-center gap-2.5 text-xs text-zinc-700 sm:text-sm">
              <p className="inline-flex items-center gap-2 rounded-full border border-zinc-300 px-3 py-1.5">
                <StarIcon className="h-4 w-4 fill-black text-black" />
                {movie.vote_average.toFixed(1)} User Rating
              </p>
              <p className="inline-flex items-center gap-2 rounded-full border border-zinc-300 px-3 py-1.5">
                <Clock3 className="h-4 w-4 text-zinc-800" />
                {timeFormat(movie.runtime)}
              </p>
              <p className="inline-flex items-center gap-2 rounded-full border border-zinc-300 px-3 py-1.5">
                <CalendarDays className="h-4 w-4 text-zinc-800" />
                {movie.release_date}
              </p>
              <p className="inline-flex items-center gap-2 rounded-full border border-zinc-300 px-3 py-1.5">
                <Globe2 className="h-4 w-4 text-zinc-800" />
                {movie.original_language?.toUpperCase() || "EN"}
              </p>
            </div>

            <p className="mt-8 max-w-3xl text-base leading-8 text-zinc-700">
              {movie.overview}
            </p>

            <div className="mt-6 flex flex-wrap gap-2.5">
              {(movie.genres || []).map((genre) => (
                <span
                  key={genre.id || genre.name}
                  className="rounded-full border border-zinc-300 px-3 py-1.5 text-xs font-medium text-zinc-700"
                >
                  {genre.name}
                </span>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button className="inline-flex items-center gap-2 rounded-full border border-zinc-300 bg-white px-5 py-3 text-sm font-medium text-zinc-900 transition hover:bg-zinc-100">
                <PlayCircleIcon className="h-5 w-5" />
                Watch Trailer
              </button>
              <a
                href="#dateSelect"
                className="rounded-full bg-black px-6 py-3 text-sm font-medium !text-white transition hover:bg-zinc-800"
              >
                Buy Tickets
              </a>
              <button
                onClick={handleFavotite}
                aria-label="Add to favorites"
                className="rounded-full border border-zinc-300 bg-white p-3 text-zinc-900 transition hover:bg-zinc-100"
              >
                <Heart className={`h-5 w-5 ${isFavorite ? "fill-black text-black" : ""}`} />
              </button>
            </div>
          </div>
        </div>

        <div className="pt-8">
          <p className="text-base font-semibold text-zinc-900 sm:text-lg">Your Favorite Cast</p>
          <div className="no-scrollbar mt-6 overflow-x-auto pb-4">
            <div className="flex w-max items-start gap-6">
              {movie.casts?.slice(0, 12).map((cast, index) => (
                <div
                  key={`${cast.name}-${index}`}
                  className="shrink-0 w-36 h-36
        rounded-2xl
        bg-white
        border border-black/20
        flex flex-col items-center justify-center
        text-center px-4 py-5
        transition-all duration-200
        hover:shadow-[0_8px_20px_rgba(0,0,0,0.08)]"
                >
                  {/* Image */}
                  <img
                    src={castImageMap[cast.name] || cast.profile_path || assets.profile}
                    alt={cast.name}
                    className="h-20 w-20 rounded-full object-cover mb-3"
                    referrerPolicy="no-referrer"
                  />

                  {/* Name */}
                  <p className="text-sm font-medium text-black leading-snug">
                    {cast.name}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto mt-6 w-full max-w-6xl">
        <DateSelect dateTime={showDateTime} id={id} />
        <p className='mt-20 mb-8 text-lg font-semibold text-zinc-900'>
          You May Also Like
        </p>
        <div className='grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4'>
          {shows
            .filter((item) => item._id !== movie._id)
            .slice(0, 4)
            .map((item) => (
              <div key={item._id} className="flex justify-center">
                <MovieCard movie={item} />
              </div>
            ))}
        </div>
      </div>
    </section>
  );
};

export default MovieDetails;
