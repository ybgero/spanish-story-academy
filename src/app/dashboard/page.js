"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "../../context/auth-context";
import { COURSES, MODULES } from "../../lib/curriculum";
import { getBookings, getVocabMastery, getLeaderboard, getLessonsList, saveVocabCard } from "../../lib/db";

export default function StudentDashboard() {
  const router = useRouter();
  const { user, profile, loading, refreshProfile, logout } = useAuth();
  
  const [bookings, setBookings] = useState([]);
  const [vocab, setVocab] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [lessonsList, setLessonsList] = useState([]);
  const [activeCourseId, setActiveCourseId] = useState("spanish_a1");

  // Local SRS study session state inside dashboard
  const [studyWord, setStudyWord] = useState(null);
  const [studyFlipped, setStudyFlipped] = useState(false);

  // Sync dashboard data
  useEffect(() => {
    if (user) {
      if (profile?.role === "admin") {
        router.push("/admin");
        return;
      }
      // Get live lessons from Firestore (self-seeding triggers here)
      getLessonsList().then(res => setLessonsList(res));
      // Get Bookings
      getBookings(user.uid).then(res => setBookings(res));
      // Get Vocab cards
      getVocabMastery(user.uid).then(res => setVocab(res));
      // Get Leaderboard
      const userXp = profile?.xp || 0;
      const userStreak = profile?.streak || 0;
      getLeaderboard(userXp, userStreak).then(res => setLeaderboard(res));
    }
  }, [user, profile, router]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background p-6">
        <div className="glass-panel p-8 rounded-3xl max-w-md text-center shadow-xl flex flex-col gap-6">
          <div className="text-5xl">🔒</div>
          <h2 className="text-2xl font-serif font-bold text-primary">Access Restrained</h2>
          <p className="text-sm text-muted">You must be logged in to view your learning dashboard.</p>
          <button
            onClick={() => router.push("/")}
            className="bg-primary hover:bg-primary-hover text-white py-3 rounded-xl font-bold transition-all shadow-md shadow-primary/20"
          >
            Back to Home &amp; Sign In
          </button>
        </div>
      </div>
    );
  }

  // Level calculations: 100 XP per level
  const userXp = profile?.xp || 0;
  const currentLevel = Math.floor(userXp / 100) + 1;
  const xpInCurrentLevel = userXp % 100;
  const xpNeededForNext = 100 - xpInCurrentLevel;

  // Filter lessons for a specific module
  const getModuleLessons = (modId) => {
    return lessonsList.filter(l => l.moduleId === modId);
  };

  // Find next incomplete lesson
  const getNextLesson = () => {
    if (lessonsList.length === 0) return null;
    // Default to the first lesson in Module 1 for beginners
    const sorted = [...lessonsList].sort((a, b) => a.id.localeCompare(b.id));
    return sorted[0];
  };

  const nextLesson = getNextLesson();

  // Badge definitions
  const badgeMeta = {
    streak_5: { icon: "🔥", name: "Streak Master", desc: "Maintained a 5-day practice streak" },
    xp_100: { icon: "🌟", name: "Scholar", desc: "Earned over 100 total XP points" },
    triunfo: { icon: "🏆", name: "Triunfador", desc: "Completed 3 or more storytelling lessons" }
  };

  // Launch dashboard vocabulary card study
  const handleStartStudy = () => {
    const dueCards = vocab.filter(c => new Date(c.nextReviewDate) <= new Date());
    const cardToStudy = dueCards.length > 0 ? dueCards[0] : (vocab.length > 0 ? vocab[0] : null);
    if (cardToStudy) {
      setStudyWord(cardToStudy);
      setStudyFlipped(false);
    } else {
      alert("No words registered in your spaced repetition deck yet. Complete lessons to learn vocabulary!");
    }
  };

  const handleStudyRate = async (quality) => {
    if (!studyWord) return;
    await saveVocabCard(user.uid, studyWord.word, quality);
    const updatedVocab = await getVocabMastery(user.uid);
    setVocab(updatedVocab);
    setStudyWord(null);
    await refreshProfile();
  };

  return (
    <div className="min-h-screen bg-background flex flex-col font-sans">
      {/* Top Profile Header */}
      <header className="w-full bg-secondary/5 border-b border-secondary/10 px-6 py-6 md:py-10">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-primary/10 border-2 border-primary/20 flex items-center justify-center text-3xl">
              🧑‍🎓
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-xs font-bold text-muted uppercase tracking-wider">Student Profile</span>
              <h1 className="text-2xl font-serif font-bold text-foreground">
                ¡Hola, {profile?.displayName || user.displayName || "Learner"}!
              </h1>
              <div className="flex items-center gap-3 mt-1">
                <span className="text-xs font-semibold bg-secondary/15 text-secondary px-2.5 py-0.5 rounded-full">
                  Level {currentLevel}
                </span>
                <span className="text-xs font-semibold text-muted">
                  {userXp} Total XP
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4 flex-wrap">
            {/* Streak card */}
            <div className="glass-panel px-6 py-3.5 rounded-2xl flex items-center gap-3">
              <span className="text-3xl">🔥</span>
              <div className="flex flex-col">
                <span className="text-lg font-black text-primary">{profile?.streak || 0} Days</span>
                <span className="text-xxs text-muted uppercase font-semibold">Active Streak</span>
              </div>
            </div>

            {/* Level progression card */}
            <div className="glass-panel px-6 py-3.5 rounded-2xl flex flex-col gap-1 w-48">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-muted">Progress to Lvl {currentLevel + 1}</span>
                <span className="text-primary">{xpInCurrentLevel}%</span>
              </div>
              <div className="w-full bg-muted-light h-1.5 rounded-full overflow-hidden">
                <div className="bg-primary h-1.5 rounded-full" style={{ width: `${xpInCurrentLevel}%` }} />
              </div>
              <span className="text-xxs text-muted">{xpNeededForNext} XP to next level</span>
            </div>

            {/* Teacher Dashboard Switch */}
            {profile?.role === "admin" && (
              <Link
                href="/admin"
                className="bg-secondary hover:bg-secondary-hover text-white px-5 py-3 rounded-2xl text-xs font-bold transition-all shadow-md shadow-secondary/10 flex items-center gap-1.5"
              >
                💼 Teacher Portal
              </Link>
            )}

            <button
              onClick={async () => {
                await logout();
                router.push("/");
              }}
              className="border border-muted text-foreground hover:bg-muted-light/10 px-5 py-3 rounded-2xl text-xs font-bold transition-all cursor-pointer"
            >
              Sign Out ➔
            </button>
          </div>
        </div>
      </header>

      {/* Main Dashboard Layout Grid */}
      <main className="max-w-7xl w-full mx-auto px-6 py-8 grid lg:grid-cols-3 gap-8 flex-1">
        
        {/* LEFT & CENTER PANELS: Learning Path & Booking */}
        <div className="lg:col-span-2 flex flex-col gap-8">
          
          {/* Resume/Next Lesson Card */}
          {nextLesson && (
            <div className="glass-panel p-6 sm:p-8 rounded-3xl bg-primary/5 border border-primary/20 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6">
              <div className="flex-1">
                <span className="text-xxs uppercase tracking-wider font-semibold text-primary font-sans">Recommended Next Lesson</span>
                <h2 className="text-xl font-serif font-black text-foreground mt-1 mb-2">
                  {nextLesson.title}
                </h2>
                <p className="text-xs text-muted max-w-md">
                  {nextLesson.objectives}
                </p>
              </div>
              <Link
                href={`/learn/${nextLesson.id}`}
                className="bg-primary hover:bg-primary-hover text-white font-semibold py-3 px-6 rounded-xl text-sm transition-all shadow-md shadow-primary/20 hover:scale-[1.01]"
              >
                Start Lesson ➔
              </Link>
            </div>
          )}

          {/* Curriculum Path Explorer */}
          <div className="glass-panel p-6 sm:p-8 rounded-3xl flex flex-col gap-6">
            <h2 className="text-xl font-serif font-bold text-foreground">Your Learning Journey</h2>
            
            <div className="flex flex-col gap-6">
              {Object.values(COURSES).map(course => (
                <div key={course.id} className="border-b border-muted-light/30 pb-6 last:border-0 last:pb-0">
                  <div className="flex items-center gap-2 mb-4">
                    <span className="text-sm font-black font-serif text-secondary">{course.title}</span>
                    <span className="text-xxs bg-secondary/15 text-secondary px-2 rounded-full font-bold uppercase">{course.level}</span>
                  </div>

                  <div className="grid md:grid-cols-2 gap-4">
                    {course.modules.map(modId => {
                      const mod = MODULES[modId];
                      if (!mod) return null;
                      const modLessons = getModuleLessons(modId);
                      return (
                        <div key={mod.id} className="bg-background/40 border border-muted-light p-5 rounded-2xl flex flex-col justify-between">
                          <div>
                            <h4 className="text-sm font-serif font-bold text-foreground mb-1">{mod.title}</h4>
                            <p className="text-xxs text-muted leading-relaxed mb-4">{mod.description}</p>
                          </div>
                          
                          <div className="flex flex-col gap-2">
                            {modLessons.length === 0 ? (
                              <span className="text-xxs text-muted italic">No lessons online. Add lessons in CMS.</span>
                            ) : (
                              modLessons.map(les => (
                                <Link
                                  href={`/learn/${les.id}`}
                                  key={les.id}
                                  className="group flex justify-between items-center bg-background/90 p-2.5 rounded-xl border border-muted-light/60 text-xs font-semibold hover:border-primary transition-all"
                                >
                                  <span className="text-foreground group-hover:text-primary transition-colors">{les.title}</span>
                                  <span className="text-xxs text-primary">Study ➔</span>
                                </Link>
                              ))
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Booked Live Classes */}
          <div className="glass-panel p-6 sm:p-8 rounded-3xl flex flex-col gap-6">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-serif font-bold text-foreground">Scheduled Live Sessions</h2>
              <Link href="/#booking" className="text-xs text-primary font-bold hover:underline">Book new class</Link>
            </div>

            {bookings.length === 0 ? (
              <div className="text-center py-8 text-xs text-muted border border-dashed border-muted-light/60 rounded-2xl bg-background/30">
                No active classes booked. Connect with the teacher to diagnose your speaking progress!
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {bookings.map((book) => (
                  <div key={book.bookingId} className="bg-background/50 border border-muted-light p-4 rounded-xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">📹</span>
                      <div className="flex flex-col">
                        <span className="text-xs font-bold text-foreground">1-on-1 Coaching with Native Teacher</span>
                        <span className="text-xxs text-muted mt-0.5">Date: {book.date.replace("T", " ")}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 self-stretch sm:self-auto">
                      <span className="text-xxs uppercase tracking-wider font-bold bg-green-500/15 text-green-600 px-2 py-0.5 rounded">
                        {book.status}
                      </span>
                      <a
                        href={book.meetLink}
                        target="_blank"
                        rel="noreferrer"
                        className="bg-primary hover:bg-primary-hover text-white text-xs font-bold px-4 py-2 rounded-lg transition-colors flex-1 sm:flex-none text-center"
                      >
                        Enter Google Meet
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT PANEL: Leaderboard, SRS Vocab Study, Badges */}
        <div className="flex flex-col gap-8">
          
          {/* SRS Spaced Repetition Study Deck Widget */}
          <div className="glass-panel p-6 rounded-3xl flex flex-col gap-4">
            <h3 className="text-lg font-serif font-bold text-foreground">Spaced Repetition Deck</h3>
            <p className="text-xs text-muted leading-relaxed">
              We schedule vocabulary reviews based on memory intervals to guarantee long-term retention.
            </p>

            <div className="border border-muted-light/60 p-4 rounded-xl flex items-center justify-around bg-background/50">
              <div className="flex flex-col text-center">
                <span className="text-lg font-black text-secondary">{vocab.length}</span>
                <span className="text-xxs text-muted uppercase font-bold">Total Words</span>
              </div>
              <div className="h-6 w-px bg-muted-light/60"></div>
              <div className="flex flex-col text-center">
                <span className="text-lg font-black text-primary">
                  {vocab.filter(c => new Date(c.nextReviewDate) <= new Date()).length}
                </span>
                <span className="text-xxs text-muted uppercase font-bold">Due Reviews</span>
              </div>
            </div>

            {studyWord ? (
              <div className="bg-background/80 border border-muted-light/80 p-4 rounded-xl flex flex-col gap-4 animate-fade-in">
                <div className="text-center py-4">
                  {studyFlipped ? (
                    <div>
                      <h4 className="text-xl font-bold font-serif text-secondary mb-1">{studyWord.word}</h4>
                      <p className="text-sm font-semibold text-foreground">Meaning: {studyWord.word}</p>
                    </div>
                  ) : (
                    <div>
                      <h4 className="text-2xl font-bold font-serif text-primary mb-1">{studyWord.word}</h4>
                      <span className="text-xxs text-muted uppercase">Front card</span>
                    </div>
                  )}
                </div>

                {studyFlipped ? (
                  <div className="flex flex-col gap-2">
                    <span className="text-xxs text-center font-bold text-muted uppercase">Rate Recall:</span>
                    <div className="grid grid-cols-3 gap-1">
                      <button onClick={() => handleStudyRate(1)} className="bg-red-500/10 text-red-500 py-1.5 rounded-lg text-xxs font-bold">Forgot</button>
                      <button onClick={() => handleStudyRate(3)} className="bg-yellow-500/10 text-yellow-500 py-1.5 rounded-lg text-xxs font-bold">Hard</button>
                      <button onClick={() => handleStudyRate(5)} className="bg-green-500/10 text-green-500 py-1.5 rounded-lg text-xxs font-bold">Perfect</button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => setStudyFlipped(true)}
                    className="w-full bg-secondary hover:bg-secondary-hover text-white text-xs font-bold py-2 rounded-lg"
                  >
                    Flip Card
                  </button>
                )}
              </div>
            ) : (
              <button
                onClick={handleStartStudy}
                disabled={vocab.length === 0}
                className="w-full bg-primary hover:bg-primary-hover disabled:bg-muted text-white text-xs font-bold py-3 rounded-xl transition-all shadow-md shadow-primary/10"
              >
                Review Vocab Deck Now
              </button>
            )}
          </div>

          {/* Badges Cabinet */}
          <div className="glass-panel p-6 rounded-3xl flex flex-col gap-4">
            <h3 className="text-lg font-serif font-bold text-foreground">Badges Cabinet</h3>
            
            {(!profile?.badges || profile.badges.length === 0) ? (
              <div className="text-center py-6 text-xs text-muted border border-dashed border-muted-light/60 rounded-2xl">
                Complete lessons and maintain streaks to earn achievements!
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {profile.badges.map(bId => {
                  const meta = badgeMeta[bId] || { icon: "🏅", name: "Achievement", desc: "Unlocked milestone" };
                  return (
                    <div key={bId} className="bg-background border border-muted-light p-3.5 rounded-xl flex flex-col items-center text-center gap-1 shadow-sm">
                      <span className="text-3xl">{meta.icon}</span>
                      <span className="text-xxs font-bold text-foreground leading-tight mt-1">{meta.name}</span>
                      <span className="text-xxxs text-muted leading-tight">{meta.desc}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Leaderboard Widget */}
          <div className="glass-panel p-6 rounded-3xl flex flex-col gap-4">
            <h3 className="text-lg font-serif font-bold text-foreground">Weekly Leaderboard</h3>
            
            <div className="flex flex-col gap-2">
              {leaderboard.slice(0, 5).map((player, idx) => (
                <div
                  key={idx}
                  className={`flex justify-between items-center p-2.5 rounded-xl text-xs font-semibold ${
                    player.isCurrent
                      ? "bg-primary/10 border border-primary/20 text-primary"
                      : "bg-background/40"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className={`w-5 h-5 rounded-full flex items-center justify-center text-xxs font-bold ${
                      idx === 0
                        ? "bg-yellow-500 text-white"
                        : idx === 1
                        ? "bg-slate-300 text-slate-800"
                        : idx === 2
                        ? "bg-amber-600 text-white"
                        : "bg-muted-light text-muted"
                    }`}>
                      {idx + 1}
                    </span>
                    <span className="truncate max-w-32">{player.displayName}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-muted">{player.xp} XP</span>
                    <span>🔥 {player.streak}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>
      </main>

      {/* Footer */}
      <footer className="w-full py-8 border-t border-muted-light/30 text-center text-xs text-muted bg-background/50">
        <p>© 2026 Aprende con Alma. Student Progress Portal.</p>
      </footer>
    </div>
  );
}
