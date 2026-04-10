import React, { useEffect, useMemo } from "react";
import { MessageSquareQuote, Star, ThumbsDown, ThumbsUp } from "lucide-react";
import { dummyShowsData } from "../assets/assets";

const reviewSeeds = [
  {
    reviewer: "Akhil R",
    quote: "Packed house, sharp pacing, and the last act absolutely landed.",
    badge: "First Day Crowd",
    hashtags: ["#Housefull", "#MassResponse", "#MustWatch"],
    likes: "6.7K",
  },
  {
    reviewer: "Meera S",
    quote:
      "The crowd reactions made it better. Worth watching on the big screen.",
    badge: "Weekend Pick",
    hashtags: ["#FamilyWatch", "#FeelGood", "#CrowdPleaser"],
    likes: "4.9K",
  },
  {
    reviewer: "Nithin K",
    quote:
      "Strong visuals, good performances, and a clean theatrical experience.",
    badge: "Audience Favorite",
    hashtags: ["#BigScreenRush", "#ActionNight", "#WorthIt"],
    likes: "3.8K",
  },
  {
    reviewer: "Pranavi T",
    quote:
      "Music, staging, and interval block worked really well with the audience.",
    badge: "Repeat Watch",
    hashtags: ["#WowMusic", "#IntervalBang", "#CrowdMood"],
    likes: "5.1K",
  },
];

const AudienceReviewsSection = () => {
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.remove("opacity-0", "translate-y-12");
            entry.target.classList.add("opacity-100", "translate-y-0");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15, rootMargin: "0px 0px -50px 0px" },
    );

    const elements = document.querySelectorAll(".scroll-reveal");
    elements.forEach((el) => observer.observe(el));

    return () => observer.disconnect();
  }, []);

  const reviewCards = useMemo(() => {
    const today = new Date();

    const runningMovies = dummyShowsData
      .filter((movie) => new Date(movie.release_date) <= today)
      .sort((a, b) => b.vote_average - a.vote_average);

    const sourceMovies = runningMovies.length ? runningMovies : dummyShowsData;

    return reviewSeeds.map((seed, index) => {
      const movie = sourceMovies[index % sourceMovies.length];
      return {
        id: `${movie._id}-${index}`,
        title: movie.title,
        rating: movie.vote_average.toFixed(1),
        genre: movie.genres?.[0]?.name || "Drama",
        ...seed,
      };
    });
  }, []);

  return (
    <section className="bg-[linear-gradient(180deg,#fffdfb_0%,#fff6ef_100%)] px-6 py-20 md:px-16 lg:px-24 xl:px-44">
      <div className="scroll-reveal flex flex-col md:flex-row md:items-end justify-between gap-6 opacity-0 translate-y-12 transition-all duration-700 ease-out">
        <div>
          <span className="inline-flex rounded-full border border-black/10 bg-white px-3 py-1 text-[10px] font-medium uppercase tracking-[0.24em] text-black/50">
            Audience Pulse
          </span>
          <h2 className="mt-4 text-3xl font-semibold tracking-[-0.03em] text-black md:text-4xl">
            Top Reviews
          </h2>
          <p className="mt-3 max-w-2xl text-sm text-black/60 md:text-base">
            Real audience reactions, trending tags, and crowd energy from movies
            playing now.
          </p>
        </div>
        <div className="hidden rounded-full bg-black/5 px-4 py-2 text-sm font-medium text-black/80 md:block">
          289.9K review mentions
        </div>
      </div>

      <div className="mt-16 flex flex-col gap-10">
        {reviewCards.map((review) => (
          <article
            key={review.id}
            className="scroll-reveal flex flex-col gap-6 border-b border-black/5 pb-10 opacity-0 translate-y-12 transition-all duration-700 ease-out last:border-0 last:pb-0 md:flex-row md:gap-12"
          >
            <div className="flex w-full shrink-0 items-start gap-4 md:w-[240px]">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-black text-sm font-semibold text-white">
                {review.reviewer
                  .split(" ")
                  .map((part) => part[0])
                  .join("")}
              </div>
              <div>
                <p className="text-base font-semibold text-black">
                  {review.reviewer}
                </p>
                <p className="mt-0.5 text-xs text-black/50">
                  Booked on MovieGo+
                </p>
                <div className="mt-2 flex w-fit items-center gap-1 rounded-md bg-rose-50 px-2 py-1 text-rose-500">
                  <Star className="h-3.5 w-3.5 fill-current" />
                  <span className="text-sm font-semibold leading-none">
                    {Math.round(Number(review.rating))}
                  </span>
                  <span className="text-[10px] text-black/40">/10</span>
                </div>
              </div>
            </div>

            <div className="flex flex-1 flex-col">
              <div className="mb-3 flex items-center gap-2">
                <MessageSquareQuote className="h-5 w-5 text-black/20" />
                <h3 className="text-xs font-semibold uppercase tracking-wide text-black/40">
                  {review.title}
                </h3>
              </div>
              <p className="text-lg font-medium leading-relaxed text-black/80 md:text-xl md:leading-9">
                "{review.quote}"
              </p>
              <p className="mt-3 text-sm text-black/50">
                <span className="font-semibold text-black/70">
                  {review.badge}
                </span>{" "}
                • {review.genre} fans are responding well.
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap gap-2">
                  {review.hashtags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-md bg-black/5 px-2.5 py-1 text-xs font-medium text-black/60"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
                <div className="flex items-center gap-4 text-black/40">
                  <div className="flex cursor-pointer items-center gap-1.5 transition hover:text-black/80">
                    <ThumbsUp className="h-4 w-4" />
                    <span className="text-sm font-medium">{review.likes}</span>
                  </div>
                  <ThumbsDown className="h-4 w-4 cursor-pointer transition hover:text-black/80" />
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
};

export default AudienceReviewsSection;
