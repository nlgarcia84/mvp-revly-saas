import { ArrowUpRight, Star } from "lucide-react";

const revlyPlaceId = "ChIJZTpVuqG9pBIRRUB4kcOEmT0";

type GoogleReview = {
  name: string;
  rating: number;
  text?: { text: string };
  authorAttribution: { displayName: string; uri?: string };
  googleMapsUri: string;
};

type GooglePlace = {
  googleMapsUri?: string;
  rating?: number;
  userRatingCount?: number;
  reviews?: GoogleReview[];
};

async function fetchGooglePlace(placeId: string): Promise<GooglePlace | undefined> {
  const apiKey = process.env.GOOGLE_MAPS_API_KEY;
  if (!apiKey) return;

  try {
    const response = await fetch(`https://places.googleapis.com/v1/places/${placeId}?languageCode=es`, {
      cache: "no-store",
      headers: {
        "X-Goog-Api-Key": apiKey,
        "X-Goog-FieldMask": "googleMapsUri,rating,userRatingCount,reviews.name,reviews.rating,reviews.text,reviews.authorAttribution,reviews.googleMapsUri",
      },
      signal: AbortSignal.timeout(3500),
    });
    if (response.ok) return await response.json() as GooglePlace;
  } catch {
    // The verified listing remains reachable if Google cannot load the reviews.
  }
}

async function fetchGoogleRating(placeId: string): Promise<GooglePlace | undefined> {
  const apiKey = process.env.GOOGLE_MAPS_API_KEY;
  if (!apiKey) return;

  // Existing projects can have a key authorized for Place Details (Legacy) only.
  const url = new URL("https://maps.googleapis.com/maps/api/place/details/json");
  url.search = new URLSearchParams({
    place_id: placeId,
    fields: "rating,user_ratings_total",
    key: apiKey,
  }).toString();

  try {
    const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(2500) });
    if (!response.ok) return;
    const payload = await response.json() as { status: string; result?: { rating?: number; user_ratings_total?: number } };
    if (payload.status === "OK" && payload.result) {
      return { rating: payload.result.rating, userRatingCount: payload.result.user_ratings_total };
    }
  } catch {
    // The verified listing remains reachable if Google cannot load the rating.
  }
}

export default async function LandingGoogleReviews() {
  const fallbackMapsUrl = `https://www.google.com/maps/search/?api=1&query=Revly&query_place_id=${revlyPlaceId}`;
  const place = await fetchGooglePlace(revlyPlaceId) ?? await fetchGoogleRating(revlyPlaceId);
  const reviews = place?.reviews?.filter((review) => review.authorAttribution?.displayName && review.googleMapsUri).slice(0, 3) ?? [];
  const mapsUrl = place?.googleMapsUri ?? fallbackMapsUrl;
  const rating = place?.rating;
  const count = place?.userRatingCount ?? 0;

  return (
    <section aria-labelledby="landing-google-reviews-title" className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20">
      <div className="flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p translate="no" className="mb-2 text-sm text-neutral-300">Google Maps</p>
          <h2 id="landing-google-reviews-title" className="text-3xl font-semibold tracking-tight sm:text-4xl">Opiniones sobre Revly</h2>
          {rating !== undefined && count > 0 && (
            <p className="mt-3 flex items-center gap-2 text-sm text-neutral-300">
              <Star size={16} fill="currentColor" className="text-amber-300" aria-hidden="true" />
              <span>{rating.toLocaleString("es-ES", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} de 5 · {count} {count === 1 ? "valoración" : "valoraciones"}</span>
            </p>
          )}
        </div>
        <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-violet-200 hover:underline">
          Ver opiniones en Google <ArrowUpRight size={16} aria-hidden="true" />
        </a>
      </div>
      {reviews.length > 0 && (
        <>
          <ul className="mt-7 grid gap-4 md:grid-cols-3">
            {reviews.map((review) => (
              <li key={review.name} className="flex flex-col gap-4 rounded-2xl border border-violet-300/15 bg-violet-950/15 p-5 sm:p-6">
                <span aria-label={`Valoración: ${review.rating} de 5 estrellas`} className="flex gap-1 text-amber-300">
                  {Array.from({ length: 5 }, (_, i) => <Star key={i} size={16} fill={i < review.rating ? "currentColor" : "none"} aria-hidden="true" />)}
                </span>
                {review.text?.text && <blockquote className="line-clamp-5 text-sm leading-6 text-neutral-100">{review.text.text}</blockquote>}
                <div className="mt-auto flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-sm">
                  {review.authorAttribution.uri ? (
                    <a href={review.authorAttribution.uri} target="_blank" rel="noopener noreferrer" className="font-medium hover:underline">{review.authorAttribution.displayName}</a>
                  ) : <span className="font-medium">{review.authorAttribution.displayName}</span>}
                  <a href={review.googleMapsUri} target="_blank" rel="noopener noreferrer" className="text-xs text-violet-200 hover:underline">Leer en Google</a>
                </div>
              </li>
            ))}
          </ul>
          <a href="https://support.google.com/contributionpolicy/answer/7400114" target="_blank" rel="noopener noreferrer" className="mt-3 inline-block text-xs text-neutral-300 hover:underline">Política de reseñas de Google</a>
        </>
      )}
    </section>
  );
}
