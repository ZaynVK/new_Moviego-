import React from "react";

import MovieCard from "../components/MovieCard";
import BlurCircle from "../components/BlurCircle";
import { useAppContext } from "../context/AppContext";

const Movies = () => {
  const {shows} = useAppContext();
  if (!shows.length) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center px-6 text-center">
        <h1 className="text-3xl font-bold text-black">No movies available</h1>
        <p className="mt-2 text-sm text-zinc-600">Please check back in a while.</p>
      </div>
    );
  }

  return (
    <section className="relative overflow-hidden px-4 pb-20 pt-24 sm:px-6 md:px-12 md:pt-32 lg:px-20 xl:px-32">
      <BlurCircle top="40px" left="-80px" size="340px" opacity={0.45} color="24, 24, 27" />
      <BlurCircle bottom="120px" right="-80px" size="360px" opacity={0.35} color="39, 39, 42" />

      <div className="mx-auto w-full max-w-7xl">
        <div className="mb-2">
          <div className="relative w-fit overflow-hidden rounded-2xl border border-zinc-200/80 bg-white/70 px-4 py-3 shadow-[0_8px_24px_rgba(0,0,0,0.06)] backdrop-blur-sm md:px-5 md:py-3">
            <h1 className="relative z-10 text-2xl font-semibold tracking-tight text-zinc-900 sm:text-3xl md:text-4xl">
              Now Showing
            </h1>
          </div>
        </div>

        <div className="mt-10 grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-8">
          {shows.map((movie, index) => (
            <div key={movie._id} className="flex justify-center">
              <MovieCard movie={movie} index={index} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Movies;
