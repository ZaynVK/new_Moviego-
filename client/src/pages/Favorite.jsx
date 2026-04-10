import React, { useEffect } from "react";
import MovieCard from "../components/MovieCard";
import BlurCircle from "../components/BlurCircle";
import { useAppContext } from "../context/AppContext";

const Favorites = () => {
  const { favoriteMovies, fetchFavoriteMovies, user } = useAppContext();

  useEffect(() => {
    if (user) {
      fetchFavoriteMovies();
    }
  }, [user]);

  return favoriteMovies.length > 0 ? (
    <div className="relative my-40 mb-60 min-h-[80vh] overflow-hidden px-6 md:px-16 lg:px-40 xl:px-44">
      <BlurCircle
        top="40px"
        left="-80px"
        size="280px"
        opacity={0.45}
        color="24, 24, 27"
      />
      <BlurCircle
        bottom="-30px"
        right="-90px"
        size="320px"
        opacity={0.35}
        color="39, 39, 42"
      />

      <h1 className="relative my-4 text-lg font-medium">My Favorite Movies</h1>
      <div className="relative flex flex-wrap gap-8 max-sm:justify-center">
        {favoriteMovies.map((movie) => (
          <MovieCard movie={movie} key={movie._id} />
        ))}
      </div>
    </div>
  ) : (
    <div className="flex h-screen flex-col items-center justify-center px-6 text-center">
      <h1 className="text-3xl font-bold">No favorite movies yet</h1>
      <p className="mt-3 text-sm text-zinc-600">
        Movies you mark with the heart icon will appear here.
      </p>
    </div>
  );
};

export default Favorites;
