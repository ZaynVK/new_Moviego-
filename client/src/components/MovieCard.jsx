import { StarIcon } from "lucide-react";
import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import timeFormat from "../lib/timeFormat";
import { assets } from "../assets/assets";

const MovieCard = ({ movie, index }) => {
    const navigate = useNavigate();
    const cardRef = useRef(null);
    const [visible, setVisible] = useState(false);
    const [mousePos, setMousePos] = useState({ x: 50, y: 50 });

    // Smooth fade-in on scroll
    useEffect(() => {
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setVisible(true);
                }
            },
            { threshold: 0.2 }
        );

        if (cardRef.current) observer.observe(cardRef.current);

        return () => observer.disconnect();
    }, []);

    // Floating hover light
    const handleMouseMove = (e) => {
        const rect = cardRef.current.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;
        setMousePos({ x, y });
    };

    return (
        <div
            ref={cardRef}
            onMouseMove={handleMouseMove}
            className={`group relative mx-auto w-full max-w-[235px] sm:max-w-[255px] overflow-hidden rounded-[26px] 
      bg-[linear-gradient(180deg,rgba(255,255,255,0.98),rgba(252,249,245,0.98))] backdrop-blur-md border border-black/12
      transition-all duration-400 will-change-transform
      hover:-translate-y-1 hover:border-black/20 hover:shadow-[0_20px_45px_rgba(0,0,0,0.12)]
      ${visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-10"}`}
            style={{
                transitionDelay: `${index * 100}ms`,
            }}
        >
            {/* Dynamic hover light */}
            <div
                className="pointer-events-none absolute inset-0 z-20 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
                style={{
                    background: `radial-gradient(420px circle at ${mousePos.x}% ${mousePos.y}%, rgba(205,166,99,0.16), rgba(17,17,17,0.02) 38%, transparent 70%)`,
                }}
            />

            <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-amber-50/80 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />

            <div className="relative mx-3 mt-3 h-36 md:h-40 w-auto overflow-hidden rounded-[20px] border border-black/10">
                <img
                    onClick={() => {
                        navigate(`/movies/${movie._id}`);
                        scrollTo(0, 0);
                    }}
                    src={movie.backdrop_path}
                    alt={movie.title}
                    onError={(e) => {
                        if (e.currentTarget.src !== movie.poster_path) {
                            e.currentTarget.src = movie.poster_path || assets.screenImage;
                            return;
                        }
                        e.currentTarget.src = assets.screenImage;
                    }}
                    className="h-full w-full cursor-pointer object-cover transition-transform duration-700 ease-out group-hover:scale-110"
                />

                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />
            </div>

            <div className="px-4 pt-3.5 pb-4">
                <h4 className="text-sm md:text-[15px] font-semibold tracking-[-0.02em] text-black truncate">
                    {movie.title}
                </h4>

                <p className="text-xs text-black/55 mt-1.5 leading-5">
                    {new Date(movie.release_date || Date.now()).getFullYear()} {" | "}
                    {(movie.genres || []).slice(0, 2).map((g) => g.name).join(" | ") || "Movie"} {" | "}
                    {timeFormat(Number(movie.runtime) || 0)}
                </p>

                <div className="flex items-center justify-between mt-4">
                    <button
                        onClick={() => {
                            navigate(`/movies/${movie._id}`);
                            scrollTo(0, 0);
                        }}
                        className="btn-buy-ticket px-3.5 py-1.5 text-xs font-medium
            border border-black/10 bg-black text-white
            rounded-full
            transition-all duration-300 hover:bg-black/85"
                    >
                        Buy Tickets
                    </button>

                    <p className="flex items-center gap-1 text-sm text-black/70">
                        <StarIcon className="w-4 h-4 text-amber-500 fill-amber-400" />
                        {Number(movie.vote_average || 0).toFixed(1)}
                    </p>
                </div>
            </div>
        </div>
    );
};

export default MovieCard;
