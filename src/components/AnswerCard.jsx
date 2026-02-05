import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { localDB } from "../firebase/localDB";
import { useAuth } from "../context/AuthContext";
import { formatDistanceToNow } from "../utils/dateUtils";
import VoteButtons from "./VoteButtons";
import { FiUser, FiClock, FiMessageCircle, FiTrash2 } from "react-icons/fi";

function AnswerCard({ answer, questionId }) {
  const { currentUser, userProfile } = useAuth();
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState("");
  const [commentLoading, setCommentLoading] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(false);

  const isAuthor = currentUser?.uid === answer.authorId;

  // Subscribe to comments
  useEffect(() => {
    if (!showComments) return;

    const unsubscribe = localDB.subscribeToComments(
      questionId,
      answer.id,
      (commentList) => {
        setComments(commentList);
      },
    );

    return () => unsubscribe();
  }, [showComments, questionId, answer.id]);

  const handleAddComment = async (e) => {
    e.preventDefault();

    if (!newComment.trim()) return;

    try {
      setCommentLoading(true);

      const commentData = {
        content: newComment.trim(),
        authorId: currentUser.uid,
        authorName:
          userProfile?.displayName || currentUser.displayName || "Anonymous",
      };

      await localDB.addComment(questionId, answer.id, commentData);

      setNewComment("");
    } catch (err) {
      console.error("Error adding comment:", err);
    } finally {
      setCommentLoading(false);
    }
  };

  const handleDeleteAnswer = async () => {
    if (!deleteConfirm) {
      setDeleteConfirm(true);
      return;
    }

    try {
      await localDB.deleteAnswer(questionId, answer.id);

      // Update question's answer count
      await localDB.updateQuestion(questionId, {
        answersCount: "__increment__-1",
      });

      // Update user's answer count
      await localDB.updateUser(currentUser.uid, {
        answersCount: "__increment__-1",
      });
    } catch (err) {
      console.error("Error deleting answer:", err);
    }
  };

  const handleDeleteComment = async (commentId) => {
    try {
      await localDB.deleteComment(questionId, answer.id, commentId);
    } catch (err) {
      console.error("Error deleting comment:", err);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow p-4">
      <div className="flex gap-4">
        {/* Vote Buttons */}
        <VoteButtons
          type="answer"
          itemId={questionId}
          answerId={answer.id}
          upvotes={answer.upvotes}
          downvotes={answer.downvotes}
          voters={answer.voters}
          authorId={answer.authorId}
        />

        {/* Answer Content */}
        <div className="flex-1">
          <p className="text-gray-700 whitespace-pre-wrap mb-4">
            {answer.content}
          </p>

          {/* Meta & Actions */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t">
            <div className="flex items-center gap-4 text-sm text-gray-500">
              <Link
                to={`/profile/${answer.authorId}`}
                className="flex items-center gap-1 hover:text-primary-600"
              >
                <FiUser />
                <span>{answer.authorName}</span>
              </Link>
              <span className="flex items-center gap-1">
                <FiClock />
                <span>{formatDistanceToNow(answer.createdAt)}</span>
              </span>
            </div>

            <div className="flex items-center gap-4">
              <button
                onClick={() => setShowComments(!showComments)}
                className="flex items-center gap-1 text-gray-500 hover:text-primary-600"
              >
                <FiMessageCircle />
                <span>{showComments ? "Hide" : "Comments"}</span>
              </button>

              {isAuthor && (
                <button
                  onClick={handleDeleteAnswer}
                  className={`flex items-center gap-1 ${deleteConfirm ? "text-red-600" : "text-gray-500 hover:text-red-600"}`}
                >
                  <FiTrash2 />
                  <span>{deleteConfirm ? "Confirm?" : "Delete"}</span>
                </button>
              )}
            </div>
          </div>

          {/* Comments Section */}
          {showComments && (
            <div className="mt-4 pt-4 border-t bg-gray-50 -mx-4 -mb-4 p-4 rounded-b-lg">
              {/* Comment List */}
              {comments.length > 0 && (
                <div className="space-y-3 mb-4">
                  {comments.map((comment) => (
                    <div
                      key={comment.id}
                      className="flex items-start gap-2 text-sm"
                    >
                      <span className="text-gray-700">{comment.content}</span>
                      <span className="text-gray-400">–</span>
                      <Link
                        to={`/profile/${comment.authorId}`}
                        className="text-primary-600 hover:underline whitespace-nowrap"
                      >
                        {comment.authorName}
                      </Link>
                      <span className="text-gray-400 whitespace-nowrap">
                        {formatDistanceToNow(comment.createdAt)}
                      </span>
                      {currentUser?.uid === comment.authorId && (
                        <button
                          onClick={() => handleDeleteComment(comment.id)}
                          className="text-gray-400 hover:text-red-600"
                        >
                          <FiTrash2 size={14} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Add Comment Form */}
              {currentUser ? (
                <form onSubmit={handleAddComment} className="flex gap-2">
                  <input
                    type="text"
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    placeholder="Add a comment..."
                    className="flex-1 px-3 py-1 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-primary-500 text-sm"
                  />
                  <button
                    type="submit"
                    disabled={commentLoading}
                    className="px-3 py-1 bg-primary-600 text-white rounded text-sm hover:bg-primary-700 disabled:opacity-50"
                  >
                    {commentLoading ? "..." : "Add"}
                  </button>
                </form>
              ) : (
                <p className="text-sm text-gray-500">
                  <Link
                    to="/login"
                    className="text-primary-600 hover:underline"
                  >
                    Login
                  </Link>{" "}
                  to add a comment
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default AnswerCard;
