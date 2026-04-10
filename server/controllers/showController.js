import axios from "axios";
import Movie from "../models/Movie.js";
import Show from "../models/Show.js";

const TMDB_IMAGE_BASE_URL = "https://image.tmdb.org/t/p/original";

const getTmdbImageUrl = (path) => {
  if (!path) {
    return "";
  }

  if (path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }

  return `${TMDB_IMAGE_BASE_URL}${path}`;
};

const normalizeTmdbMovie = (movie) => ({
  ...movie,
  _id: String(movie.id),
  poster_path: getTmdbImageUrl(movie.poster_path),
  backdrop_path: getTmdbImageUrl(movie.backdrop_path),
});

const buildMovieFromPayload = (movieId, movieData = {}) => ({
  _id: String(movieId),
  title: movieData.title || "Untitled Movie",
  overview: movieData.overview || "Overview not available.",
  release_date: movieData.release_date || "",
  poster_path: getTmdbImageUrl(movieData.poster_path) || "https://placehold.co/600x900?text=Movie",
  backdrop_path:
    getTmdbImageUrl(movieData.backdrop_path) ||
    getTmdbImageUrl(movieData.poster_path) ||
    "https://placehold.co/1280x720?text=Movie",
  original_language: movieData.original_language || "",
  tagline: movieData.tagline || "",
  genres: Array.isArray(movieData.genres)
    ? movieData.genres
    : Array.isArray(movieData.genre_ids)
      ? movieData.genre_ids.map((genreId) => ({ id: genreId, name: `Genre ${genreId}` }))
      : [],
  casts: Array.isArray(movieData.casts) ? movieData.casts : [],
  vote_average: Number(movieData.vote_average) || 0,
  runtime: Number(movieData.runtime) || 0,
});

// Controller to fetch now playing movies from TMDB API
export const getNowPlayingMovies = async (req, res) => {
  try {
    if (!process.env.TMDB_API_KEY) {
      console.error("TMDB_API_KEY is not set in environment variables.");
      return res.status(500).json({
        success: false,
        message: "Server configuration error: TMDB API key is missing.",
      });
    }

    const { data } = await axios.get(
      "https://api.themoviedb.org/3/movie/now_playing",
      {
        headers: {
          Authorization: `Bearer ${process.env.TMDB_API_KEY}`,
        },
      },
    );
    const movies = data.results.map(normalizeTmdbMovie);
    res.json({ success: true, movies });
  } catch (error) {
    console.error(
      "Error fetching now playing movies from TMDB:",
      error.message,
    );
    // Check if the error is from the TMDB API call
    if (error.response) {
      console.error("TMDB API Error Response Data:", error.response.data);
      console.error("TMDB API Error Status:", error.response.status);
    }
    if (error.response && error.response.status) {
      // Forward specific TMDB error messages if available
      return res.status(error.response.status).json({
        success: false,
        message: `Error from TMDB API: ${error.response.statusText || error.message}`,
        details: error.response.data, // Include TMDB's error details for more context
      });
    }
    res.status(500).json({
      success: false,
      message: "Unable to fetch now playing movies from external API.",
    });
  }
};

// Controller to fetch full TMDB details for a single movie
export const getMovieDetails = async (req, res) => {
  try {
    const { movieId } = req.params;

    if (!process.env.TMDB_API_KEY) {
      return res.status(500).json({
        success: false,
        message: "Server configuration error: TMDB API key is missing.",
      });
    }

    const [movieDetailsResponse, movieCreditsResponse] = await Promise.all([
      axios.get(`https://api.themoviedb.org/3/movie/${movieId}`, {
        headers: {
          Authorization: `Bearer ${process.env.TMDB_API_KEY}`,
        },
      }),
      axios.get(`https://api.themoviedb.org/3/movie/${movieId}/credits`, {
        headers: {
          Authorization: `Bearer ${process.env.TMDB_API_KEY}`,
        },
      }),
    ]);

    const data = movieDetailsResponse.data;
    const credits = movieCreditsResponse.data;

    res.json({
      success: true,
      movie: {
        ...normalizeTmdbMovie(data),
        runtime: data.runtime || 0,
        genres: data.genres || [],
        tagline: data.tagline || "",
        casts: Array.isArray(credits?.cast)
          ? credits.cast.map((cast) => ({
              ...cast,
              profile_path: getTmdbImageUrl(cast.profile_path),
            }))
          : [],
      },
    });
  } catch (error) {
    console.error("Error fetching movie details from TMDB:", error.message);

    if (error.response && error.response.status) {
      return res.status(error.response.status).json({
        success: false,
        message: `Error from TMDB API: ${error.response.statusText || error.message}`,
      });
    }

    res.status(500).json({
      success: false,
      message: "Unable to fetch movie details from external API.",
    });
  }
};

//API to add a new show to the databse
export const addShow = async (req, res) => {
  try {
    const { movieId, showsInput, showPrice, movieData } = req.body;

    if (!movieId || !Array.isArray(showsInput) || !showsInput.length) {
      return res.json({
        success: false,
        message: "Movie and at least one show time are required.",
      });
    }

    if (!showPrice || Number(showPrice) <= 0) {
      return res.json({
        success: false,
        message: "A valid show price is required.",
      });
    }

    let movie = await Movie.findById(movieId);
    if (!movie) {
      let movieDetails = buildMovieFromPayload(movieId, movieData);

      try {
        const [movieDetailsResponse, movieCreditsResponse] = await Promise.all([
          axios.get(`https://api.themoviedb.org/3/movie/${movieId}`, {
            headers: {
              Authorization: `Bearer ${process.env.TMDB_API_KEY}`,
            },
          }),
          axios.get(`https://api.themoviedb.org/3/movie/${movieId}/credits`, {
            headers: {
              Authorization: `Bearer ${process.env.TMDB_API_KEY}`,
            },
          }),
        ]);

        const movieApiData = movieDetailsResponse.data;
        const movieCreditsData = movieCreditsResponse.data;
        movieDetails = {
          _id: String(movieId),
          title: movieApiData.title,
          overview: movieApiData.overview,
          release_date: movieApiData.release_date,
          poster_path: getTmdbImageUrl(movieApiData.poster_path),
          backdrop_path: getTmdbImageUrl(movieApiData.backdrop_path),
          original_language: movieApiData.original_language,
          tagline: movieApiData.tagline || "",
          genres: movieApiData.genres,
          casts: movieCreditsData.cast.map((cast) => ({
            ...cast,
            profile_path: getTmdbImageUrl(cast.profile_path),
          })),
          vote_average: movieApiData.vote_average,
          runtime: movieApiData.runtime,
        };
      } catch (tmdbError) {
        console.error(
          `TMDB details fetch failed for movie ${movieId}, falling back to client payload:`,
          tmdbError.message,
        );
      }

      movie = await Movie.create(movieDetails);
    }
    const requestedShowTimes = [];
    showsInput.forEach((show) => {
      const showDate = show.date;
      show.time.forEach((time) => {
        const dateTimeString = `${showDate}T${time}`;
        requestedShowTimes.push(new Date(dateTimeString));
      });
    });

    const existingShows = await Show.find({
      movie: movieId,
      showDateTime: { $in: requestedShowTimes },
    }).select("showDateTime");

    const existingShowTimeSet = new Set(
      existingShows.map((show) => new Date(show.showDateTime).getTime()),
    );

    const showsToCreate = requestedShowTimes
      .filter((showDateTime) => !existingShowTimeSet.has(showDateTime.getTime()))
      .map((showDateTime) => ({
        movie: movieId,
        showDateTime,
        showPrice: Number(showPrice),
        occupiedSeats: {},
      }));

    if (showsToCreate.length > 0) {
      await Show.insertMany(showsToCreate);
    }

    if (!showsToCreate.length) {
      return res.json({
        success: true,
        message: "All selected shows already exist.",
        createdCount: 0,
      });
    }

    res.json({
      success: true,
      message: "Show added successfully",
      createdCount: showsToCreate.length,
    });
  } catch (error) {
    console.error(error);
    res.json({ success: false, message: error.message });
  }
};

//API to get all shows of a movie from the database
export const getShows = async (req, res) => {
  try {
    const shows = await Show.find().populate("movie").sort({ showDateTime: 1 });
    const uniqueShows = [];
    const seenMovieIds = new Set();

    shows.forEach((show) => {
      if (!show.movie) {
        return;
      }

      const movieId = String(show.movie._id);
      if (seenMovieIds.has(movieId)) {
        return;
      }

      seenMovieIds.add(movieId);
      uniqueShows.push(show.movie);
    });

    res.json({ success: true, shows: uniqueShows });
  } catch (error) {
    console.error(error);
    res.json({ success: false, message: error.message });
  }
};

//API to get a single show form the database
export const getShow = async (req, res) => {
  try {
    const { movieId } = req.params;
    const shows = await Show.find({ movie: movieId }).sort({ showDateTime: 1 });
    const movie = await Movie.findById(movieId);
    if (!movie) {
      return res.json({ success: false, message: "Movie not found" });
    }

    const dataTime = {};
    shows.forEach((show) => {
      const date = show.showDateTime.toISOString().split("T")[0];
      const time = show.showDateTime.toISOString().split("T")[1].split(".")[0];
      if (!dataTime[date]) {
        dataTime[date] = [];
      }
      dataTime[date].push({ time: show.showDateTime, showId: show._id });
    });
    res.json({ success: true, movie, shows: dataTime });
  } catch (error) {
    console.error(error);
    res.json({ success: false, message: error.message });
  }
};
