"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "../context/auth-context";
import { useLanguage } from "../context/language-context";
import { TRANSLATIONS } from "../lib/translations";
import { COURSES, MODULES, LESSONS } from "../lib/curriculum";
import { createBooking, getAllBookings } from "../lib/db";

export default function Home() {
  const router = useRouter();
  const { user, profile, loginWithGoogle, loginWithEmail, registerWithEmail, logout } = useAuth();
  const { language, setLanguage } = useLanguage();
  const t = TRANSLATIONS[language];
  
  // Auth Modal state
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState("login"); // login | signup
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [authError, setAuthError] = useState("");

  // Booking states
  const [bookingDate, setBookingDate] = useState("");
  const [bookingTime, setBookingTime] = useState("");
  const [bookingSuccess, setBookingSuccess] = useState(null);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [sessionType, setSessionType] = useState("1-on-1");
  const [bookingGoal, setBookingGoal] = useState("");
  const [speakingLevel, setSpeakingLevel] = useState("A1");
  const [allBookings, setAllBookings] = useState([]);

  // Fetch all bookings for availability comparison
  useEffect(() => {
    getAllBookings().then(res => setAllBookings(res));
  }, [bookingSuccess]);

  // Curriculum active tab
  const [activeCourse, setActiveCourse] = useState("spanish_a1");

  // Calendar states & helpers
  const [viewDate, setViewDate] = useState(new Date());

  const getCalendarDays = () => {
    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();
    const firstDayIndex = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();
    
    const days = [];
    for (let i = 0; i < firstDayIndex; i++) {
      days.push(null);
    }
    for (let d = 1; d <= totalDays; d++) {
      days.push(new Date(year, month, d));
    }
    return days;
  };

  const formatDateString = (date) => {
    if (!date) return "";
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  };

  const isPastDate = (date) => {
    if (!date) return true;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return date < today;
  };

  const isTimeSlotBooked = (dateStr, timeStr) => {
    if (!dateStr || !timeStr) return false;
    const targetDateTime = `${dateStr}T${timeStr}:00`;
    return allBookings.some(b => b.date === targetDateTime);
  };

  const handlePrevMonth = () => {
    setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1));
  };
  
  const handleNextMonth = () => {
    setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1));
  };

  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  const timeSlots = [
    { value: "10:00", label: "10:00 AM IST" },
    { value: "11:30", label: "11:30 AM IST" },
    { value: "14:00", label: "02:00 PM IST" },
    { value: "15:30", label: "03:30 PM IST" },
    { value: "17:00", label: "05:00 PM IST" }
  ];

  // Handler for booking trial class
  const handleBooking = async (e) => {
    e.preventDefault();
    if (!user) {
      setAuthMode("signup");
      setIsAuthOpen(true);
      return;
    }
    if (!bookingDate || !bookingTime) return;

    setBookingLoading(true);
    try {
      const studentName = profile?.displayName || user.displayName || user.email.split("@")[0];
      const dateTime = `${bookingDate}T${bookingTime}:00`;
      const result = await createBooking(user.uid, studentName, dateTime, sessionType, bookingGoal, speakingLevel);
      setBookingSuccess(result);
    } catch (err) {
      console.error(err);
    } finally {
      setBookingLoading(false);
    }
  };

  // Handler for Auth
  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError("");
    try {
      let loggedUser;
      if (authMode === "login") {
        loggedUser = await loginWithEmail(email, password);
      } else {
        loggedUser = await registerWithEmail(email, password, name);
      }
      setIsAuthOpen(false);
      setEmail("");
      setPassword("");
      setName("");

      // Redirect immediately after login
      if (email === "admin@aprendeconalma.com") {
        router.push("/admin");
      } else {
        router.push("/dashboard");
      }
    } catch (err) {
      setAuthError(err.message || "Authentication failed. Try again.");
    }
  };

  const handleGoogleLogin = async () => {
    setAuthError("");
    try {
      const googleUser = await loginWithGoogle();
      setIsAuthOpen(false);
      // Redirect immediately after login
      if (googleUser && googleUser.email === "admin@aprendeconalma.com") {
        router.push("/admin");
      } else {
        router.push("/dashboard");
      }
    } catch (err) {
      setAuthError(err.message || "Google Authentication failed.");
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background selection:bg-primary/20">
      {/* Navigation */}
      <nav className="w-full sticky top-0 z-40 bg-background/80 backdrop-blur-md border-b border-muted-light/30">
        <div className="max-w-7xl mx-auto px-6 h-18 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-2xl font-serif font-bold text-primary tracking-tight">
              {t.brand}
            </span>
            <span className="text-xs bg-secondary/15 text-secondary px-2 py-0.5 rounded-full font-sans font-semibold">
              {t.tagline}
            </span>
          </div>

          <div className="hidden md:flex items-center gap-8 text-sm font-medium text-foreground/80">
            <a href="#curriculum" className="hover:text-primary transition-colors">{t.nav_curriculum}</a>
            <a href="#indian-learner" className="hover:text-primary transition-colors">{t.nav_connect}</a>
            <a href="#booking" className="hover:text-primary transition-colors">{t.nav_booking}</a>
            <a href="#pricing" className="hover:text-primary transition-colors">{t.nav_pricing}</a>
          </div>

          <div className="flex items-center gap-4">
            {/* Language Toggle */}
            <div className="flex items-center bg-muted-light/30 rounded-xl p-1 border border-muted-light/40">
              <button
                onClick={() => setLanguage("ENG")}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                  language === "ENG"
                    ? "bg-primary text-white shadow-sm"
                    : "text-muted hover:text-foreground"
                }`}
              >
                ENG
              </button>
              <button
                onClick={() => setLanguage("ESP")}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                  language === "ESP"
                    ? "bg-primary text-white shadow-sm"
                    : "text-muted hover:text-foreground"
                }`}
              >
                ESP
              </button>
            </div>

            {user ? (
              <div className="flex items-center gap-3">
                <Link
                  href={profile?.role === "admin" ? "/admin" : "/dashboard"}
                  className="bg-primary hover:bg-primary-hover text-white px-5 py-2 rounded-xl text-sm font-medium transition-all shadow-md shadow-primary/20"
                >
                  {profile?.role === "admin" ? t.nav_teacher : t.nav_dashboard}
                </Link>
                <button
                  onClick={logout}
                  className="text-sm font-medium text-muted hover:text-foreground transition-colors"
                >
                  {t.nav_signout}
                </button>
              </div>
            ) : (
              <button
                onClick={() => {
                  setAuthMode("login");
                  setIsAuthOpen(true);
                }}
                className="border border-muted hover:bg-muted-light/10 text-foreground px-5 py-2 rounded-xl text-sm font-medium transition-colors"
              >
                {t.nav_signin}
              </button>
            )}
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-6 py-12 md:py-24 grid md:grid-cols-2 gap-12 items-center flex-1">
        <div className="flex flex-col gap-6">
          <div className="inline-flex self-start bg-accent-light text-foreground text-xs font-semibold px-3.5 py-1.5 rounded-full border border-accent/20">
            {t.hero_badge}
          </div>
          <h1 className="text-4xl md:text-6xl font-serif font-black leading-tight text-foreground">
            {language === "ENG" ? (
              <>Learn Spanish through <span className="text-primary underline decoration-accent/40 decoration-4 underline-offset-8">Stories</span> &amp; Real Connection</>
            ) : (
              <>Aprende español a través de <span className="text-primary underline decoration-accent/40 decoration-4 underline-offset-8">Historias</span> y Conexión Real</>
            )}
          </h1>
          <p className="text-lg text-muted leading-relaxed max-w-lg">
            {t.hero_desc}
          </p>
          <div className="flex flex-wrap gap-4 pt-2">
            <a
              href="#booking"
              className="bg-primary hover:bg-primary-hover text-white px-8 py-4 rounded-2xl text-base font-semibold transition-all shadow-lg shadow-primary/30 hover:scale-[1.02]"
            >
              {t.hero_book_btn}
            </a>
            <button
              onClick={() => {
                setAuthMode("signup");
                setIsAuthOpen(true);
              }}
              className="glass-panel text-foreground px-8 py-4 rounded-2xl text-base font-semibold hover:bg-muted-light/20 transition-all border border-muted-light/40"
            >
              {t.hero_start_btn}
            </button>
          </div>
          <div className="flex items-center gap-6 pt-4 text-sm text-muted">
            <div className="flex items-center gap-2">
              <span className="text-primary text-lg">✔</span> {t.hero_chk_feedback}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-primary text-lg">✔</span> {t.hero_chk_indian}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-primary text-lg">✔</span> {t.hero_chk_story}
            </div>
          </div>
        </div>

        <div className="relative flex justify-center items-center">
          <div className="absolute inset-0 bg-primary/5 rounded-full blur-3xl -z-10 w-[80%] h-[80%] mx-auto"></div>
          <div className="glass-panel p-4 rounded-3xl rotate-1 shadow-2xl relative max-w-md md:max-w-full">
            <Image
              src="/spanish_bookshelf_hero.png"
              alt="Cozy bookshelf with Spanish classic literature and learning materials"
              width={500}
              height={500}
              priority
              className="rounded-2xl w-full h-auto object-cover"
            />
          </div>
        </div>
      </section>

      {/* Indian Learner Edge */}
      <section id="indian-learner" className="w-full py-20 bg-secondary/5 border-y border-secondary/10">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-3xl md:text-4xl font-serif font-black mb-4">
              {t.indian_title}
            </h2>
            <p className="text-muted leading-relaxed">
              {t.indian_desc}
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <div className="glass-panel p-8 rounded-2xl flex flex-col gap-4">
              <div className="text-3xl text-primary font-bold">🗣</div>
              <h3 className="text-xl font-bold font-serif">{t.indian_card1_title}</h3>
              <p className="text-sm text-muted leading-relaxed">
                {t.indian_card1_desc}
              </p>
            </div>
            <div className="glass-panel p-8 rounded-2xl flex flex-col gap-4">
              <div className="text-3xl text-primary font-bold">🔄</div>
              <h3 className="text-xl font-bold font-serif">{t.indian_card2_title}</h3>
              <p className="text-sm text-muted leading-relaxed">
                {t.indian_card2_desc}
              </p>
            </div>
            <div className="glass-panel p-8 rounded-2xl flex flex-col gap-4">
              <div className="text-3xl text-primary font-bold">⚧</div>
              <h3 className="text-xl font-bold font-serif">{t.indian_card3_title}</h3>
              <p className="text-sm text-muted leading-relaxed">
                {t.indian_card3_desc}
              </p>
            </div>
          </div>

          {/* Grammar Comparison Table */}
          <div className="mt-12 overflow-x-auto rounded-2xl border border-muted-light/40 shadow-sm">
            <table className="w-full text-left border-collapse bg-background">
              <thead>
                <tr className="bg-secondary/10 border-b border-muted-light text-sm font-semibold">
                  <th className="p-4 font-serif">{t.table_concept}</th>
                  <th className="p-4">{t.table_spanish}</th>
                  <th className="p-4">{t.table_hindi}</th>
                  <th className="p-4">{t.table_english}</th>
                  <th className="p-4">{t.table_why}</th>
                </tr>
              </thead>
              <tbody className="text-sm">
                <tr className="border-b border-muted-light/30">
                  <td className="p-4 font-medium">Pronoun Drop</td>
                  <td className="p-4 font-mono text-primary font-semibold">Soy de la India</td>
                  <td className="p-4 font-mono">इण्डिया से हूँ</td>
                  <td className="p-4">I am from India</td>
                  <td className="p-4 text-muted">{language === "ENG" ? "No need to say \"Yo\", matching conversational Hindi drops." : "No es necesario decir \"Yo\", coincidiendo con las omisiones del hindi conversacional."}</td>
                </tr>
                <tr className="border-b border-muted-light/30">
                  <td className="p-4 font-medium">Tapped R sound</td>
                  <td className="p-4 font-mono text-primary font-semibold">Eres (you are)</td>
                  <td className="p-4 font-mono">र / ड़ (single tap)</td>
                  <td className="p-4">You are</td>
                  <td className="p-4 text-muted">{language === "ENG" ? "Pronunciation maps precisely to the soft single-tap r." : "La pronunciación se adapta precisamente a la r suave de un solo toque."}</td>
                </tr>
                <tr className="border-b border-muted-light/30">
                  <td className="p-4 font-medium">Noun Gender</td>
                  <td className="p-4 font-mono text-primary font-semibold">La mesa roja</td>
                  <td className="p-4 font-mono">लाल मेज़ (स्त्रीलिंग)</td>
                  <td className="p-4">The red table</td>
                  <td className="p-4 text-muted">{language === "ENG" ? "Noun-adjective agreement mirrors gendered descriptors." : "La concordancia sustantivo-adjetivo refleja los descriptores de género."}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Curriculum Section */}
      <section id="curriculum" className="max-w-7xl mx-auto px-6 py-20 w-full">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <h2 className="text-3xl md:text-4xl font-serif font-black mb-4">{t.curriculum_title}</h2>
          <p className="text-muted">{t.curriculum_desc}</p>
        </div>

        {/* Tab Controls */}
        <div className="flex justify-center gap-4 mb-12">
          {Object.values(COURSES).map(course => (
            <button
              key={course.id}
              onClick={() => setActiveCourse(course.id)}
              className={`px-6 py-3 rounded-full font-semibold text-sm transition-all shadow-sm ${
                activeCourse === course.id
                  ? "bg-primary text-white"
                  : "bg-muted-light/40 text-foreground hover:bg-muted-light/70"
              }`}
            >
              {t[`course_title_${course.id}`] || course.title} ({course.level})
            </button>
          ))}
        </div>

        {/* Modules List */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {COURSES[activeCourse].modules.map(modId => {
            const mod = MODULES[modId];
            return (
              <div key={mod.id} className="glass-panel p-6 rounded-2xl flex flex-col justify-between border-t-4 border-t-primary">
                <div>
                  <h3 className="text-lg font-serif font-bold mb-2">
                    {t[`module_title_${mod.id}`] || mod.title}
                  </h3>
                  <p className="text-xs text-muted mb-4">
                    {t[`module_desc_${mod.id}`] || mod.description}
                  </p>
                </div>
                <div className="border-t border-muted-light/30 pt-4 flex flex-col gap-2">
                  <span className="text-xs font-semibold text-secondary uppercase tracking-wider">
                    {t.curriculum_lessons_inc}
                  </span>
                  {mod.lessons.map(lesId => {
                    const les = LESSONS[lesId];
                    return (
                      <div key={lesId} className="flex justify-between items-center text-sm font-medium">
                        <span className="text-foreground/90">
                          {t[`lesson_title_${lesId}`] || les.title}
                        </span>
                        <span className="text-xs bg-muted-light px-2 py-0.5 rounded text-muted">
                          {t[`lesson_grammar_${lesId}`] || les.grammarFocus.split(" (")[0]}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Interactive Booking Section */}
      <section id="booking" className="w-full py-20 bg-primary/5 border-y border-primary/10">
        <div className="max-w-4xl mx-auto px-6">
          <div className="glass-panel p-8 md:p-12 rounded-3xl shadow-xl flex flex-col md:flex-row gap-12 items-center">
            <div className="flex-1 flex flex-col gap-4">
              <h2 className="text-3xl font-serif font-black text-foreground">
                {t.book_title}
              </h2>
              <p className="text-sm text-muted leading-relaxed">
                {t.book_desc}
              </p>
              <div className="flex flex-col gap-2 text-sm text-muted mt-2">
                <div className="flex items-center gap-2">{t.book_feature1}</div>
                <div className="flex items-center gap-2">{t.book_feature2}</div>
                <div className="flex items-center gap-2">{t.book_feature3}</div>
              </div>
            </div>

            <div className="w-full md:w-[380px] bg-background/50 border border-muted-light p-6 rounded-2xl">
              {bookingSuccess ? (
                <div className="flex flex-col gap-4 text-center">
                  <div className="text-4xl">🎉</div>
                  <h3 className="font-bold text-lg font-serif">{t.book_success_title}</h3>
                  <p className="text-xs text-muted">
                    {t.book_success_desc} <span className="font-semibold text-foreground">{bookingSuccess.date.replace("T", " ")}</span> ({bookingSuccess.sessionType === "group" ? t.book_type_group : t.book_type_1on1}).
                  </p>
                  <a
                    href={bookingSuccess.meetLink}
                    target="_blank"
                    rel="noreferrer"
                    className="bg-secondary hover:bg-secondary-hover text-white text-xs font-semibold py-2.5 px-4 rounded-xl block transition-colors"
                  >
                    {t.book_success_meet}
                  </a>
                  <button
                    onClick={() => {
                      setBookingSuccess(null);
                      setBookingGoal("");
                    }}
                    className="text-xs text-primary underline mt-2"
                  >
                    {t.book_success_another}
                  </button>
                </div>
              ) : (
                <form onSubmit={handleBooking} className="flex flex-col gap-4">
                  {/* Session Type */}
                  <div>
                    <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-2">
                      {t.book_select_type}
                    </label>
                    <div className="flex gap-4">
                      <label className="flex items-center gap-1.5 text-xs font-medium text-foreground cursor-pointer">
                        <input
                          type="radio"
                          name="sessionType"
                          value="1-on-1"
                          checked={sessionType === "1-on-1"}
                          onChange={() => setSessionType("1-on-1")}
                          className="accent-primary"
                        />
                        {t.book_type_1on1}
                      </label>
                      <label className="flex items-center gap-1.5 text-xs font-medium text-foreground cursor-pointer">
                        <input
                          type="radio"
                          name="sessionType"
                          value="group"
                          checked={sessionType === "group"}
                          onChange={() => setSessionType("group")}
                          className="accent-primary"
                        />
                        {t.book_type_group}
                      </label>
                    </div>
                  </div>

                  {/* Goal Description */}
                  <div>
                    <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-1">
                      {t.book_goal_label}
                    </label>
                    <input
                      type="text"
                      required
                      value={bookingGoal}
                      onChange={(e) => setBookingGoal(e.target.value)}
                      placeholder={t.book_goal_placeholder}
                      className="w-full bg-background border border-muted-light rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-primary"
                    />
                  </div>

                  {/* Speaking Level */}
                  <div>
                    <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-1">
                      {t.book_level_label}
                    </label>
                    <select
                      value={speakingLevel}
                      onChange={(e) => setSpeakingLevel(e.target.value)}
                      className="w-full bg-background border border-muted-light rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-primary"
                    >
                      <option value="A1">{t.book_level_beg}</option>
                      <option value="A2">{t.book_level_elem}</option>
                      <option value="B1">{t.book_level_int}</option>
                      <option value="B2">{t.book_level_adv}</option>
                    </select>
                  </div>

                  {/* Select Date */}
                  <div>
                    <div className="flex justify-between items-center mb-3">
                      <label className="block text-xs font-bold text-muted uppercase tracking-wider">
                        {t.book_select_date}
                      </label>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handlePrevMonth}
                          className="p-1 hover:bg-muted-light/60 rounded text-muted hover:text-foreground text-xs"
                        >
                          ◀
                        </button>
                        <span className="text-xs font-bold text-foreground">
                          {monthNames[viewDate.getMonth()]} {viewDate.getFullYear()}
                        </span>
                        <button
                          type="button"
                          onClick={handleNextMonth}
                          className="p-1 hover:bg-muted-light/60 rounded text-muted hover:text-foreground text-xs"
                        >
                          ▶
                        </button>
                      </div>
                    </div>

                    {/* Calendar grid */}
                    <div className="border border-muted-light/60 rounded-xl p-3 bg-background/30">
                      <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-muted uppercase tracking-wider mb-2">
                        {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map(wd => (
                          <div key={wd} className="py-1">{wd}</div>
                        ))}
                      </div>
                      <div className="grid grid-cols-7 gap-1">
                        {getCalendarDays().map((day, idx) => {
                          if (!day) return <div key={`empty-${idx}`} className="aspect-square" />;
                          const dateStr = formatDateString(day);
                          const isSelected = bookingDate === dateStr;
                          const disabled = isPastDate(day);
                          return (
                            <button
                              key={idx}
                              type="button"
                              disabled={disabled}
                              onClick={() => {
                                setBookingDate(dateStr);
                                setBookingTime("");
                              }}
                              className={`aspect-square flex items-center justify-center text-xs font-semibold rounded-lg transition-all ${
                                isSelected
                                  ? "bg-primary text-white shadow-md shadow-primary/20 font-bold"
                                  : disabled
                                    ? "text-muted/30 cursor-not-allowed"
                                    : "hover:bg-muted-light/60 text-foreground cursor-pointer"
                              }`}
                            >
                              {day.getDate()}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Time slots grid */}
                  {bookingDate && (
                    <div className="animate-fade-in mt-1">
                      <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-2">
                        {t.book_select_slot}
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        {timeSlots.filter(slot => !isTimeSlotBooked(bookingDate, slot.value)).length === 0 ? (
                          <div className="col-span-2 text-center text-xs text-red-500 font-bold py-2">
                            {language === "ENG" 
                              ? "No slots available on this date. Please select another date." 
                              : "No hay horarios disponibles en esta fecha. Seleccione otra fecha."}
                          </div>
                        ) : (
                          timeSlots
                            .filter(slot => !isTimeSlotBooked(bookingDate, slot.value))
                            .map(slot => {
                              const isSlotSelected = bookingTime === slot.value;
                              return (
                                <button
                                  key={slot.value}
                                  type="button"
                                  onClick={() => setBookingTime(slot.value)}
                                  className={`py-2 px-3 text-xs font-bold rounded-xl border transition-all text-center ${
                                    isSlotSelected
                                      ? "bg-secondary border-secondary text-white shadow-md shadow-secondary/15"
                                      : "border-muted-light hover:border-secondary hover:bg-secondary/5 text-foreground bg-background/50 cursor-pointer"
                                  }`}
                                >
                                  {slot.label}
                                </button>
                              );
                            })
                        )}
                      </div>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={bookingLoading || (user && (!bookingDate || !bookingTime || !bookingGoal))}
                    className="w-full bg-primary hover:bg-primary-hover disabled:bg-muted text-white py-3 rounded-xl text-sm font-semibold transition-all shadow-md shadow-primary/20 hover:scale-[1.01] mt-2 cursor-pointer"
                  >
                    {bookingLoading
                      ? t.book_status_loading
                      : !bookingDate
                        ? t.book_status_sel_date
                        : !bookingTime
                          ? t.book_status_sel_time
                          : user
                            ? t.book_status_confirm
                            : t.book_status_signup}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="max-w-7xl mx-auto px-6 py-20 w-full">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <h2 className="text-3xl md:text-4xl font-serif font-black mb-4">{t.pricing_title}</h2>
          <p className="text-muted">{t.pricing_desc}</p>
        </div>

        <div className="grid md:grid-cols-2 gap-8 max-w-3xl mx-auto">
          {/* Free Tier */}
          <div className="glass-panel p-8 rounded-2xl flex flex-col justify-between">
            <div>
              <span className="text-xs bg-muted-light px-3 py-1 rounded-full font-semibold text-muted">{language === "ENG" ? "Basic" : "Básico"}</span>
              <h3 className="text-2xl font-serif font-bold mt-4 mb-2">{t.pricing_free_title}</h3>
              <p className="text-sm text-muted mb-6">{t.pricing_free_desc}</p>
              <div className="text-3xl font-black mb-6">{t.pricing_free_price} <span className="text-sm font-normal text-muted">{t.pricing_free_period}</span></div>
              <ul className="text-sm flex flex-col gap-3 text-foreground/80 mb-8">
                <li>✔ {t.pricing_free_f1}</li>
                <li>✔ {t.pricing_free_f2}</li>
                <li>✔ {t.pricing_free_f3}</li>
                <li>✔ {t.pricing_free_f4}</li>
              </ul>
            </div>
            <button
              onClick={() => {
                if (user) return;
                setAuthMode("signup");
                setIsAuthOpen(true);
              }}
              className="w-full border border-muted hover:bg-muted-light/10 text-foreground py-3 rounded-xl text-sm font-semibold transition-colors"
            >
              {user ? t.pricing_free_enrolled : t.pricing_free_btn}
            </button>
          </div>

          {/* Premium Tier */}
          <div className="glass-panel p-8 rounded-2xl flex flex-col justify-between border-2 border-primary shadow-xl relative">
            <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary text-white text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
              {t.pricing_popular}
            </div>
            <div>
              <span className="text-xs bg-primary/10 px-3 py-1 rounded-full font-semibold text-primary">{language === "ENG" ? "Conversational" : "Conversacional"}</span>
              <h3 className="text-2xl font-serif font-bold mt-4 mb-2">{t.pricing_premium_title}</h3>
              <p className="text-sm text-muted mb-6">{t.pricing_premium_desc}</p>
              <div className="text-3xl font-black mb-6">{t.pricing_premium_price} <span className="text-sm font-normal text-muted">{t.pricing_premium_period}</span></div>
              <ul className="text-sm flex flex-col gap-3 text-foreground/80 mb-8">
                <li>✔ {t.pricing_premium_f1}</li>
                <li>✔ {t.pricing_premium_f2}</li>
                <li>✔ {t.pricing_premium_f3}</li>
                <li>✔ {t.pricing_premium_f4}</li>
                <li>✔ {t.pricing_premium_f5}</li>
              </ul>
            </div>
            <button
              onClick={() => {
                if (!user) {
                  setAuthMode("signup");
                  setIsAuthOpen(true);
                } else {
                  alert(language === "ENG" ? "Premium account checkout logic placeholder. Connecting payment gateway..." : "Marcador de posición de lógica de pago de cuenta premium. Conectando pasarela de pago...");
                }
              }}
              className="w-full bg-primary hover:bg-primary-hover text-white py-3 rounded-xl text-sm font-semibold transition-all shadow-md shadow-primary/20"
            >
              {t.pricing_premium_btn}
            </button>
          </div>
        </div>
      </section>

      {/* Auth Modal Overlay */}
      {isAuthOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 backdrop-blur-sm p-4">
          <div className="glass-panel w-full max-w-md p-8 rounded-2xl relative shadow-2xl animate-fade-in bg-background">
            <button
              onClick={() => setIsAuthOpen(false)}
              className="absolute top-4 right-4 text-muted hover:text-foreground text-xl font-bold"
            >
              ✕
            </button>

            <h3 className="text-2xl font-serif font-bold text-center mb-6">
              {authMode === "login" ? t.auth_welcome : t.auth_signup}
            </h3>

            {authError && (
              <div className="bg-primary/10 border border-primary/20 text-primary text-xs rounded-xl p-3 mb-4 text-center">
                {authError}
              </div>
            )}

            <form onSubmit={handleAuthSubmit} className="flex flex-col gap-4">
              {authMode === "signup" && (
                <div>
                  <label className="block text-xs font-bold text-muted uppercase mb-1">{t.auth_fullname}</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Amit Sharma"
                    className="w-full bg-background border border-muted-light rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-primary"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-muted uppercase mb-1">{t.auth_email}</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="amit@example.com"
                  className="w-full bg-background border border-muted-light rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-muted uppercase mb-1">{t.auth_password}</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-background border border-muted-light rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-primary"
                />
              </div>

              <button
                type="submit"
                className="bg-primary hover:bg-primary-hover text-white py-2.5 rounded-xl text-sm font-semibold mt-2 transition-all shadow-md shadow-primary/20"
              >
                {authMode === "login" ? t.auth_login : t.auth_signup}
              </button>
            </form>

            <div className="relative flex items-center justify-center my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-muted-light/60"></div>
              </div>
              <span className="relative px-3 bg-background text-xs text-muted uppercase font-bold">{t.auth_or}</span>
            </div>

            <button
              onClick={handleGoogleLogin}
              className="w-full border border-muted-light hover:bg-muted-light/20 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-colors text-foreground"
            >
              {/* Simple Google Icon SVG */}
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              {t.auth_google}
            </button>

            <p className="text-xs text-center text-muted mt-6">
              {authMode === "login" ? t.auth_new : t.auth_have}{" "}
              <button
                onClick={() => setAuthMode(authMode === "login" ? "signup" : "login")}
                className="text-primary font-semibold hover:underline"
              >
                {authMode === "login" ? t.auth_signup_free : t.auth_login}
              </button>
            </p>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="w-full py-12 border-t border-muted-light/30 text-center text-xs text-muted mt-auto">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-4">
          <p>© 2026 {t.brand}. {language === "ENG" ? "All rights reserved. Designed for Indian & English Learners." : "Todos los derechos reservados. Diseñado para estudiantes indios e ingleses."}</p>
          <div className="flex gap-6">
            <a href="#" className="hover:text-foreground">{language === "ENG" ? "Privacy Policy" : "Política de Privacidad"}</a>
            <a href="#" className="hover:text-foreground">{language === "ENG" ? "Terms of Service" : "Términos de Servicio"}</a>
            <a href="mailto:shammi@example.com" className="hover:text-foreground">{language === "ENG" ? "Contact Shammi" : "Contactar a Shammi"}</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
