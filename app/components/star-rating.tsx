import { useState } from "react";
import { Star } from "lucide-react";
import { cn } from "~/lib/utils";

interface StarRatingProps {
  rating: number;
  maxStars?: number;
  interactive?: boolean;
  onRate?: (rating: number) => void;
  size?: "sm" | "md";
}

export function StarRating({
  rating,
  maxStars = 5,
  interactive = false,
  onRate,
  size = "md",
}: StarRatingProps) {
  const [hoverRating, setHoverRating] = useState(0);

  const displayRating = hoverRating || rating;
  const iconSize = size === "sm" ? "size-3.5" : "size-5";

  return (
    <div className="inline-flex items-center gap-0.5">
      {Array.from({ length: maxStars }, (_, i) => {
        const starValue = i + 1;
        const filled = starValue <= Math.round(displayRating);

        if (interactive) {
          return (
            <button
              key={i}
              type="button"
              className="cursor-pointer p-0.5 transition-colors hover:scale-110"
              onClick={() => onRate?.(starValue)}
              onMouseEnter={() => setHoverRating(starValue)}
              onMouseLeave={() => setHoverRating(0)}
              aria-label={`Rate ${starValue} star${starValue !== 1 ? "s" : ""}`}
            >
              <Star
                className={cn(
                  iconSize,
                  filled
                    ? "fill-yellow-400 text-yellow-400"
                    : "fill-none text-muted-foreground/40"
                )}
              />
            </button>
          );
        }

        return (
          <Star
            key={i}
            className={cn(
              iconSize,
              filled
                ? "fill-yellow-400 text-yellow-400"
                : "fill-none text-muted-foreground/40"
            )}
          />
        );
      })}
    </div>
  );
}
