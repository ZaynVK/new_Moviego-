import React, { useState, useEffect } from "react";
import { assets } from "../assets/assets";
import { ArrowRight, Calendar, Clock } from "lucide-react";
import { useNavigate } from "react-router-dom";

const HeroSection = () => {
  const navigate = useNavigate();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFading, setIsFading] = useState(false);

  const upcomingMovies = [
    {
      title: "Dune: 3",
      subtitle: "Messiah",
      description:
        "Paul Atreides faces the cost of prophecy as political power, holy war, and destiny collide across Arrakis in the next chapter of the Dune saga.",
      year: "2026",
      runtime: "3h:15m",
      genre: "Epic Sci-Fi | Adventure | Drama",
      image:
        "https://image.tmdb.org/t/p/original/f2GKTP0VbN96qTzz3o6qvAuMTeh.jpg",
    },
    {
      title: "Superman",
      subtitle: "Legacy",
      description:
        "A young Clark Kent struggles to reconcile his Kryptonian heritage with his human upbringing as he begins his journey as the protector of Metropolis.",
      year: "2025",
      runtime: "2h:40m",
      genre: "Action | Adventure | Sci-Fi",
      image:
        "https://image.tmdb.org/t/p/original/eGX66zonvc4bXg3rM08RUxdYSDx.jpg",
    },
    {
      title: "The Batman",
      subtitle: "Part II",
      description:
        "Gotham's Dark Knight continues his descent into the city's criminal underworld as a new threat emerges to challenge his vigilante justice.",
      year: "2026",
      runtime: "3h:00m",
      genre: "Action | Crime | Drama",
      image:
        "https://image.tmdb.org/t/p/original/gVqv06JLW4RF1NVimzDXpJ7u9fy.jpg",
    },
    {
      title: "Avengers",
      subtitle: "Doomsday",
      description:
        "The culmination of the Multiverse Saga finds the Earth's mightiest heroes facing a threat that spans across every reality ever known, forcing a desperate stand for existence itself.",
      year: "2026",
      runtime: "3h:30m",
      genre: "Action | Sci-Fi | Adventure",
      image:
        "https://image.tmdb.org/t/p/original/8HkIe2i4ScpCkcX9SzZ9IPasqWV.jpg",
    },
    {
      title: "Dhurandhar",
      subtitle: "The Revenge",
      description:
        "Driven by vengeance and fueled by pain, he embarks on a relentless path to dismantle the forces that destroyed his lifeâ€”one by oneâ€”until justice is served.",
      year: "2026",
      runtime: "2h:35m",
      genre: "Action | Thriller | Revenge Drama",
      image:
        "https://image.tmdb.org/t/p/original/t9hqmlzJyq4F9j70dAzEHuSfHpN.jpg",
    },
    {
  title: "Michael",
  subtitle: "The King of Pop",
  description:
    "A biographical journey into the life of Michael Jackson, showcasing his rise to global stardom, groundbreaking music, and the personal struggles behind the legend.",
  year: "2026",
  runtime: "2h:30m",
  genre: "Biography | Music | Drama",
  image:
    "https://image.tmdb.org/t/p/original/luL6p5zmk2POmmpFeNcBbGXacdB.jpg",
},

{
  title: "Spider-Man",
  subtitle: "Brand New Day",
  description:
    "Peter Parker faces a fresh start after the events of the multiverse, rebuilding his life while confronting new threats that challenge his identity as Spider-Man.",
  year: "2026",
  runtime: "2h:20m",
  genre: "Action | Adventure | Sci-Fi",
  image:
    "https://image.tmdb.org/t/p/original/j6vMc3V80WBgSuEYosuJTabzDTb.jpg",
},

{
  title: "Project Hail Mary",
  subtitle: "The Last Hope",
  description:
    "A lone astronaut, Ryland Grace, awakens on a spaceship with no memory, only to discover he must save humanity from extinction through a daring interstellar mission.",
  year: "2026",
  runtime: "2h:40m",
  genre: "Sci-Fi | Adventure | Drama",
  image:
    "https://image.tmdb.org/t/p/original/qL4dBGLkWOVP5vImN7EEoqJQYd8.jpg",
  style: {
    transform: "scaleX(-1)"
  }
},
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setIsFading(true);
      setTimeout(() => {
        setCurrentIndex((prev) => (prev + 1) % upcomingMovies.length);
        setIsFading(false);
      }, 800); // 800ms duration for the "blur out" before data swap
    }, 10000); // 10 seconds per slide

    return () => clearInterval(timer);
  }, [upcomingMovies.length]);

  const currentMovie = upcomingMovies[currentIndex];

  return (
    <section className="relative w-full min-h-screen overflow-hidden">
      <img
        src={currentMovie.image}
        alt=""
        className={`absolute inset-0 w-full h-full object-cover object-[50%_25%] text-transparent bg-black transition-all duration-1000 ease-in-out ${
          isFading
            ? "scale-105 blur-2xl opacity-0"
            : "scale-100 blur-0 opacity-100"
        }`}
      />

      <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/65 to-black/25" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/10" />

      <div
        className={`relative z-5 min-h-screen flex items-center px-2 md:px-10 lg:px-24 xl:px-32 text-white transition-all duration-700 ease-in-out ${
          isFading
            ? "opacity-0 translate-y-4 blur-md"
            : "opacity-100 translate-y-0 blur-0"
        }`}
      >
        <div className="w-full max-w-2xl">
          <h1 className="mt-6 text-4xl font-semibold leading-tight tracking-tight md:text-6xl lg:text-7xl">
            {currentMovie.title}
            <br />
            <span className="text-zinc-200">{currentMovie.subtitle}</span>
          </h1>

          <div className="mt-5 flex flex-wrap items-center gap-6 text-sm text-zinc-300">
            <span>{currentMovie.genre}</span>
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-zinc-100" />
              {currentMovie.year}
            </div>
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-zinc-100" />
              Runtime {currentMovie.runtime}
            </div>
          </div>

          <p className="mt-6 max-w-2xl text-sm leading-relaxed text-zinc-300 md:text-base">
            {currentMovie.description}
          </p>

          <button
            onClick={() => navigate("/movies")}
            className="group
            mt-7
            flex items-center gap-2 px-6 py-3
            rounded-full text-sm md:text-base font-medium
            bg-white text-black
            border border-white
            shadow-[0_8px_25px_rgba(0,0,0,0.15)]
            transition-all duration-300 ease-out
            hover:scale-115
            hover:shadow-[0_0_20px_rgba(255,255,255,0.7)]"
          >
            <span className="flex items-center gap-2">
              Movies
              <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" />
            </span>
          </button>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
