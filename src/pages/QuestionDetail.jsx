import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { localDB } from "../firebase/localDB";
import { useAuth } from "../context/AuthContext";
import { formatDistanceToNow } from "../utils/dateUtils";
import VoteButtons from "../components/VoteButtons";
import AnswerCard from "../components/AnswerCard";
import {
  FiUser,
  FiClock,
  FiEdit2,
  FiTrash2,
  FiLoader,
  FiAlertCircle,
} from "react-icons/fi";

function QuestionDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { currentUser, userProfile } = useAuth();

  const [question, setQuestion] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [newAnswer, setNewAnswer] = useState("");
  const [loading, setLoading] = useState(true);
  const [answerLoading, setAnswerLoading] = useState(false);
  const [error, setError] = useState("");
  const [deleteConfirm, setDeleteConfirm] = useState(false);

  useEffect(() => {
    const fetchQuestion = async () => {
      try {
        const questionData = await localDB.getQuestion(id);

        if (questionData) {
          setQuestion(questionData);
        } else {
          navigate("/");
        }
      } catch (err) {
        console.error("Error fetching question:", err);
        setError("Failed to load question");
      } finally {
        setLoading(false);
      }
    };

    fetchQuestion();
  }, [id, navigate]);

  // Subscribe to answers
  useEffect(() => {
    const unsubscribe = localDB.subscribeToAnswers(id, (answerList) => {
      setAnswers(answerList);
    });

    return () => unsubscribe();
  }, [id]);

  // Refresh question data periodically
  useEffect(() => {
    const interval = setInterval(async () => {
      const questionData = await localDB.getQuestion(id);
      if (questionData) {
        setQuestion(questionData);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [id]);

  const handleSubmitAnswer = async (e) => {
    e.preventDefault();

    if (!currentUser) {
      navigate("/login");
      return;
    }

    if (!newAnswer.trim()) {
      setError("Please enter an answer");
      return;
    }

    if (newAnswer.trim().length < 10) {
      setError("Answer must be at least 10 characters");
      return;
    }

    try {
      setError("");
      setAnswerLoading(true);

      const answerData = {
        content: newAnswer.trim(),
        authorId: currentUser.uid,
        authorName:
          userProfile?.displayName || currentUser.displayName || "Anonymous",
        authorPhotoURL: currentUser.photoURL || null,
        upvotes: 0,
        downvotes: 0,
        voters: {},
      };

      await localDB.addAnswer(id, answerData);

      // Update question's answer count
      await localDB.updateQuestion(id, {
        answersCount: "__increment__1",
      });

      // Update user's answer count
      await localDB.updateUser(currentUser.uid, {
        answersCount: "__increment__1",
      });

      setNewAnswer("");
    } catch (err) {
      console.error("Error submitting answer:", err);
      setError("Failed to submit answer. Please try again.");
    } finally {
      setAnswerLoading(false);
    }
  };

  const handleDeleteQuestion = async () => {
    if (!deleteConfirm) {
      setDeleteConfirm(true);
      return;
    }

    try {
      await localDB.deleteQuestion(id);

      // Update user's question count
      await localDB.updateUser(currentUser.uid, {
        questionsCount: "__increment__-1",
      });

      navigate("/");
    } catch (err) {
      console.error("Error deleting question:", err);
      setError("Failed to delete question");
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <FiLoader className="animate-spin text-primary-600" size={32} />
      </div>
    );
  }

  if (!question) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">Question not found</p>
      </div>
    );
  }

  const isAuthor = currentUser?.uid === question.authorId;

  return (
    <div className="max-w-4xl mx-auto">
      {/* Question */}
      <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
        <div className="flex gap-4">
          {/* Vote Buttons */}
          <VoteButtons
            type="question"
            itemId={id}
            upvotes={question.upvotes}
            downvotes={question.downvotes}
            voters={question.voters}
            authorId={question.authorId}
          />

          {/* Question Content */}
          <div className="flex-1">
            <h1 className="text-2xl font-bold text-gray-800 mb-4">
              {question.title}
            </h1>

            <p className="text-gray-700 whitespace-pre-wrap mb-4">
              {question.description}
            </p>

            {/* Tags */}
            <div className="flex flex-wrap gap-2 mb-4">
              {question.category && (
                <span className="px-3 py-1 bg-blue-100 text-blue-700 text-sm rounded">
                  {question.category}
                </span>
              )}
              {question.tags?.map((tag, index) => (
                <span
                  key={index}
                  className="px-3 py-1 bg-gray-100 text-gray-600 text-sm rounded"
                >
                  {tag}
                </span>
              ))}
            </div>

            {/* Meta & Actions */}
            <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t">
              <div className="flex items-center gap-4 text-sm text-gray-500">
                <Link
                  to={`/profile/${question.authorId}`}
                  className="flex items-center gap-1 hover:text-primary-600"
                >
                  <FiUser />
                  <span>{question.authorName}</span>
                </Link>
                <span className="flex items-center gap-1">
                  <FiClock />
                  <span>{formatDistanceToNow(question.createdAt)}</span>
                </span>
              </div>

              {isAuthor && (
                <div className="flex items-center gap-2">
                  <Link
                    to={`/edit/${id}`}
                    className="flex items-center gap-1 text-gray-500 hover:text-primary-600"
                  >
                    <FiEdit2 />
                    <span>Edit</span>
                  </Link>
                  <button
                    onClick={handleDeleteQuestion}
                    className={`flex items-center gap-1 ${deleteConfirm ? "text-red-600" : "text-gray-500 hover:text-red-600"}`}
                  >
                    <FiTrash2 />
                    <span>{deleteConfirm ? "Confirm Delete?" : "Delete"}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Answers Section */}
      <div className="mb-6">
        <h2 className="text-xl font-bold text-gray-800 mb-4">
          {answers.length} Answer{answers.length !== 1 ? "s" : ""}
        </h2>

        {answers.length > 0 ? (
          <div className="space-y-4">
            {answers.map((answer) => (
              <AnswerCard key={answer.id} answer={answer} questionId={id} />
            ))}
          </div>
        ) : (
          <p className="text-gray-500 text-center py-8 bg-white rounded-lg shadow">
            No answers yet. Be the first to answer!
          </p>
        )}
      </div>

      {/* Answer Form */}
      <div className="bg-white rounded-xl shadow-lg p-6">
        <h2 className="text-xl font-bold text-gray-800 mb-4">Your Answer</h2>

        {error && (
          <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded-lg flex items-center gap-2">
            <FiAlertCircle />
            <span>{error}</span>
          </div>
        )}

        {currentUser ? (
          <form onSubmit={handleSubmitAnswer}>
            <textarea
              value={newAnswer}
              onChange={(e) => setNewAnswer(e.target.value)}
              placeholder="Write your answer here..."
              rows={5}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none mb-4"
            />
            <button
              type="submit"
              disabled={answerLoading}
              className="bg-primary-600 text-white px-6 py-2 rounded-lg hover:bg-primary-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {answerLoading ? "Posting..." : "Post Answer"}
            </button>
          </form>
        ) : (
          <div className="text-center py-4">
            <p className="text-gray-500 mb-2">
              You need to be logged in to answer
            </p>
            <Link to="/login" className="text-primary-600 hover:underline">
              Login to answer
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

export default QuestionDetail;
