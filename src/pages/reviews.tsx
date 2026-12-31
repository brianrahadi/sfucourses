import { GetStaticProps } from "next";
import Link from "next/link";
import { PHASE_PRODUCTION_BUILD } from "next/constants";
import { Helmet } from "@components";
import { StarIcon, BrainIcon } from "../components/ReviewIcons";
import { INSTRUCTOR_REDIRECT_NAME_MAPPING } from "@const";
import { RecentReview } from "@types";
import { loadRecentReviews } from "src/lib/pageData";
import { sortReviews } from "src/utils/reviewSort";

/** Refreshed hourly like the other review pages; retried sooner if the build failed to load them. */
const REVALIDATE_SECONDS = 60 * 60;
const RETRY_SECONDS = 5 * 60;

interface ReviewsPageProps {
  reviews: RecentReview[];
  failed: boolean;
}

export const getStaticProps: GetStaticProps<ReviewsPageProps> = async () => {
  try {
    const reviews = await loadRecentReviews();
    return {
      props: { reviews: sortReviews(reviews, "most-recent"), failed: false },
      revalidate: REVALIDATE_SECONDS,
    };
  } catch (err) {
    console.error("Failed to load recent reviews:", err);
    // When a refresh fails, throwing makes Next.js keep serving the last good
    // page; returning props would replace it with the error message. Only the
    // build, which has no earlier page to keep, falls back to the message.
    if (process.env.NEXT_PHASE !== PHASE_PRODUCTION_BUILD) throw err;
    return {
      props: { reviews: [], failed: true },
      revalidate: RETRY_SECONDS,
    };
  }
};

const courseHref = (courseCode: string) =>
  `/explore/${courseCode
    .toLowerCase()
    .replace(/\s+/g, "")
    .replace(/([a-z])([0-9])/g, "$1-$2")}`;

// Reviews use RateMyProfessors names; instructor pages use SFU names.
const instructorHref = (rmpName: string) => {
  const name = rmpName.replace(/\s+/g, " ").trim();
  return `/instructors/${encodeURIComponent(
    INSTRUCTOR_REDIRECT_NAME_MAPPING[name] ?? name
  )}`;
};

const METADATA_KEYS = [
  "For Credit",
  "Attendance",
  "Would Take Again",
  "Grade",
  "Textbook",
  "Online Class",
] as const;

const ReviewCard: React.FC<{ review: RecentReview }> = ({ review }) => (
  <article className="review-card">
    <div className="review-header">
      <div className="review-rating">
        <div className="course-instructor-info">
          <Link
            prefetch={false}
            href={instructorHref(review.instructor_name)}
            className="course-code link"
          >
            {review.instructor_name.replace(/\s+/g, " ")}
          </Link>
          {review.course_code && (
            <Link
              prefetch={false}
              href={courseHref(review.course_code)}
              className="course-code link"
            >
              {review.course_code.toUpperCase()}
            </Link>
          )}
          <span className="review-date">{review.date}</span>
        </div>
        <div className="rating-line">
          <span className="rating-value">
            <StarIcon size={16} aria-hidden="true" />
            <span className="reviews-page__sr-only">Rating:</span>
            &nbsp;{+review.rating}/5
          </span>
          <span className="rating-value">
            <BrainIcon size={16} aria-hidden="true" />
            <span className="reviews-page__sr-only">Difficulty:</span>
            &nbsp;{+review.difficulty}/5
          </span>
        </div>
        <div className="review-metadata">
          {METADATA_KEYS.map((key) => {
            const value = review.metadata?.[key];
            if (!value || value.trim() === "") return null;
            return (
              <span key={key} className="metadata-item">
                {key}: <strong>{value}</strong>
              </span>
            );
          })}
        </div>
      </div>
    </div>
    <div className="review-content">
      <p>{review.review_msg}</p>
    </div>
    {review.tags && review.tags.length > 0 && (
      <div className="review-tags">
        {review.tags.map((tag) => (
          <span key={tag} className="tag">
            {tag}
          </span>
        ))}
      </div>
    )}
    <div className="review-footer">
      <span className="helpful-count">
        {review.helpful} helpful, {review.not_helpful} not helpful
      </span>
    </div>
  </article>
);

const ReviewsPage: React.FC<ReviewsPageProps> = ({ reviews, failed }) => (
  <div className="page reviews-page">
    <Helmet
      pageTitle="reviews"
      description="The newest RateMyProfessors reviews of SFU instructors, with ratings, difficulty and comments, updated hourly."
    />
    <main className="container">
      <h1 className="reviews-page__title">New reviews</h1>
      <p className="reviews-page__subtitle">
        The latest RateMyProfessors reviews of SFU instructors, newest first.
      </p>
      {reviews.length > 0 ? (
        <div className="reviews-page__list">
          {reviews.map((review) => (
            <ReviewCard
              key={`${review.instructor_name}|${review.course_code}|${review.date}|${review.review_msg}`}
              review={review}
            />
          ))}
        </div>
      ) : (
        <div className="no-reviews-message">
          <p>
            {failed
              ? "Couldn't load reviews right now. Please try again later."
              : "No reviews yet."}
          </p>
        </div>
      )}
    </main>
  </div>
);

export default ReviewsPage;
