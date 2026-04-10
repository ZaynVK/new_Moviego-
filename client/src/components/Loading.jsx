import React, { useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";

const Loading = ({ message = "Loading..." }) => {
  const {nextUrl} = useParams();
  const navigate = useNavigate();

  useEffect(() => {
    if (nextUrl) {
      setTimeout(() => {
        navigate('/' + nextUrl);
      }, 8000);
    }
  }, []);

  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-6">
      <div className="relative h-16 w-16">
        <div className="absolute inset-0 rounded-full border-4 border-zinc-200" />
        <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-zinc-900 animate-spin" />
        <div className="absolute inset-2 rounded-full bg-zinc-100 animate-pulse" />
      </div>

      <p className="mt-5 text-sm font-medium text-zinc-700">{message}</p>

      <div className="mt-3 flex items-center gap-1.5">
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-zinc-700 [animation-delay:0ms]" />
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-zinc-700 [animation-delay:150ms]" />
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-zinc-700 [animation-delay:300ms]" />
      </div>
    </div>
  );
};

export default Loading;
