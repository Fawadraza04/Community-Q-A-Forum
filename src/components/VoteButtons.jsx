import { useState } from "react";
import { localDB } from "../firebase/localDB";
import { useAuth } from "../context/AuthContext";
import { FiChevronUp, FiChevronDown } from "react-icons/fi";

function VoteButtons({
  type,
  itemId,
  upvotes = 0,
  downvotes = 0,
  voters = {},
  authorId,
  answerId = null,
}) {
  const { currentUser } = useAuth();
  const [loading, setLoading] = useState(false);

  const userVote = currentUser ? voters[currentUser.uid] : null;
  const voteCount = upvotes - downvotes;

  const handleVote = async (voteType) => {
    if (!currentUser) {
      return;
    }

    if (loading) return;

    try {
      setLoading(true);

      if (userVote === voteType) {
        // Remove vote
        const updates = {
          [voteType === "up" ? "upvotes" : "downvotes"]: "__increment__-1",
          [`voters.${currentUser.uid}`]: null,
        };

        if (type === "question") {
          await localDB.updateQuestion(itemId, updates);
        } else {
          await localDB.updateAnswer(itemId, answerId, updates);
        }

        // Update author's total upvotes
        if (voteType === "up") {
          await localDB.updateUser(authorId, {
            totalUpvotes: "__increment__-1",
          });
        }
      } else {
        // New vote or changing vote
        const updates = {
          [`voters.${currentUser.uid}`]: voteType,
        };

        if (userVote) {
          // Changing vote
          updates[userVote === "up" ? "upvotes" : "downvotes"] =
            "__increment__-1";
          updates[voteType === "up" ? "upvotes" : "downvotes"] =
            "__increment__1";

          // Update author's total upvotes
          if (userVote === "up") {
            await localDB.updateUser(authorId, {
              totalUpvotes: "__increment__-1",
            });
          }
          if (voteType === "up") {
            await localDB.updateUser(authorId, {
              totalUpvotes: "__increment__1",
            });
          }
        } else {
          // New vote
          updates[voteType === "up" ? "upvotes" : "downvotes"] =
            "__increment__1";

          if (voteType === "up") {
            await localDB.updateUser(authorId, {
              totalUpvotes: "__increment__1",
            });
          }
        }

        if (type === "question") {
          await localDB.updateQuestion(itemId, updates);
        } else {
          await localDB.updateAnswer(itemId, answerId, updates);
        }
      }
    } catch (err) {
      console.error("Error voting:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center">
      <button
        onClick={() => handleVote("up")}
        disabled={!currentUser || loading}
        className={`p-1 rounded transition ${
          userVote === "up"
            ? "text-green-600 bg-green-100"
            : "text-gray-400 hover:text-green-600 hover:bg-green-50"
        } disabled:cursor-not-allowed disabled:opacity-50`}
        title={currentUser ? "Upvote" : "Login to vote"}
      >
        <FiChevronUp size={28} />
      </button>

      <span
        className={`font-bold text-xl my-1 ${
          voteCount > 0
            ? "text-green-600"
            : voteCount < 0
              ? "text-red-600"
              : "text-gray-500"
        }`}
      >
        {voteCount}
      </span>

      <button
        onClick={() => handleVote("down")}
        disabled={!currentUser || loading}
        className={`p-1 rounded transition ${
          userVote === "down"
            ? "text-red-600 bg-red-100"
            : "text-gray-400 hover:text-red-600 hover:bg-red-50"
        } disabled:cursor-not-allowed disabled:opacity-50`}
        title={currentUser ? "Downvote" : "Login to vote"}
      >
        <FiChevronDown size={28} />
      </button>
    </div>
  );
}

export default VoteButtons;
