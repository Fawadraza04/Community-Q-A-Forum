import { useState, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { localDB } from "../firebase/localDB";
import QuestionCard from "../components/QuestionCard";
import { FiPlusCircle, FiFilter, FiLoader } from "react-icons/fi";
import { useAuth } from "../context/AuthContext";

const CATEGORIES = [
  "All",
  "General",
  "Technology",
  "Programming",
  "Science",
  "Math",
  "Other",
];

function Home() {
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [sortBy, setSortBy] = useState("newest");
  const [searchParams] = useSearchParams();
  const { currentUser } = useAuth();

  const searchQuery = searchParams.get("search") || "";

  useEffect(() => {
    setLoading(true);
    setError(null);

    const unsubscribe = localDB.subscribeToQuestions(
      (questionList) => {
        let filteredQuestions = [...questionList];

        // Filter by category
        if (selectedCategory !== "All") {
          filteredQuestions = filteredQuestions.filter(
            (q) => q.category === selectedCategory,
          );
        }

        // Filter by search query
        if (searchQuery) {
          const searchLower = searchQuery.toLowerCase();
          filteredQuestions = filteredQuestions.filter(
            (q) =>
              q.title.toLowerCase().includes(searchLower) ||
              q.tags?.some((tag) => tag.toLowerCase().includes(searchLower)),
          );
        }

        // Sort questions
        if (sortBy === "votes") {
          filteredQuestions.sort((a, b) => (b.upvotes || 0) - (a.upvotes || 0));
        } else if (sortBy === "answers") {
          filteredQuestions.sort(
            (a, b) => (b.answersCount || 0) - (a.answersCount || 0),
          );
        } else {
          filteredQuestions.sort(
            (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
          );
        }

        setQuestions(filteredQuestions);
        setLoading(false);
      },
      { category: selectedCategory },
    );

    return () => unsubscribe();
  }, [selectedCategory, sortBy, searchQuery]);

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">
            {searchQuery ? `Search: "${searchQuery}"` : "All Questions"}
          </h1>
          <p className="text-gray-600">
            {questions.length} question{questions.length !== 1 ? "s" : ""}
          </p>
        </div>
        {currentUser && (
          <Link
            to="/ask"
            className="flex items-center gap-2 bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 transition"
          >
            <FiPlusCircle />
            Ask Question
          </Link>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow p-4 mb-6">
        <div className="flex flex-col lg:flex-row gap-4">
          {/* Category Filter */}
          <div className="flex-1">
            <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
              <FiFilter />
              Category
            </label>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((category) => (
                <button
                  key={category}
                  onClick={() => setSelectedCategory(category)}
                  className={`px-3 py-1 rounded-full text-sm transition ${
                    selectedCategory === category
                      ? "bg-primary-600 text-white"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>
          </div>

          {/* Sort Options */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Sort by
            </label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value="newest">Newest</option>
              <option value="votes">Most Votes</option>
              <option value="answers">Most Answers</option>
            </select>
          </div>
        </div>
      </div>

      {/* Questions List */}
      {error ? (
        <div className="text-center py-12 bg-red-50 rounded-lg shadow border border-red-200">
          <p className="text-red-600 mb-2">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="text-primary-600 hover:underline"
          >
            Refresh Page
          </button>
        </div>
      ) : loading ? (
        <div className="flex justify-center items-center py-12">
          <FiLoader className="animate-spin text-primary-600" size={32} />
        </div>
      ) : questions.length > 0 ? (
        <div className="space-y-4">
          {questions.map((question) => (
            <QuestionCard key={question.id} question={question} />
          ))}
        </div>
      ) : (
        <div className="text-center py-12 bg-white rounded-lg shadow">
          <p className="text-gray-500 mb-4">
            {searchQuery
              ? "No questions found matching your search."
              : "No questions yet. Be the first to ask!"}
          </p>
          {currentUser && (
            <Link
              to="/ask"
              className="inline-flex items-center gap-2 bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 transition"
            >
              <FiPlusCircle />
              Ask Question
            </Link>
          )}
        </div>
      )}
    </div>
  );
}

export default Home;
