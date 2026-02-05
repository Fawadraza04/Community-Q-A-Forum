import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { localDB } from "../firebase/localDB";
import { formatDate } from "../utils/dateUtils";
import {
  FiMail,
  FiCalendar,
  FiMessageSquare,
  FiHelpCircle,
  FiThumbsUp,
  FiLoader,
} from "react-icons/fi";

function Profile() {
  const { uid } = useParams();
  const [profile, setProfile] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [activeTab, setActiveTab] = useState("questions");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        setLoading(true);

        // Fetch user profile
        const userProfile = await localDB.getUser(uid);

        if (userProfile) {
          setProfile(userProfile);
        }

        // Fetch user's questions from localStorage
        const allQuestions = JSON.parse(
          localStorage.getItem("questions") || "[]",
        );
        const userQuestions = allQuestions.filter((q) => q.authorId === uid);
        userQuestions.sort(
          (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
        );
        setQuestions(userQuestions);
      } catch (err) {
        console.error("Error fetching profile:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [uid]);

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <FiLoader className="animate-spin text-primary-600" size={32} />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">User not found</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      {/* Profile Header */}
      <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
          {/* Avatar */}
          <div className="w-24 h-24 bg-primary-100 rounded-full flex items-center justify-center overflow-hidden">
            {profile.photoURL ? (
              <img
                src={profile.photoURL}
                alt={profile.displayName}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-4xl font-bold text-primary-600">
                {profile.displayName?.charAt(0)?.toUpperCase() || "U"}
              </span>
            )}
          </div>

          {/* Profile Info */}
          <div className="flex-1 text-center sm:text-left">
            <h1 className="text-2xl font-bold text-gray-800">
              {profile.displayName}
            </h1>

            <div className="flex flex-wrap justify-center sm:justify-start gap-4 mt-3 text-gray-600">
              {profile.email && (
                <span className="flex items-center gap-1">
                  <FiMail />
                  {profile.email}
                </span>
              )}
              <span className="flex items-center gap-1">
                <FiCalendar />
                Joined {formatDate(profile.createdAt)}
              </span>
            </div>

            {/* Stats */}
            <div className="flex flex-wrap justify-center sm:justify-start gap-6 mt-4">
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                  <FiHelpCircle className="text-blue-600" />
                </div>
                <div>
                  <div className="font-bold text-gray-800">
                    {profile.questionsCount || 0}
                  </div>
                  <div className="text-sm text-gray-500">Questions</div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                  <FiMessageSquare className="text-green-600" />
                </div>
                <div>
                  <div className="font-bold text-gray-800">
                    {profile.answersCount || 0}
                  </div>
                  <div className="text-sm text-gray-500">Answers</div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
                  <FiThumbsUp className="text-orange-600" />
                </div>
                <div>
                  <div className="font-bold text-gray-800">
                    {profile.totalUpvotes || 0}
                  </div>
                  <div className="text-sm text-gray-500">Upvotes</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Activity Tabs */}
      <div className="bg-white rounded-xl shadow-lg overflow-hidden">
        <div className="flex border-b">
          <button
            onClick={() => setActiveTab("questions")}
            className={`flex-1 px-4 py-3 font-medium transition ${
              activeTab === "questions"
                ? "text-primary-600 border-b-2 border-primary-600"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            Questions ({questions.length})
          </button>
        </div>

        <div className="p-6">
          {activeTab === "questions" &&
            (questions.length > 0 ? (
              <div className="space-y-4">
                {questions.map((question) => (
                  <Link
                    key={question.id}
                    to={`/question/${question.id}`}
                    className="block p-4 border rounded-lg hover:border-primary-300 hover:shadow transition"
                  >
                    <h3 className="font-semibold text-primary-700 hover:text-primary-800">
                      {question.title}
                    </h3>
                    <div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
                      <span>{question.upvotes - question.downvotes} votes</span>
                      <span>{question.answersCount || 0} answers</span>
                      <span>{formatDate(question.createdAt)}</span>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-center py-8">
                No questions asked yet
              </p>
            ))}
        </div>
      </div>
    </div>
  );
}

export default Profile;
