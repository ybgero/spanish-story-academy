import { db, isFirebaseConfigured } from "./firebase";
import { 
  doc, 
  getDoc, 
  setDoc, 
  updateDoc, 
  collection, 
  getDocs, 
  query, 
  where, 
  orderBy, 
  limit, 
  addDoc,
  serverTimestamp
} from "firebase/firestore";
import { LESSONS } from "./curriculum";

const MOCK_LEADERBOARD = [
  { displayName: "Rajesh Kumar", xp: 1450, streak: 12, cefrLevel: "A2" },
  { displayName: "Sarah Jenkins", xp: 1200, streak: 8, cefrLevel: "A1" },
  { displayName: "Priya Sharma", xp: 980, streak: 5, cefrLevel: "A1" },
  { displayName: "Carlos Gomez", xp: 820, streak: 15, cefrLevel: "A2" },
  { displayName: "Sunita Patel", xp: 640, streak: 4, cefrLevel: "A1" },
  { displayName: "John Doe", xp: 450, streak: 2, cefrLevel: "A1" }
];

const MOCK_STUDENTS = [
  { 
    uid: "student_mock_1", 
    displayName: "Rajesh Kumar", 
    email: "rajesh.kumar@gmail.com", 
    learningGoals: "Prepare for DELE A1 exam and practice speaking fluency",
    lastActivity: "2026-05-25T14:30:00Z"
  },
  { 
    uid: "student_mock_2", 
    displayName: "Sarah Jenkins", 
    email: "sarah.j@yahoo.com", 
    learningGoals: "Travel conversation practice for upcoming trip to Spain",
    lastActivity: "2026-05-26T09:15:00Z"
  },
  { 
    uid: "student_mock_3", 
    displayName: "Priya Sharma", 
    email: "priya.sharma@outlook.com", 
    learningGoals: "Brush up grammar structures and complete worksheets",
    lastActivity: "2026-05-24T18:45:00Z"
  },
  { 
    uid: "student_mock_4", 
    displayName: "Carlos Gomez", 
    email: "carlos.g@gmail.com", 
    learningGoals: "Improve vocabulary and learn Indian-Spanish connections",
    lastActivity: "2026-05-26T11:00:00Z"
  }
];

const DEFAULT_PROFILE = {
  uid: "",
  email: "",
  displayName: "Learner",
  role: "student",
  cefrLevel: "A1",
  xp: 0,
  streak: 0,
  lastPracticeDate: null,
  badges: [],
  learningGoals: "Build conversational confidence and speak Spanish fluently"
};

// --- MOCK LOCALSTORAGE FALLBACKS ---
const getLocalData = (key, defaultVal) => {
  if (typeof window === "undefined") return defaultVal;
  const data = localStorage.getItem(key);
  return data ? JSON.parse(data) : defaultVal;
};

const setLocalData = (key, val) => {
  if (typeof window === "undefined") return;
  localStorage.setItem(key, JSON.stringify(val));
};

const localDbFallback = {
  getUserProfile: (uid, email = null, displayName = null) => {
    const profile = getLocalData(`user_profile_${uid}`, { ...DEFAULT_PROFILE, uid });
    let needsSave = false;
    if (email && profile.email !== email) {
      profile.email = email;
      needsSave = true;
    }
    if (displayName && (!profile.displayName || profile.displayName === "Learner") && profile.displayName !== displayName) {
      profile.displayName = displayName;
      needsSave = true;
    }
    // Check for hardcoded mock admin credentials
    if (profile.email === "admin@aprendeconalma.com") {
      if (profile.role !== "admin") {
        profile.role = "admin";
        needsSave = true;
      }
      if (profile.displayName !== "Teacher (Admin)") {
        profile.displayName = "Teacher (Admin)";
        needsSave = true;
      }
    } else {
      // Ensure non-admin email is NEVER admin role
      if (profile.role === "admin") {
        profile.role = "student";
        needsSave = true;
      }
    }
    if (needsSave) {
      setLocalData(`user_profile_${uid}`, profile);
    }
    return profile;
  },
  
  updateUserProfile: (uid, updates) => {
    const profile = localDbFallback.getUserProfile(uid);
    const updated = { ...profile, ...updates };
    setLocalData(`user_profile_${uid}`, updated);
    return updated;
  },

  getLessonsList: () => Object.values(LESSONS),
  
  getLesson: (id) => LESSONS[id],
  
  completeLesson: (uid, lessonId, xpGained, quizScore = 100, speakingScore = 100) => {
    const profile = localDbFallback.getUserProfile(uid);
    const progress = getLocalData(`progress_${uid}`, {});
    
    const isFirstTime = !progress[lessonId];
    progress[lessonId] = {
      completedAt: new Date().toISOString(),
      timesCompleted: (progress[lessonId]?.timesCompleted || 0) + 1,
      quizScore,
      speakingScore
    };
    setLocalData(`progress_${uid}`, progress);
    
    let newXp = profile.xp;
    if (isFirstTime) newXp += xpGained;
    
    const todayStr = new Date().toISOString().split("T")[0];
    let newStreak = profile.streak;
    
    if (!profile.lastPracticeDate) {
      newStreak = 1;
    } else {
      const lastDate = new Date(profile.lastPracticeDate);
      const today = new Date(todayStr);
      const diffTime = Math.abs(today - lastDate);
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      if (diffDays === 1) {
        newStreak += 1;
      } else if (diffDays > 1) {
        newStreak = 1;
      }
    }
    
    const badges = [...(profile.badges || [])];
    if (newStreak >= 5 && !badges.includes("streak_5")) badges.push("streak_5");
    if (newXp >= 100 && !badges.includes("xp_100")) badges.push("xp_100");
    if (Object.keys(progress).length >= 3 && !badges.includes("triunfo")) badges.push("triunfo");
    
    const updates = {
      xp: newXp,
      streak: newStreak,
      lastPracticeDate: todayStr,
      badges
    };
    
    return localDbFallback.updateUserProfile(uid, updates);
  },

  getVocabMastery: (uid) => getLocalData(`vocab_${uid}`, []),
  
  saveVocabCard: (uid, word, quality) => {
    const vocabList = localDbFallback.getVocabMastery(uid);
    let card = vocabList.find(c => c.word === word);
    
    if (!card) {
      card = {
        word,
        easinessFactor: 2.5,
        intervalDays: 0,
        repetitions: 0,
        nextReviewDate: new Date().toISOString()
      };
    }
    
    let { easinessFactor, intervalDays, repetitions } = card;
    const q = quality;
    
    if (q < 3) {
      repetitions = 0;
      intervalDays = 1;
    } else {
      if (repetitions === 0) {
        intervalDays = 1;
      } else if (repetitions === 1) {
        intervalDays = 6;
      } else {
        intervalDays = Math.round(intervalDays * easinessFactor);
      }
      repetitions += 1;
    }
    
    easinessFactor = easinessFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
    if (easinessFactor < 1.3) easinessFactor = 1.3;
    
    const nextReview = new Date();
    nextReview.setDate(nextReview.getDate() + intervalDays);
    
    const updatedCard = {
      ...card,
      easinessFactor,
      intervalDays,
      repetitions,
      nextReviewDate: nextReview.toISOString()
    };
    
    const filteredList = vocabList.filter(c => c.word !== word);
    filteredList.push(updatedCard);
    setLocalData(`vocab_${uid}`, filteredList);
    
    return updatedCard;
  },

  getBookings: (uid) => {
    const all = getLocalData("bookings_all", []);
    return all.filter(b => b.studentId === uid);
  },
  createBooking: (uid, studentName, dateStr, sessionType, goal, speakingLevel) => {
    const all = getLocalData("bookings_all", []);
    const meetCode = Math.random().toString(36).substring(2, 5) + "-" + Math.random().toString(36).substring(2, 6) + "-" + Math.random().toString(36).substring(2, 5);
    const newBooking = {
      bookingId: `local_b_${Date.now()}`,
      studentId: uid,
      studentName,
      date: dateStr,
      sessionType: sessionType || "1-on-1",
      goal: goal || "",
      speakingLevel: speakingLevel || "",
      status: "confirmed",
      meetLink: `https://meet.google.com/${meetCode}`
    };
    all.push(newBooking);
    setLocalData("bookings_all", all);
    setLocalData(`bookings_${uid}`, all.filter(b => b.studentId === uid));
    return newBooking;
  },
  
  getLeaderboard: (xp = 0, streak = 0) => {
    const list = [...MOCK_LEADERBOARD, { displayName: "You", xp, streak, isCurrent: true }];
    return list.sort((a, b) => b.xp - a.xp);
  },
  
  getAssignments: (uid) => getLocalData(`assignments_${uid}`, []),
  submitAssignment: (uid, studentName, lessonId, audioUrl, promptText) => {
    const assignments = localDbFallback.getAssignments(uid);
    const newAssignment = {
      assignmentId: `local_a_${Date.now()}`,
      userId: uid,
      studentName,
      lessonId,
      audioUrl,
      promptText,
      submittedAt: new Date().toISOString(),
      status: "submitted",
      score: null,
      feedback: null
    };
    assignments.push(newAssignment);
    setLocalData(`assignments_${uid}`, assignments);
    return newAssignment;
  },

  logUserLogin: (uid, email, displayName) => {
    const logs = getLocalData("login_logs", []);
    const newLog = {
      uid,
      email,
      displayName: displayName || email.split("@")[0],
      timestamp: new Date().toISOString()
    };
    logs.push(newLog);
    setLocalData("login_logs", logs);
    return newLog;
  },

  getLoginLogs: () => getLocalData("login_logs", []),

  getAllStudents: () => {
    const list = [...MOCK_STUDENTS];
    if (typeof window !== "undefined") {
      const storedUser = localStorage.getItem("mock_auth_user");
      if (storedUser) {
        const parsedUser = JSON.parse(storedUser);
        if (parsedUser.email !== "admin@aprendeconalma.com") {
          const profile = getLocalData(`user_profile_${parsedUser.uid}`, null);
          const exists = list.some(s => s.uid === parsedUser.uid);
          if (!exists) {
            list.push({
              uid: parsedUser.uid,
              displayName: profile?.displayName || parsedUser.displayName || "Learner",
              email: parsedUser.email,
              learningGoals: profile?.learningGoals || "Build conversational confidence and speak Spanish fluently",
              lastActivity: new Date().toISOString()
            });
          }
        }
      }
    }
    return list;
  }
};

// --- DATA SEEDING ALGORITHM FOR FIRESTORE ---
export const seedLessons = async () => {
  if (!isFirebaseConfigured) return;
  try {
    const q = query(collection(db, "lessons"), limit(1));
    const snap = await getDocs(q);
    if (snap.empty) {
      console.log("[Firestore] Lessons collection is empty. Seeding curriculum content...");
      for (const [id, lesson] of Object.entries(LESSONS)) {
        await setDoc(doc(db, "lessons", id), lesson);
      }
      console.log("[Firestore] Seeding completed successfully.");
    }
  } catch (error) {
    console.error("[Firestore] Error during curriculum seeding:", error);
  }
};

// --- FIRESTORE PRODUCTION API ---

// 1. Fetch Lessons
export const getLessonsList = async () => {
  if (!isFirebaseConfigured) return localDbFallback.getLessonsList();
  try {
    const snap = await getDocs(collection(db, "lessons"));
    if (snap.empty) {
      await seedLessons();
      const retrySnap = await getDocs(collection(db, "lessons"));
      return retrySnap.docs.map(d => d.data());
    }
    return snap.docs.map(d => d.data());
  } catch (error) {
    console.error("Firestore getLessonsList error, using static fallback:", error);
    return localDbFallback.getLessonsList();
  }
};

export const getLesson = async (lessonId) => {
  if (!isFirebaseConfigured) return localDbFallback.getLesson(lessonId);
  try {
    const docRef = doc(db, "lessons", lessonId);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      return docSnap.data();
    } else {
      await seedLessons();
      const retrySnap = await getDoc(docRef);
      return retrySnap.exists() ? retrySnap.data() : localDbFallback.getLesson(lessonId);
    }
  } catch (error) {
    console.error("Firestore getLesson error, using static fallback:", error);
    return localDbFallback.getLesson(lessonId);
  }
};

// 2. User Profiles
export const getUserProfile = async (uid, email = null, displayName = null) => {
  if (!isFirebaseConfigured) return localDbFallback.getUserProfile(uid, email, displayName);
  try {
    const docRef = doc(db, "users", uid);
    const docSnap = await getDoc(docRef);
    const isAdmin = email === "admin@aprendeconalma.com";
    if (docSnap.exists()) {
      const data = docSnap.data();
      const updates = {};
      let needsUpdate = false;
      
      if (email && data.email !== email) {
        updates.email = email;
        data.email = email;
        needsUpdate = true;
      }
      if (displayName && (!data.displayName || data.displayName === "Learner") && data.displayName !== displayName) {
        updates.displayName = displayName;
        data.displayName = displayName;
        needsUpdate = true;
      }
      // Ensure admin email is always hardcoded as admin role in cloud as well
      if (data.email === "admin@aprendeconalma.com" && data.role !== "admin") {
        updates.role = "admin";
        data.role = "admin";
        needsUpdate = true;
      }
      // Ensure non-admin email is NEVER hardcoded as admin role
      if (data.email && data.email !== "admin@aprendeconalma.com" && data.role === "admin") {
        updates.role = "student";
        data.role = "student";
        needsUpdate = true;
      }
      if (needsUpdate) {
        await updateDoc(docRef, updates);
      }
      return data;
    } else {
      // Setup profile
      const defaultProf = {
        ...DEFAULT_PROFILE,
        uid,
        email: email || "",
        displayName: displayName || "Learner",
        role: isAdmin ? "admin" : "student"
      };
      await setDoc(docRef, defaultProf);
      return defaultProf;
    }
  } catch (error) {
    console.error("Firestore getUserProfile error, using localStorage:", error);
    return localDbFallback.getUserProfile(uid, email, displayName);
  }
};

export const updateUserProfile = async (uid, updates) => {
  if (!isFirebaseConfigured) return localDbFallback.updateUserProfile(uid, updates);
  try {
    const docRef = doc(db, "users", uid);
    await updateDoc(docRef, { ...updates, lastActivity: serverTimestamp() });
    const docSnap = await getDoc(docRef);
    return docSnap.data();
  } catch (error) {
    console.error("Firestore updateUserProfile error, using localStorage:", error);
    return localDbFallback.updateUserProfile(uid, updates);
  }
};

// 3. Progress Logging
export const completeLesson = async (uid, lessonId, xpGained, quizScore = 100, speakingScore = 100) => {
  if (!isFirebaseConfigured) {
    return localDbFallback.completeLesson(uid, lessonId, xpGained, quizScore, speakingScore);
  }
  try {
    const profile = await getUserProfile(uid);
    const progressRef = doc(db, "users", uid, "progress", lessonId);
    const progressSnap = await getDoc(progressRef);
    
    const isFirstTime = !progressSnap.exists();
    await setDoc(progressRef, {
      completedAt: serverTimestamp(),
      timesCompleted: (progressSnap.exists() ? progressSnap.data().timesCompleted || 0 : 0) + 1,
      quizScore,
      speakingScore
    }, { merge: true });

    let newXp = profile.xp || 0;
    if (isFirstTime) newXp += xpGained;

    const todayStr = new Date().toISOString().split("T")[0];
    let newStreak = profile.streak || 0;
    
    if (!profile.lastPracticeDate) {
      newStreak = 1;
    } else {
      const lastDate = new Date(profile.lastPracticeDate);
      const today = new Date(todayStr);
      const diffTime = Math.abs(today - lastDate);
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      if (diffDays === 1) {
        newStreak += 1;
      } else if (diffDays > 1) {
        newStreak = 1;
      }
    }
    
    const badges = [...(profile.badges || [])];
    if (newStreak >= 5 && !badges.includes("streak_5")) badges.push("streak_5");
    if (newXp >= 100 && !badges.includes("xp_100")) badges.push("xp_100");
    
    const updates = {
      xp: newXp,
      streak: newStreak,
      lastPracticeDate: todayStr,
      badges
    };
    
    return await updateUserProfile(uid, updates);
  } catch (error) {
    console.error("Firestore completeLesson error, using localStorage:", error);
    return localDbFallback.completeLesson(uid, lessonId, xpGained, quizScore, speakingScore);
  }
};

// 4. Spaced Repetition (SRS)
export const getVocabMastery = async (uid) => {
  if (!isFirebaseConfigured) return localDbFallback.getVocabMastery(uid);
  try {
    const qSnap = await getDocs(collection(db, "users", uid, "vocab_mastery"));
    return qSnap.docs.map(d => d.data());
  } catch (error) {
    console.error("Firestore getVocabMastery error:", error);
    return localDbFallback.getVocabMastery(uid);
  }
};

export const saveVocabCard = async (uid, word, quality) => {
  if (!isFirebaseConfigured) return localDbFallback.saveVocabCard(uid, word, quality);
  try {
    const cardRef = doc(db, "users", uid, "vocab_mastery", word);
    const cardSnap = await getDoc(cardRef);
    
    let card = cardSnap.exists() ? cardSnap.data() : {
      word,
      easinessFactor: 2.5,
      intervalDays: 0,
      repetitions: 0,
      nextReviewDate: new Date().toISOString()
    };
    
    let { easinessFactor, intervalDays, repetitions } = card;
    const q = quality;
    
    if (q < 3) {
      repetitions = 0;
      intervalDays = 1;
    } else {
      if (repetitions === 0) {
        intervalDays = 1;
      } else if (repetitions === 1) {
        intervalDays = 6;
      } else {
        intervalDays = Math.round(intervalDays * easinessFactor);
      }
      repetitions += 1;
    }
    
    easinessFactor = easinessFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
    if (easinessFactor < 1.3) easinessFactor = 1.3;
    
    const nextReview = new Date();
    nextReview.setDate(nextReview.getDate() + intervalDays);
    
    const updatedCard = {
      word,
      easinessFactor,
      intervalDays,
      repetitions,
      nextReviewDate: nextReview.toISOString()
    };
    
    await setDoc(cardRef, updatedCard, { merge: true });
    return updatedCard;
  } catch (error) {
    console.error("Firestore saveVocabCard error:", error);
    return localDbFallback.saveVocabCard(uid, word, quality);
  }
};

// 5. Coaching Sessions (Bookings)
export const getBookings = async (uid) => {
  if (!isFirebaseConfigured) return localDbFallback.getBookings(uid);
  try {
    const q = query(collection(db, "bookings"), where("studentId", "==", uid));
    const snap = await getDocs(q);
    return snap.docs.map(d => d.data());
  } catch (error) {
    console.error("Firestore getBookings error:", error);
    return localDbFallback.getBookings(uid);
  }
};

export const createBooking = async (uid, studentName, dateStr, sessionType, goal, speakingLevel) => {
  if (!isFirebaseConfigured) return localDbFallback.createBooking(uid, studentName, dateStr, sessionType, goal, speakingLevel);
  try {
    const chars = "abcdefghijklmnopqrstuvwxyz";
    const meetCode = Array.from({length: 3}, () => chars[Math.floor(Math.random() * 26)]).join("") + "-" + 
                     Array.from({length: 4}, () => chars[Math.floor(Math.random() * 26)]).join("") + "-" +
                     Array.from({length: 3}, () => chars[Math.floor(Math.random() * 26)]).join("");
    
    const newBooking = {
      studentId: uid,
      studentName,
      date: dateStr,
      sessionType: sessionType || "1-on-1",
      goal: goal || "",
      speakingLevel: speakingLevel || "",
      status: "confirmed",
      meetLink: `https://meet.google.com/${meetCode}`
    };
    
    const docRef = await addDoc(collection(db, "bookings"), newBooking);
    await updateDoc(docRef, { bookingId: docRef.id });
    return { ...newBooking, bookingId: docRef.id };
  } catch (error) {
    console.error("Firestore createBooking error:", error);
    return localDbFallback.createBooking(uid, studentName, dateStr, sessionType, goal, speakingLevel);
  }
};

// 6. Leaderboards (Analytics fallback)
export const getLeaderboard = async (currentUserXp = 0, currentUserStreak = 0) => {
  if (!isFirebaseConfigured) return localDbFallback.getLeaderboard(currentUserXp, currentUserStreak);
  try {
    const q = query(collection(db, "users"), orderBy("xp", "desc"), limit(10));
    const snap = await getDocs(q);
    const list = snap.docs.map(d => d.data());
    
    const hasCurrent = list.some(item => item.uid === "You" || item.isCurrent);
    if (!hasCurrent && list.length < 10) {
      list.push({ displayName: "You", xp: currentUserXp, streak: currentUserStreak, isCurrent: true });
    }
    return list.sort((a, b) => b.xp - a.xp);
  } catch (error) {
    console.error("Firestore getLeaderboard error:", error);
    return localDbFallback.getLeaderboard(currentUserXp, currentUserStreak);
  }
};

// 7. Speaking Submissions (Grader)
export const getAssignments = async (uid) => {
  if (!isFirebaseConfigured) return localDbFallback.getAssignments(uid);
  try {
    const q = query(collection(db, "assignments"), where("userId", "==", uid));
    const snap = await getDocs(q);
    return snap.docs.map(d => d.data());
  } catch (error) {
    console.error("Firestore getAssignments error:", error);
    return localDbFallback.getAssignments(uid);
  }
};

export const submitAssignment = async (uid, studentName, lessonId, audioUrl, promptText) => {
  if (!isFirebaseConfigured) return localDbFallback.submitAssignment(uid, studentName, lessonId, audioUrl, promptText);
  try {
    const newAssignment = {
      userId: uid,
      studentName,
      lessonId,
      audioUrl,
      promptText,
      submittedAt: new Date().toISOString(),
      status: "submitted",
      score: null,
      feedback: null
    };
    
    const docRef = await addDoc(collection(db, "assignments"), newAssignment);
    await updateDoc(docRef, { assignmentId: docRef.id });
    return { ...newAssignment, assignmentId: docRef.id };
  } catch (error) {
    console.error("Firestore submitAssignment error:", error);
    return localDbFallback.submitAssignment(uid, studentName, lessonId, audioUrl, promptText);
  }
};

// --- ACCESS LOGS FOR AUDITING ---
export const logUserLogin = async (uid, email, displayName) => {
  if (!isFirebaseConfigured) return localDbFallback.logUserLogin(uid, email, displayName);
  try {
    const logData = {
      uid,
      email,
      displayName: displayName || email.split("@")[0],
      timestamp: new Date().toISOString()
    };
    await addDoc(collection(db, "login_logs"), logData);
    return logData;
  } catch (error) {
    console.error("Firestore logUserLogin error:", error);
    return localDbFallback.logUserLogin(uid, email, displayName);
  }
};

export const getLoginLogs = async () => {
  if (!isFirebaseConfigured) return localDbFallback.getLoginLogs();
  try {
    const q = query(collection(db, "login_logs"), orderBy("timestamp", "desc"), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map(d => d.data());
  } catch (error) {
    console.error("Firestore getLoginLogs error:", error);
    return localDbFallback.getLoginLogs();
  }
};

// --- TEACHER CONSOLE READS (CMS OVERVIEWS) ---
export const getAllBookings = async () => {
  if (!isFirebaseConfigured) return getLocalData("bookings_all", []);
  try {
    const snap = await getDocs(collection(db, "bookings"));
    return snap.docs.map(d => d.data());
  } catch (error) {
    console.error("Firestore getAllBookings error:", error);
    return [];
  }
};

export const getAllAssignments = async () => {
  if (!isFirebaseConfigured) return localDbFallback.getAssignments("mock_user_123");
  try {
    const snap = await getDocs(collection(db, "assignments"));
    return snap.docs.map(d => d.data());
  } catch (error) {
    console.error("Firestore getAllAssignments error:", error);
    return [];
  }
};

export const getAllStudents = async () => {
  if (!isFirebaseConfigured) return localDbFallback.getAllStudents();
  try {
    const snap = await getDocs(query(collection(db, "users"), limit(50)));
    return snap.docs.map(d => d.data());
  } catch (error) {
    console.error("Firestore getAllStudents error:", error);
    return [];
  }
};

export const createCustomLesson = async (lessonData) => {
  if (!isFirebaseConfigured) return lessonData;
  try {
    const docRef = doc(db, "lessons", lessonData.id);
    await setDoc(docRef, lessonData);
    return lessonData;
  } catch (error) {
    console.error("Firestore createCustomLesson error:", error);
    return lessonData;
  }
};
