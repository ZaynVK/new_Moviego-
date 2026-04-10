import React, { useState } from 'react';
import { dummyTrailers } from '../assets/assets';
import ReactPlayer from 'react-player';
import { PlayCircleIcon } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const TrailerSection = () => {
    const navigate = useNavigate();
    const [currentIndex, setCurrentIndex] = useState(0);
    const currentTrailer = dummyTrailers[currentIndex];

    return (
        <section className="relative px-4 md:px-10 lg:px-16 xl:px-20 py-24">
            <div className="w-full rounded-[28px] border border-black/10 bg-white/95 p-6 md:p-8 shadow-[0_24px_64px_rgba(0,0,0,0.1)] backdrop-blur-sm">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        
                        <h2 className="mt-3 text-2xl md:text-3xl font-semibold tracking-tight text-black">
                            Trailers
                        </h2>
                        <p className="mt-2 text-sm text-black/60">
                            Preview what&apos;s playing now and jump between trailers instantly.
                        </p>
                        <p className="mt-3 text-lg font-semibold text-black">
                            {currentTrailer.title}
                        </p>
                    </div>
                    <div className="rounded-xl border border-black/10 bg-white px-4 py-2 text-sm text-black/70">
                        <span className="font-semibold text-black">{String(currentIndex + 1).padStart(2, "0")}</span>
                        <span className="mx-1 text-black/35">/</span>
                        <span>{String(dummyTrailers.length).padStart(2, "0")}</span>
                    </div>
                </div>

                <div className="mt-8">
                    <div className="relative rounded-[26px] border border-black bg-black p-4 md:p-5 shadow-[0_28px_64px_rgba(0,0,0,0.28)]">
                        <div className="pointer-events-none absolute inset-x-6 top-0 h-10 bg-gradient-to-b from-white/20 to-transparent" />
                        <div className="pointer-events-none absolute -left-12 top-1/2 h-28 w-28 -translate-y-1/2 rounded-full bg-red-700/20 blur-3xl" />
                        <div className="pointer-events-none absolute -right-12 top-1/2 h-28 w-28 -translate-y-1/2 rounded-full bg-red-700/20 blur-3xl" />
                        <div className="relative overflow-hidden rounded-[18px] border border-white/15 shadow-inner">
                            <div className="aspect-video">
                                <ReactPlayer
                                    src={currentTrailer.videoUrl || currentTrailer.vedioUrl}
                                    controls
                                    width="100%"
                                    height="100%"
                                />
                            </div>
                        </div>
                    </div>

                    {currentTrailer.movie ? (
                        <div className="mt-4 flex justify-end">
                            <button
                                onClick={() => navigate(`/movies/${currentTrailer.movie._id}`)}
                                className="rounded-full border border-black bg-black px-5 py-2 text-sm font-medium text-white transition hover:bg-black/85"
                            >
                                Book Tickets
                            </button>
                        </div>
                    ) : null}

                    <div className="mt-6 rounded-2xl border border-black bg-white p-4 md:p-5">
                        <p className="mb-4 text-sm font-medium text-black/70">More Trailers</p>
                        <div className="no-scrollbar flex gap-4 overflow-x-auto pb-2">
                            {dummyTrailers.map((trailer, index) => (
                                <button
                                    key={trailer.image}
                                    onClick={() => setCurrentIndex(index)}
                                    className={`group relative shrink-0 w-52 sm:w-60 md:w-64 aspect-video overflow-hidden rounded-2xl border transition-all duration-300 ${
                                        index === currentIndex
                                            ? 'border-black shadow-[0_12px_30px_rgba(0,0,0,0.2)]'
                                            : 'border-black/50 hover:border-black/40'
                                    }`}
                                    aria-label={`Play trailer ${index + 1}`}
                                >
                                    <img
                                        src={trailer.image}
                                        alt={`Trailer ${index + 1}`}
                                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                                    />
                                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
                                    <PlayCircleIcon
                                        strokeWidth={1.8}
                                        className="absolute left-1/2 top-1/2 h-10 w-10 -translate-x-1/2 -translate-y-1/2 text-white"
                                    />
                                    <div className="absolute inset-x-0 bottom-0 p-3 text-left">
                                        <span className="line-clamp-2 text-sm font-semibold text-white">
                                            {trailer.title}
                                        </span>
                                    </div>
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
};

export default TrailerSection;
