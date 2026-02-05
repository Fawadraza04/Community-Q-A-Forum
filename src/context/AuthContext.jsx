import { createContext, useContext, useState, useEffect } from "react";
import { localAuth, localDB } from "../firebase/localDB";

const AuthContext = createContext();

export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  // Create user profile in local storage
  async function createUserProfile(user, additionalData = {}) {
    if (!user) return;

    const existingProfile = await localDB.getUser(user.uid);

    if (!existingProfile) {
      const { email, displayName, photoURL } = user;
      const createdAt = new Date().toISOString();

      try {
        await localDB.setUser(user.uid, {
          uid: user.uid,
          email,
          displayName: displayName || additionalData.displayName || "Anonymous",
          photoURL: photoURL || null,
          createdAt,
          questionsCount: 0,
          answersCount: 0,
          totalUpvotes: 0,
          ...additionalData,
        });
      } catch (error) {
        console.error("Error creating user profile:", error);
      }
    }

    // Fetch user profile
    const updatedProfile = await localDB.getUser(user.uid);
    if (updatedProfile) {
      setUserProfile(updatedProfile);
    }
  }

  // Sign up with email and password
  async function signup(email, password, displayName) {
    const result = await localAuth.createUserWithEmailAndPassword(
      email,
      password,
    );
    await localAuth.updateProfile(result.user, { displayName });
    await createUserProfile(result.user, { displayName });
    return result;
  }

  // Login with email and password
  async function login(email, password) {
    const result = await localAuth.signInWithEmailAndPassword(email, password);
    await fetchUserProfile(result.user.uid);
    return result;
  }

  // Login with Google (mock)
  async function loginWithGoogle() {
    const result = await localAuth.signInWithPopup();
    await createUserProfile(result.user);
    return result;
  }

  // Logout
  async function logout() {
    setUserProfile(null);
    await localAuth.signOut();
  }

  // Fetch user profile
  async function fetchUserProfile(uid) {
    try {
      const profile = await localDB.getUser(uid);
      if (profile) {
        setUserProfile(profile);
        return profile;
      }
      return null;
    } catch (error) {
      console.error("Error fetching user profile:", error);
      return null;
    }
  }

  useEffect(() => {
    const unsubscribe = localAuth.onAuthStateChanged(async (user) => {
      setCurrentUser(user);
      if (user) {
        try {
          await fetchUserProfile(user.uid);
        } catch (error) {
          console.error("Error in auth state change:", error);
        }
      }
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const value = {
    currentUser,
    userProfile,
    signup,
    login,
    loginWithGoogle,
    logout,
    fetchUserProfile,
    createUserProfile,
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
}
