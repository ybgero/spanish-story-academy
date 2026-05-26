"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { auth, isFirebaseConfigured } from "../lib/firebase";
import { 
  onAuthStateChanged, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut,
  GoogleAuthProvider,
  signInWithPopup,
  sendPasswordResetEmail
} from "firebase/auth";
import { getUserProfile, updateUserProfile, logUserLogin } from "../lib/db";

const AuthContext = createContext({
  user: null,
  profile: null,
  loading: true,
  loginWithGoogle: async () => {},
  loginWithEmail: async (email, password) => {},
  registerWithEmail: async (email, password, name) => {},
  logout: async () => {},
  resetPassword: async (email) => {},
  refreshProfile: async () => {}
});

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  // Helper to load or refresh profile data
  const loadProfile = async (uid, email = null, displayName = null) => {
    try {
      const userProfile = await getUserProfile(uid, email, displayName);
      setProfile(userProfile);
    } catch (error) {
      console.error("Error loading user profile:", error);
    }
  };

  const refreshProfile = async () => {
    if (user) {
      await loadProfile(user.uid, user.email, user.displayName);
    }
  };

  useEffect(() => {
    if (isFirebaseConfigured && auth) {
      const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
        if (firebaseUser) {
          setUser(firebaseUser);
          const email = firebaseUser.email;
          const displayName = firebaseUser.displayName || email.split("@")[0];
          await loadProfile(firebaseUser.uid, email, displayName);
          // Log login event to Firestore
          await logUserLogin(firebaseUser.uid, email, displayName);
        } else {
          setUser(null);
          setProfile(null);
        }
        setLoading(false);
      });
      return () => unsubscribe();
    } else {
      // Mock Auth Initialization
      if (typeof window !== "undefined") {
        const storedUser = localStorage.getItem("mock_auth_user");
        if (storedUser) {
          const parsedUser = JSON.parse(storedUser);
          setUser(parsedUser);
          getUserProfile(parsedUser.uid, parsedUser.email, parsedUser.displayName).then(p => {
            setProfile(p);
            setLoading(false);
          });
        } else {
          setUser(null);
          setProfile(null);
          setLoading(false);
        }
      } else {
        setLoading(false);
      }
    }
  }, []);

  const loginWithGoogle = async () => {
    if (isFirebaseConfigured && auth) {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      return result.user;
    } else {
      const mockUser = {
        uid: "mock_user_123",
        email: "student@example.com",
        displayName: "Amit Sharma",
        photoURL: null
      };
      setUser(mockUser);
      localStorage.setItem("mock_auth_user", JSON.stringify(mockUser));
      const p = await getUserProfile(mockUser.uid, mockUser.email, mockUser.displayName);
      setProfile(p);
      await logUserLogin(mockUser.uid, mockUser.email, mockUser.displayName);
      return mockUser;
    }
  };

  const loginWithEmail = async (email, password) => {
    if (isFirebaseConfigured && auth) {
      const result = await signInWithEmailAndPassword(auth, email, password);
      return result.user;
    } else {
      // Check for hardcoded mock admin credentials
      const isAdmin = email === "admin@aprendeconalma.com";
      const mockUser = {
        uid: isAdmin ? "mock_admin_uid" : `mock_${email.replace(/[^a-zA-Z0-9]/g, "")}`,
        email,
        displayName: isAdmin ? "Teacher (Admin)" : email.split("@")[0],
        photoURL: null
      };
      setUser(mockUser);
      localStorage.setItem("mock_auth_user", JSON.stringify(mockUser));
      const p = await getUserProfile(mockUser.uid, mockUser.email, mockUser.displayName);
      setProfile(p);
      await logUserLogin(mockUser.uid, mockUser.email, mockUser.displayName);
      return mockUser;
    }
  };

  const registerWithEmail = async (email, password, name) => {
    if (isFirebaseConfigured && auth) {
      const result = await createUserWithEmailAndPassword(auth, email, password);
      await updateUserProfile(result.user.uid, { displayName: name, email });
      return result.user;
    } else {
      const isAdmin = email === "admin@aprendeconalma.com";
      const mockUser = {
        uid: isAdmin ? "mock_admin_uid" : `mock_${email.replace(/[^a-zA-Z0-9]/g, "")}`,
        email,
        displayName: name,
        photoURL: null
      };
      setUser(mockUser);
      localStorage.setItem("mock_auth_user", JSON.stringify(mockUser));
      
      const p = await getUserProfile(mockUser.uid, mockUser.email, name);
      const updated = await updateUserProfile(mockUser.uid, { displayName: name, email });
      setProfile(updated);
      await logUserLogin(mockUser.uid, mockUser.email, name);
      return mockUser;
    }
  };

  const logout = async () => {
    if (isFirebaseConfigured && auth) {
      await signOut(auth);
    } else {
      localStorage.removeItem("mock_auth_user");
      setUser(null);
      setProfile(null);
    }
  };

  const resetPassword = async (email) => {
    if (isFirebaseConfigured && auth) {
      await sendPasswordResetEmail(auth, email);
    } else {
      console.log(`[Mock Auth] Password reset link sent to ${email}`);
      alert(`[Mock Auth Mode] A password reset link has been dispatched to ${email}.`);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        loginWithGoogle,
        loginWithEmail,
        registerWithEmail,
        logout,
        resetPassword,
        refreshProfile
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
