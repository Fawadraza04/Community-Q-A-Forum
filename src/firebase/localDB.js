// Local Database using localStorage - No Firebase needed

// Helper functions
const getItem = (key) => {
  const data = localStorage.getItem(key);
  return data ? JSON.parse(data) : null;
};

const setItem = (key, value) => {
  localStorage.setItem(key, JSON.stringify(value));
};

// Initialize default data
const initDB = () => {
  if (!getItem("users")) setItem("users", {});
  if (!getItem("questions")) setItem("questions", []);
  if (!getItem("currentUser")) setItem("currentUser", null);
};

initDB();

// Generate unique ID
export const generateId = () => {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
};

// ============ AUTH FUNCTIONS ============

export const localAuth = {
  currentUser: null,
  listeners: [],

  // Subscribe to auth changes
  onAuthStateChanged(callback) {
    this.listeners.push(callback);
    const savedUser = getItem("currentUser");
    this.currentUser = savedUser;
    setTimeout(() => callback(savedUser), 0);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== callback);
    };
  },

  // Notify all listeners
  notifyListeners() {
    this.listeners.forEach((callback) => callback(this.currentUser));
  },

  // Sign up
  async createUserWithEmailAndPassword(email, password) {
    const users = getItem("users") || {};

    if (Object.values(users).find((u) => u.email === email)) {
      throw {
        code: "auth/email-already-in-use",
        message: "Email already exists",
      };
    }

    const uid = generateId();
    const user = {
      uid,
      email,
      password, // In real app, this should be hashed
      displayName: "",
      photoURL: null,
      createdAt: new Date().toISOString(),
    };

    users[uid] = user;
    setItem("users", users);

    const userWithoutPassword = { ...user };
    delete userWithoutPassword.password;

    this.currentUser = userWithoutPassword;
    setItem("currentUser", userWithoutPassword);
    this.notifyListeners();

    return { user: userWithoutPassword };
  },

  // Sign in
  async signInWithEmailAndPassword(email, password) {
    const users = getItem("users") || {};
    const user = Object.values(users).find((u) => u.email === email);

    if (!user) {
      throw { code: "auth/user-not-found", message: "User not found" };
    }

    if (user.password !== password) {
      throw { code: "auth/wrong-password", message: "Wrong password" };
    }

    const userWithoutPassword = { ...user };
    delete userWithoutPassword.password;

    this.currentUser = userWithoutPassword;
    setItem("currentUser", userWithoutPassword);
    this.notifyListeners();

    return { user: userWithoutPassword };
  },

  // Google sign in (mock)
  async signInWithPopup() {
    const uid = generateId();
    const user = {
      uid,
      email: `user${Date.now()}@gmail.com`,
      displayName: "Google User",
      photoURL: null,
      createdAt: new Date().toISOString(),
    };

    const users = getItem("users") || {};
    users[uid] = user;
    setItem("users", users);

    this.currentUser = user;
    setItem("currentUser", user);
    this.notifyListeners();

    return { user };
  },

  // Sign out
  async signOut() {
    this.currentUser = null;
    setItem("currentUser", null);
    this.notifyListeners();
  },

  // Update profile
  async updateProfile(user, { displayName, photoURL }) {
    const users = getItem("users") || {};
    if (users[user.uid]) {
      users[user.uid].displayName = displayName || users[user.uid].displayName;
      users[user.uid].photoURL = photoURL || users[user.uid].photoURL;
      setItem("users", users);

      this.currentUser = { ...this.currentUser, displayName, photoURL };
      setItem("currentUser", this.currentUser);
    }
  },
};

// ============ FIRESTORE FUNCTIONS ============

export const localDB = {
  listeners: {},

  // Get user profile
  async getUser(uid) {
    const users = getItem("users") || {};
    const user = users[uid];
    if (user) {
      const { password, ...userWithoutPassword } = user;
      return userWithoutPassword;
    }
    return null;
  },

  // Set/Update user profile
  async setUser(uid, data) {
    const users = getItem("users") || {};
    users[uid] = { ...users[uid], ...data };
    setItem("users", users);
  },

  // Update user fields
  async updateUser(uid, updates) {
    const users = getItem("users") || {};
    if (users[uid]) {
      Object.keys(updates).forEach((key) => {
        if (updates[key] === "__increment__1") {
          users[uid][key] = (users[uid][key] || 0) + 1;
        } else if (updates[key] === "__increment__-1") {
          users[uid][key] = (users[uid][key] || 0) - 1;
        } else {
          users[uid][key] = updates[key];
        }
      });
      setItem("users", users);
    }
  },

  // ============ QUESTIONS ============

  // Add question
  async addQuestion(data) {
    const questions = getItem("questions") || [];
    const id = generateId();
    const question = {
      id,
      ...data,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    questions.unshift(question);
    setItem("questions", questions);
    this.notifyListeners("questions");
    return { id };
  },

  // Get question by ID
  async getQuestion(id) {
    const questions = getItem("questions") || [];
    return questions.find((q) => q.id === id) || null;
  },

  // Update question
  async updateQuestion(id, updates) {
    const questions = getItem("questions") || [];
    const index = questions.findIndex((q) => q.id === id);
    if (index !== -1) {
      Object.keys(updates).forEach((key) => {
        if (updates[key] === "__increment__1") {
          questions[index][key] = (questions[index][key] || 0) + 1;
        } else if (updates[key] === "__increment__-1") {
          questions[index][key] = (questions[index][key] || 0) - 1;
        } else if (key.startsWith("voters.")) {
          const odewedKey = key.replace("voters.", "");
          if (!questions[index].voters) questions[index].voters = {};
          questions[index].voters[odewedKey] = updates[key];
        } else {
          questions[index][key] = updates[key];
        }
      });
      questions[index].updatedAt = new Date().toISOString();
      setItem("questions", questions);
      this.notifyListeners("questions");
    }
  },

  // Delete question
  async deleteQuestion(id) {
    let questions = getItem("questions") || [];
    questions = questions.filter((q) => q.id !== id);
    setItem("questions", questions);

    // Also delete answers
    localStorage.removeItem(`answers_${id}`);

    this.notifyListeners("questions");
  },

  // Subscribe to questions
  subscribeToQuestions(callback, options = {}) {
    const key = "questions_" + JSON.stringify(options);
    this.listeners[key] = callback;

    const fetchData = () => {
      let questions = getItem("questions") || [];

      // Filter by category
      if (options.category && options.category !== "All") {
        questions = questions.filter((q) => q.category === options.category);
      }

      // Sort
      questions.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

      callback(questions);
    };

    fetchData();

    return () => {
      delete this.listeners[key];
    };
  },

  notifyListeners(type) {
    Object.keys(this.listeners).forEach((key) => {
      if (key.startsWith(type)) {
        const callback = this.listeners[key];
        if (type === "questions") {
          const questions = getItem("questions") || [];
          callback(questions);
        }
      }
    });
  },

  // ============ ANSWERS ============

  async addAnswer(questionId, data) {
    const key = `answers_${questionId}`;
    const answers = getItem(key) || [];
    const id = generateId();
    const answer = {
      id,
      ...data,
      createdAt: new Date().toISOString(),
    };
    answers.push(answer);
    setItem(key, answers);
    return { id };
  },

  async getAnswers(questionId) {
    const key = `answers_${questionId}`;
    return getItem(key) || [];
  },

  async updateAnswer(questionId, answerId, updates) {
    const key = `answers_${questionId}`;
    const answers = getItem(key) || [];
    const index = answers.findIndex((a) => a.id === answerId);
    if (index !== -1) {
      Object.keys(updates).forEach((k) => {
        if (updates[k] === "__increment__1") {
          answers[index][k] = (answers[index][k] || 0) + 1;
        } else if (updates[k] === "__increment__-1") {
          answers[index][k] = (answers[index][k] || 0) - 1;
        } else if (k.startsWith("voters.")) {
          const odewedKey = k.replace("voters.", "");
          if (!answers[index].voters) answers[index].voters = {};
          answers[index].voters[odewedKey] = updates[k];
        } else {
          answers[index][k] = updates[k];
        }
      });
      setItem(key, answers);
    }
  },

  async deleteAnswer(questionId, answerId) {
    const key = `answers_${questionId}`;
    let answers = getItem(key) || [];
    answers = answers.filter((a) => a.id !== answerId);
    setItem(key, answers);
  },

  subscribeToAnswers(questionId, callback) {
    const key = `answers_${questionId}`;

    const fetchData = () => {
      const answers = getItem(key) || [];
      answers.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
      callback(answers);
    };

    fetchData();

    // Simple polling for updates
    const interval = setInterval(fetchData, 1000);

    return () => clearInterval(interval);
  },

  // ============ COMMENTS ============

  async addComment(questionId, answerId, data) {
    const key = `comments_${questionId}_${answerId}`;
    const comments = getItem(key) || [];
    const id = generateId();
    const comment = {
      id,
      ...data,
      createdAt: new Date().toISOString(),
    };
    comments.push(comment);
    setItem(key, comments);
    return { id };
  },

  async getComments(questionId, answerId) {
    const key = `comments_${questionId}_${answerId}`;
    return getItem(key) || [];
  },

  async deleteComment(questionId, answerId, commentId) {
    const key = `comments_${questionId}_${answerId}`;
    let comments = getItem(key) || [];
    comments = comments.filter((c) => c.id !== commentId);
    setItem(key, comments);
  },

  subscribeToComments(questionId, answerId, callback) {
    const key = `comments_${questionId}_${answerId}`;

    const fetchData = () => {
      const comments = getItem(key) || [];
      comments.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
      callback(comments);
    };

    fetchData();

    const interval = setInterval(fetchData, 1000);

    return () => clearInterval(interval);
  },
};

export default { localAuth, localDB };
