import { Link } from "react-router-dom";
import {
  FiMessageSquare,
  FiChevronUp,
  FiChevronDown,
  FiUser,
  FiClock,
} from "react-icons/fi";
import { formatDistanceToNow } from "../utils/dateUtils";

function QuestionCard({ question }) {
  const {
    id,
    title,
    description,
    authorName,
    authorId,
    createdAt,
    category,
    tags,
    upvotes = 0,
    downvotes = 0,
    answersCount = 0,
  } = question;

  const votes = upvotes - downvotes;

  return (
    <div className="bg-white rounded-lg shadow hover:shadow-md transition p-4">
      <div className="flex gap-4">
        {/* Vote Count */}
        <div className="flex flex-col items-center text-gray-500 min-w-[60px]">
          <div className="flex flex-col items-center">
            <FiChevronUp className="text-gray-400" />
            <span
              className={`font-bold text-lg ${votes > 0 ? "text-green-600" : votes < 0 ? "text-red-600" : ""}`}
            >
              {votes}
            </span>
            <FiChevronDown className="text-gray-400" />
          </div>
          <span className="text-xs text-gray-400 mt-1">votes</span>
        </div>

        {/* Answer Count */}
        <div className="flex flex-col items-center text-gray-500 min-w-[60px]">
          <div
            className={`flex flex-col items-center p-2 rounded ${answersCount > 0 ? "bg-green-100 text-green-700" : ""}`}
          >
            <FiMessageSquare />
            <span className="font-bold">{answersCount}</span>
          </div>
          <span className="text-xs text-gray-400 mt-1">answers</span>
        </div>

        {/* Question Content */}
        <div className="flex-1 min-w-0">
          <Link to={`/question/${id}`}>
            <h3 className="text-lg font-semibold text-primary-700 hover:text-primary-800 line-clamp-2">
              {title}
            </h3>
          </Link>

          <p className="text-gray-600 text-sm mt-1 line-clamp-2">
            {description}
          </p>

          {/* Tags */}
          <div className="flex flex-wrap gap-2 mt-3">
            {category && (
              <span className="px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded">
                {category}
              </span>
            )}
            {tags?.slice(0, 3).map((tag, index) => (
              <span
                key={index}
                className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded"
              >
                {tag}
              </span>
            ))}
          </div>

          {/* Meta Info */}
          <div className="flex items-center gap-4 mt-3 text-sm text-gray-500">
            <Link
              to={`/profile/${authorId}`}
              className="flex items-center gap-1 hover:text-primary-600"
            >
              <FiUser />
              <span>{authorName}</span>
            </Link>
            <span className="flex items-center gap-1">
              <FiClock />
              <span>{formatDistanceToNow(createdAt)}</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default QuestionCard;
