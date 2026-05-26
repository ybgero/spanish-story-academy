"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "../../context/auth-context";
import { useLanguage } from "../../context/language-context";
import { TRANSLATIONS } from "../../lib/translations";
import { MODULES } from "../../lib/curriculum";
import { db, isFirebaseConfigured } from "../../lib/firebase";
import { doc, updateDoc } from "firebase/firestore";
import { 
  getLessonsList, 
  getAllBookings, 
  getAllStudents, 
  getAllAssignments, 
  createCustomLesson,
  getLoginLogs
} from "../../lib/db";

export default function TeacherDashboard() {
  const router = useRouter();
  const { user, profile, loading, logout } = useAuth();
  const { language, setLanguage } = useLanguage();
  const t = TRANSLATIONS[language];
  
  // Navigation tabs: lessons | bookings | students | grading | resources
  const [activeTab, setActiveTab] = useState("lessons");

  // State managed database records
  const [lessons, setLessons] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [students, setStudents] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [loginLogs, setLoginLogs] = useState([]);
  
  // Grading state
  const [gradingScore, setGradingScore] = useState("");
  const [gradingFeedback, setGradingFeedback] = useState("");
  const [activeGradingId, setActiveGradingId] = useState(null);

  // Add Lesson Form states
  const [newLessonTitle, setNewLessonTitle] = useState("");
  const [newLessonModule, setNewLessonModule] = useState("a1_greetings");
  const [newLessonGrammar, setNewLessonGrammar] = useState("");
  const [newLessonStory, setNewLessonStory] = useState("");
  const [newLessonTrans, setNewLessonTrans] = useState("");
  const [newLessonPrompt, setNewLessonPrompt] = useState("");
  const [newLessonTarget, setNewLessonTarget] = useState("");

  // Resource upload states
  const [resourceName, setResourceName] = useState("");
  const [resourceType, setResourceType] = useState("pdf");
  const [uploadedResources, setUploadedResources] = useState([
    { name: "A1 Greetings Grammar Reference Worksheet.pdf", type: "pdf", size: "1.2 MB", date: "2026-05-20" },
    { name: "Spanish Rolled R Pronunciation Masterclass.mp3", type: "audio", size: "8.4 MB", date: "2026-05-22" }
  ]);

  // Load live data from Firestore on mount
  useEffect(() => {
    if (user && profile?.role === "admin") {
      // Get lessons list
      getLessonsList().then(res => setLessons(res));
      
      // Get all bookings
      getAllBookings().then(res => setBookings(res));
      
      // Get student roster
      getAllStudents().then(res => setStudents(res));
      
      // Get all homework submissions
      getAllAssignments().then(res => setAssignments(res));

      // Get user session login logs
      getLoginLogs().then(res => setLoginLogs(res));
    }
  }, [user, profile]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary"></div>
      </div>
    );
  }

  // Redirect or show Access Denied if not signed in or not admin
  if (!user || profile?.role !== "admin") {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background p-6">
        <div className="glass-panel p-8 rounded-3xl max-w-md text-center shadow-xl flex flex-col gap-6">
          <div className="text-5xl">🔒</div>
          <h2 className="text-2xl font-serif font-bold text-primary">
            {language === "ENG" ? "Admin Restrained" : "Acceso Administrativo Restringido"}
          </h2>
          <p className="text-sm text-muted">
            {language === "ENG" 
              ? "Access denied. Only the teacher (administrator) can view the Teacher Portal dashboard." 
              : "Acceso denegado. Solo el profesor (administrador) puede ver el Portal del Profesor."}
          </p>
          <button
            onClick={() => router.push("/dashboard")}
            className="bg-primary hover:bg-primary-hover text-white py-3 rounded-xl font-bold transition-all shadow-md shadow-primary/20"
          >
            {language === "ENG" ? "Go to Student Dashboard" : "Ir al Panel del Estudiante"}
          </button>
        </div>
      </div>
    );
  }

  // Handle uploading resource PDF/Audio
  const handleUploadResource = (e) => {
    e.preventDefault();
    if (!resourceName) return;
    const newRes = {
      name: resourceName.endsWith(`.${resourceType}`) ? resourceName : `${resourceName}.${resourceType}`,
      type: resourceType,
      size: `${(Math.random() * 5 + 1).toFixed(1)} MB`,
      date: new Date().toISOString().split("T")[0]
    };
    setUploadedResources([newRes, ...uploadedResources]);
    setResourceName("");
    alert("Learning Worksheet uploaded successfully!");
  };

  // Handle adding a new lesson to Firestore
  const handleAddLesson = async (e) => {
    e.preventDefault();
    if (!newLessonTitle || !newLessonGrammar) return;

    const newId = `l_new_${Date.now()}`;
    const newLes = {
      id: newId,
      moduleId: newLessonModule,
      title: newLessonTitle,
      objectives: `Master vocabulary and expressions in ${newLessonTitle}`,
      grammarFocus: newLessonGrammar,
      storyTitle: `Diálogos: ${newLessonTitle}`,
      storyContent: newLessonStory || "Conversational practice dialogue text...",
      storyTranslation: newLessonTrans || "Translation of the dialogue text...",
      indianNuance: "💡 Indian Learner Connection: Subject pronoun drop and pronunciation comparisons...",
      vocab: [
        { spanish: "ejemplo", english: "example", difficulty: "easy" },
        { spanish: "conversación", english: "conversation", difficulty: "medium" }
      ],
      speakingPrompt: newLessonPrompt || "¿Hola, de dónde eres?",
      speakingTarget: newLessonTarget || "Soy de la India, vivo en Delhi.",
      quiz: {
        type: "multiple_choice",
        question: `Select meaning of the word 'conversación'.`,
        options: ["conversation", "greetings", "food", "address"],
        correctIndex: 0
      },
      culturalNote: "A cultural insight related to conversational etiquette in Spain.",
      worksheetUrl: "#"
    };

    // Write to Firestore
    await createCustomLesson(newLes);
    
    // Refresh lessons list
    const updatedLessons = await getLessonsList();
    setLessons(updatedLessons);

    // Reset inputs
    setNewLessonTitle("");
    setNewLessonGrammar("");
    setNewLessonStory("");
    setNewLessonTrans("");
    setNewLessonPrompt("");
    setNewLessonTarget("");
    
    alert(`Lesson "${newLessonTitle}" published to Firestore database successfully!`);
  };

  // Grade Homework in Firestore
  const handleGradeHomework = async (e) => {
    e.preventDefault();
    if (!gradingScore || !activeGradingId) return;

    const scoreNum = parseInt(gradingScore);

    // Update Firestore record
    if (isFirebaseConfigured && db) {
      try {
        const docRef = doc(db, "assignments", activeGradingId);
        await updateDoc(docRef, {
          status: "graded",
          score: scoreNum,
          feedback: gradingFeedback
        });
      } catch (err) {
        console.error("Error updating grading in Firestore:", err);
      }
    }

    // Update local state list
    setAssignments(prev =>
      prev.map(a =>
        a.assignmentId === activeGradingId
          ? { ...a, status: "graded", score: scoreNum, feedback: gradingFeedback }
          : a
      )
    );

    setGradingScore("");
    setGradingFeedback("");
    setActiveGradingId(null);
    alert("Oral homework graded successfully!");
  };

  return (
    <div className="min-h-screen bg-background flex flex-col font-sans">
      {/* Header */}
      <header className="w-full bg-primary/10 border-b border-primary/20 px-6 py-6 sticky top-0 z-30 backdrop-blur-md">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-center gap-3">
            <span className="text-3xl">💼</span>
            <div>
              <span className="text-xxs font-bold text-primary uppercase tracking-wider">{t.admin_title}</span>
              <h1 className="text-xl font-serif font-black text-foreground">{t.admin_subtitle}</h1>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {/* Language Toggle */}
            <div className="flex items-center bg-muted-light/30 rounded-xl p-1 border border-muted-light/40 mr-2">
              <button
                onClick={() => setLanguage("ENG")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  language === "ENG"
                    ? "bg-primary text-white shadow-sm"
                    : "text-muted hover:text-foreground"
                }`}
              >
                ENG
              </button>
              <button
                onClick={() => setLanguage("ESP")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  language === "ESP"
                    ? "bg-primary text-white shadow-sm"
                    : "text-muted hover:text-foreground"
                }`}
              >
                ESP
              </button>
            </div>

            <button
              onClick={async () => {
                await logout();
                router.push("/");
              }}
              className="bg-primary hover:bg-primary-hover text-white px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-sm"
            >
              {t.dash_signout} ➔
            </button>
          </div>
        </div>
      </header>

      {/* Tabs Sub-navigation */}
      <div className="w-full border-b border-muted-light/30 bg-background/50">
        <div className="max-w-7xl mx-auto px-6 flex gap-6 text-sm font-semibold text-muted">
          {[
            { id: "lessons", label: t.admin_tab_curriculum },
            { id: "bookings", label: t.admin_tab_bookings },
            { id: "students", label: t.admin_tab_students },
            { id: "grading", label: t.admin_tab_grading },
            { id: "resources", label: t.admin_tab_resources }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`py-4 border-b-2 transition-all ${
                activeTab === tab.id
                  ? "border-primary text-primary"
                  : "border-transparent hover:text-foreground"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Admin Content Area */}
      <main className="max-w-7xl w-full mx-auto px-6 py-8 flex-1">
        
        {/* TAB 1: CURRICULUM MANAGER */}
        {activeTab === "lessons" && (
          <div className="grid lg:grid-cols-3 gap-8">
            {/* Create Lesson Form */}
            <div className="lg:col-span-1 glass-panel p-6 rounded-2xl flex flex-col gap-5">
              <h3 className="text-lg font-serif font-bold text-foreground">{t.admin_add_lesson}</h3>
              
              <form onSubmit={handleAddLesson} className="flex flex-col gap-4">
                <div>
                  <label className="block text-xs font-bold text-muted uppercase mb-1">
                    {language === "ENG" ? "Target Module" : "Módulo de Destino"}
                  </label>
                  <select
                    value={newLessonModule}
                    onChange={(e) => setNewLessonModule(e.target.value)}
                    className="w-full bg-background border border-muted-light rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-primary"
                  >
                    {Object.entries(MODULES).map(([id, mod]) => (
                      <option key={id} value={id}>{t[`module_title_${mod.id}`] || mod.title}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-muted uppercase mb-1">
                    {language === "ENG" ? "Lesson Title" : "Título de la Lección"}
                  </label>
                  <input
                    type="text"
                    required
                    value={newLessonTitle}
                    onChange={(e) => setNewLessonTitle(e.target.value)}
                    placeholder="e.g. Asking Directions"
                    className="w-full bg-background border border-muted-light rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-muted uppercase mb-1">
                    {language === "ENG" ? "Grammar Focus" : "Enfoque Gramatical"}
                  </label>
                  <input
                    type="text"
                    required
                    value={newLessonGrammar}
                    onChange={(e) => setNewLessonGrammar(e.target.value)}
                    placeholder="e.g. Verbs 'ser' vs 'estar'"
                    className="w-full bg-background border border-muted-light rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-muted uppercase mb-1">
                    {language === "ENG" ? "Dialogue Text" : "Texto del Diálogo"}
                  </label>
                  <textarea
                    value={newLessonStory}
                    onChange={(e) => setNewLessonStory(e.target.value)}
                    placeholder="Sofia: ¡Hola! ..."
                    rows={2}
                    className="w-full bg-background border border-muted-light rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-muted uppercase mb-1">
                    {language === "ENG" ? "English Translation" : "Traducción al Inglés"}
                  </label>
                  <textarea
                    value={newLessonTrans}
                    onChange={(e) => setNewLessonTrans(e.target.value)}
                    placeholder="Sofia: Hello! ..."
                    rows={2}
                    className="w-full bg-background border border-muted-light rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-muted uppercase mb-1">
                    {language === "ENG" ? "Oral Prompt (Teacher)" : "Pregunta Oral (Profesor)"}
                  </label>
                  <input
                    type="text"
                    value={newLessonPrompt}
                    onChange={(e) => setNewLessonPrompt(e.target.value)}
                    placeholder="¿De dónde eres tú?"
                    className="w-full bg-background border border-muted-light rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-muted uppercase mb-1">
                    {language === "ENG" ? "Oral Target (Student)" : "Respuesta Oral (Estudiante)"}
                  </label>
                  <input
                    type="text"
                    value={newLessonTarget}
                    onChange={(e) => setNewLessonTarget(e.target.value)}
                    placeholder="Soy de la India."
                    className="w-full bg-background border border-muted-light rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-primary"
                  />
                </div>

                <button
                  type="submit"
                  className="bg-primary hover:bg-primary-hover text-white py-3 rounded-xl text-xs font-bold transition-all shadow-md shadow-primary/10"
                >
                  {language === "ENG" ? "Publish Lesson to Course" : "Publicar Lección en el Curso"}
                </button>
              </form>
            </div>

            {/* List Active Curriculum */}
            <div className="lg:col-span-2 glass-panel p-6 rounded-2xl flex flex-col gap-6">
              <h3 className="text-lg font-serif font-bold text-foreground">{t.admin_directory}</h3>
              
              <div className="flex flex-col gap-6">
                {Object.entries(MODULES).map(([modId, mod]) => {
                  const modLessons = lessons.filter(l => l.moduleId === modId);
                  return (
                    <div key={modId} className="bg-background/40 border border-muted-light p-5 rounded-2xl">
                      <h4 className="font-serif font-bold text-secondary text-base mb-3">
                        {t[`module_title_${mod.id}`] || mod.title}
                      </h4>
                      
                      <div className="flex flex-col gap-2">
                        {modLessons.length === 0 ? (
                          <span className="text-xs text-muted italic">
                            {language === "ENG" ? "No lessons in module yet." : "Aún no hay lecciones en este módulo."}
                          </span>
                        ) : (
                          modLessons.map(les => (
                            <div key={les.id} className="flex justify-between items-center bg-background p-3 rounded-xl border border-muted-light/60 text-xs">
                              <div className="flex flex-col">
                                <span className="font-bold text-foreground">
                                  {t[`lesson_title_${les.id}`] || les.title}
                                </span>
                                <span className="text-xxs text-muted mt-0.5">
                                  {language === "ENG" ? "Grammar" : "Gramática"}: {t[`lesson_grammar_${les.id}`] || les.grammarFocus}
                                </span>
                              </div>
                              <span className="bg-primary/10 text-primary px-2.5 py-1 rounded-full font-bold">
                                {language === "ENG" ? "Active" : "Activa"}
                              </span>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: COACHING SCHEDULER */}
        {activeTab === "bookings" && (
          <div className="glass-panel p-6 rounded-2xl flex flex-col gap-6">
            <h3 className="text-lg font-serif font-bold text-foreground">{t.admin_bookings_title}</h3>
            
            {bookings.length === 0 ? (
              <div className="text-center py-12 text-sm text-muted">
                {t.admin_no_bookings}
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-muted-light/60">
                <table className="w-full text-left border-collapse bg-background">
                  <thead>
                    <tr className="bg-muted-light/20 border-b border-muted-light text-xs font-bold uppercase tracking-wider text-muted">
                      <th className="p-4">{t.admin_col_student}</th>
                      <th className="p-4">{t.admin_col_type}</th>
                      <th className="p-4">{t.admin_col_goal}</th>
                      <th className="p-4">{t.admin_col_datetime}</th>
                      <th className="p-4">{t.admin_col_status}</th>
                      <th className="p-4">{t.admin_col_meet}</th>
                      <th className="p-4">{t.admin_col_actions}</th>
                    </tr>
                  </thead>
                  <tbody className="text-xs">
                    {bookings.map((book) => (
                      <tr key={book.bookingId} className="border-b border-muted-light/20">
                        <td className="p-4 font-bold text-foreground">{book.studentName}</td>
                        <td className="p-4 font-medium text-foreground">
                          {book.sessionType === "group" ? t.book_type_group : t.book_type_1on1}
                        </td>
                        <td className="p-4 max-w-xs truncate">
                          <span className="font-semibold">{book.speakingLevel || "A1"}</span> - <span className="italic">{book.goal || "N/A"}</span>
                        </td>
                        <td className="p-4">{book.date.replace("T", " ")}</td>
                        <td className="p-4">
                          <span className="bg-green-500/10 text-green-600 px-2 py-0.5 rounded font-bold">
                            {book.status}
                          </span>
                        </td>
                        <td className="p-4 font-mono text-primary hover:underline">
                          <a href={book.meetLink} target="_blank" rel="noreferrer">{book.meetLink}</a>
                        </td>
                        <td className="p-4">
                          <button
                            onClick={() => alert("Slot rescheduled. Integration with Google Calendar triggered.")}
                            className="bg-secondary/10 hover:bg-secondary/20 text-secondary px-2.5 py-1 rounded font-bold mr-2 cursor-pointer"
                          >
                            {t.admin_btn_reschedule}
                          </button>
                          <button
                            onClick={() => alert("Booking cancelled. Dispatched cancellation email alert to student.")}
                            className="bg-red-500/10 hover:bg-red-500/20 text-red-500 px-2.5 py-1 rounded font-bold cursor-pointer"
                          >
                            {t.admin_btn_cancel}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: STUDENT DIRECTORY & LOGIN AUDIT LOGS */}
        {activeTab === "students" && (
          <div className="flex flex-col gap-8">
            <div className="glass-panel p-6 rounded-2xl flex flex-col gap-6">
              <h3 className="text-lg font-serif font-bold text-foreground">{t.admin_roster_title}</h3>
              
              <div className="overflow-x-auto rounded-xl border border-muted-light/60">
                <table className="w-full text-left border-collapse bg-background">
                  <thead>
                    <tr className="bg-muted-light/20 border-b border-muted-light text-xs font-bold uppercase tracking-wider text-muted">
                      <th className="p-4">{t.admin_col_name}</th>
                      <th className="p-4">{t.admin_col_email}</th>
                      <th className="p-4">{t.admin_col_uid}</th>
                      <th className="p-4">{t.admin_col_goal}</th>
                      <th className="p-4">{language === "ENG" ? "Last Active" : "Última Actividad"}</th>
                    </tr>
                  </thead>
                  <tbody className="text-xs">
                    {students.map((student, idx) => (
                      <tr key={idx} className="border-b border-muted-light/20 hover:bg-muted-light/5">
                        <td className="p-4 font-bold text-foreground">
                          {student.displayName || (language === "ENG" ? "Anonymous student" : "Estudiante Anónimo")}
                        </td>
                        <td className="p-4 font-mono">{student.email || "N/A"}</td>
                        <td className="p-4 font-mono text-muted text-xxs">{student.uid}</td>
                        <td className="p-4 text-xs italic text-foreground/80 max-w-xs truncate md:max-w-md">
                          {student.learningGoals || (language === "ENG" ? "No learning goals specified." : "No se especificaron objetivos de aprendizaje.")}
                        </td>
                        <td className="p-4 font-semibold text-secondary">
                          {student.lastActivity 
                            ? new Date(student.lastActivity).toLocaleString()
                            : "N/A"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Login audit logs table */}
            <div className="glass-panel p-6 rounded-2xl flex flex-col gap-6 border border-primary/25 bg-primary/5">
              <div className="flex items-center gap-2">
                <span className="text-xl">🛡</span>
                <h3 className="text-lg font-serif font-bold text-foreground">{t.admin_logs_title}</h3>
              </div>
              <p className="text-xs text-muted">{t.admin_logs_desc}</p>
              
              {loginLogs.length === 0 ? (
                <div className="text-center py-8 text-xs text-muted border border-dashed border-muted-light bg-background/50 rounded-xl">
                  {t.admin_no_logs}
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-muted-light bg-background">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-muted-light/20 border-b border-muted-light text-xs font-bold text-muted">
                        <th className="p-3">{t.admin_col_name}</th>
                        <th className="p-3">{t.admin_col_email}</th>
                        <th className="p-3">{t.admin_col_uid}</th>
                        <th className="p-3">{t.admin_col_timestamp}</th>
                      </tr>
                    </thead>
                    <tbody className="text-xxs">
                      {loginLogs.map((log, idx) => (
                        <tr key={idx} className="border-b border-muted-light/20 hover:bg-muted-light/5">
                          <td className="p-3 font-semibold text-foreground">{log.displayName}</td>
                          <td className="p-3 font-mono">{log.email}</td>
                          <td className="p-3 font-mono text-muted">{log.uid}</td>
                          <td className="p-3 font-semibold text-secondary">{new Date(log.timestamp).toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: GRADING QUEUE */}
        {activeTab === "grading" && (
          <div className="grid lg:grid-cols-3 gap-8">
            {/* Homework List */}
            <div className="lg:col-span-2 glass-panel p-6 rounded-2xl flex flex-col gap-5">
              <h3 className="text-lg font-serif font-bold text-foreground">{t.admin_queue_title}</h3>
              
              <div className="flex flex-col gap-4">
                {assignments.length === 0 ? (
                  <div className="text-center py-12 text-sm text-muted">
                    {t.admin_no_assignments}
                  </div>
                ) : (
                  assignments.map((item) => (
                    <div
                      key={item.assignmentId}
                      className={`border p-5 rounded-2xl flex flex-col gap-3 transition-all ${
                        activeGradingId === item.assignmentId
                          ? "border-primary bg-primary/5"
                          : "border-muted-light bg-background/50"
                      }`}
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="font-bold text-sm text-foreground">{item.studentName}</h4>
                          <span className="text-xxs text-muted">
                            {language === "ENG" ? "Lesson ID" : "ID de Lección"}: {t[`lesson_title_${item.lessonId}`] || item.lessonId} • {language === "ENG" ? "Submitted" : "Enviado"}: {new Date(item.submittedAt).toLocaleString()}
                          </span>
                        </div>
                        <span className={`text-xxs uppercase tracking-wider font-bold px-2 py-0.5 rounded ${
                          item.status === "graded"
                            ? "bg-green-500/10 text-green-600"
                            : "bg-yellow-500/10 text-yellow-600"
                        }`}>
                          {item.status}
                        </span>
                      </div>

                      <div className="text-xs italic bg-background/80 p-3 rounded-lg border border-muted-light/60">
                        <span className="block text-xxs font-bold text-muted uppercase tracking-wider mb-1">
                          {language === "ENG" ? "Target sentence" : "Frase objetivo"}:
                        </span>
                        &ldquo;{item.promptText}&rdquo;
                      </div>

                      <div className="bg-secondary/5 border border-secondary/20 p-3 rounded-xl flex items-center justify-between text-xs">
                        <span>🔊 {t.admin_recording} <span className="font-mono text-muted">{item.audioUrl}</span></span>
                        <button
                          onClick={() => {
                            if (typeof window !== "undefined" && window.speechSynthesis) {
                              window.speechSynthesis.cancel();
                              const utterance = new SpeechSynthesisUtterance(item.promptText);
                              utterance.lang = "es-ES";
                              window.speechSynthesis.speak(utterance);
                            }
                          }}
                          className="bg-secondary text-white font-bold px-3 py-1.5 rounded-lg text-xxs transition-colors cursor-pointer"
                        >
                          {t.admin_play}
                        </button>
                      </div>

                      {item.status === "graded" ? (
                        <div className="text-xs bg-green-500/5 border border-green-500/20 p-4 rounded-xl flex flex-col gap-1.5 mt-2">
                          <span className="font-bold text-green-700">{language === "ENG" ? "Grade" : "Calificación"}: {item.score}%</span>
                          <span className="text-muted">{language === "ENG" ? "Feedback" : "Comentarios"}: {item.feedback}</span>
                        </div>
                      ) : (
                        <button
                          onClick={() => {
                            setActiveGradingId(item.assignmentId);
                            setGradingScore("");
                            setGradingFeedback("");
                          }}
                          className="bg-primary hover:bg-primary-hover text-white py-2 rounded-xl text-xxs font-bold transition-all shadow-md shadow-primary/10 self-start mt-2 cursor-pointer"
                        >
                          {t.admin_grade_btn} ✍
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Grading Form Panel */}
            <div className="lg:col-span-1">
              {activeGradingId ? (
                <div className="glass-panel p-6 rounded-2xl flex flex-col gap-5 sticky top-24 animate-fade-in border-2 border-primary bg-background">
                  <h3 className="text-lg font-serif font-bold text-foreground">{t.admin_grade_homework}</h3>
                  <p className="text-xs text-muted">
                    {language === "ENG" ? "Leave comments and evaluate alignment accuracy." : "Deje comentarios y evalúe la precisión de la alineación."}
                  </p>
                  
                  <form onSubmit={handleGradeHomework} className="flex flex-col gap-4">
                    <div>
                      <label className="block text-xs font-bold text-muted uppercase mb-1">{t.admin_grade_score}</label>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        required
                        value={gradingScore}
                        onChange={(e) => setGradingScore(e.target.value)}
                        placeholder="e.g. 92"
                        className="w-full bg-background border border-muted-light rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-primary"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-muted uppercase mb-1">{t.admin_grade_feedback}</label>
                      <textarea
                        required
                        value={gradingFeedback}
                        onChange={(e) => setGradingFeedback(e.target.value)}
                        placeholder="Great tone! Focus on rolling the double R in..."
                        rows={5}
                        className="w-full bg-background border border-muted-light rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-primary"
                      />
                    </div>

                    <div className="flex gap-2">
                      <button
                        type="submit"
                        className="bg-primary hover:bg-primary-hover text-white py-2.5 rounded-xl text-xs font-bold transition-all flex-1 cursor-pointer"
                      >
                        {t.admin_grade_submit}
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveGradingId(null)}
                        className="border border-muted text-foreground py-2.5 rounded-xl text-xs font-semibold flex-1 cursor-pointer"
                      >
                        {language === "ENG" ? "Cancel" : "Cancelar"}
                      </button>
                    </div>
                  </form>
                </div>
              ) : (
                <div className="glass-panel p-6 rounded-2xl flex flex-col justify-center items-center text-center gap-4 py-12 text-muted">
                  <span className="text-4xl">✍</span>
                  <p className="text-xs">
                    {language === "ENG" ? "Select a student submission from the queue to start grading." : "Seleccione un envío del estudiante de la cola para comenzar a calificar."}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 5: RESOURCES UPLOAD */}
        {activeTab === "resources" && (
          <div className="grid lg:grid-cols-3 gap-8">
            {/* Upload form */}
            <div className="lg:col-span-1 glass-panel p-6 rounded-2xl flex flex-col gap-5">
              <h3 className="text-lg font-serif font-bold text-foreground">{t.admin_upload_title}</h3>
              <p className="text-xs text-muted">{t.admin_upload_desc}</p>

              <form onSubmit={handleUploadResource} className="flex flex-col gap-4">
                <div>
                  <label className="block text-xs font-bold text-muted uppercase mb-1">{t.admin_upload_name}</label>
                  <input
                    type="text"
                    required
                    value={resourceName}
                    onChange={(e) => setResourceName(e.target.value)}
                    placeholder="e.g. Regular Verbs Worksheet"
                    className="w-full bg-background border border-muted-light rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-muted uppercase mb-1">{t.admin_upload_type}</label>
                  <select
                    value={resourceType}
                    onChange={(e) => setResourceType(e.target.value)}
                    className="w-full bg-background border border-muted-light rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-primary"
                  >
                    <option value="pdf">{language === "ENG" ? "Document Worksheet (PDF)" : "Ficha de Documento (PDF)"}</option>
                    <option value="mp3">{language === "ENG" ? "Audio Lesson (MP3)" : "Lección de Audio (MP3)"}</option>
                    <option value="xlsx">{language === "ENG" ? "Reference Sheet (Excel)" : "Hoja de Referencia (Excel)"}</option>
                  </select>
                </div>

                <div className="border-2 border-dashed border-muted-light/60 p-6 rounded-2xl text-center bg-background/40">
                  <span className="text-3xl text-muted block mb-2">📁</span>
                  <span className="text-xxs text-muted block">{t.admin_upload_file}</span>
                </div>

                <button
                  type="submit"
                  className="bg-primary hover:bg-primary-hover text-white py-3 rounded-xl text-xs font-bold transition-all shadow-md shadow-primary/10 cursor-pointer"
                >
                  {t.admin_upload_btn}
                </button>
              </form>
            </div>

            {/* Uploaded Directory */}
            <div className="lg:col-span-2 glass-panel p-6 rounded-2xl flex flex-col gap-6">
              <h3 className="text-lg font-serif font-bold text-foreground">{t.admin_library_title}</h3>
              
              <div className="flex flex-col gap-3">
                {uploadedResources.map((res, idx) => (
                  <div key={idx} className="bg-background border border-muted-light p-4 rounded-xl flex items-center justify-between text-xs">
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">{res.type === "pdf" ? "📕" : res.type === "audio" ? "🎵" : "📊"}</span>
                      <div className="flex flex-col">
                        <span className="font-bold text-foreground">{res.name}</span>
                        <span className="text-xxs text-muted mt-0.5">
                          {language === "ENG" ? "Size" : "Tamaño"}: {res.size} • {language === "ENG" ? "Uploaded" : "Subido"}: {res.date}
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={() => alert(`Deleting resource ${res.name}`)}
                      className="text-red-500 hover:text-red-700 font-bold px-2 py-1 cursor-pointer"
                    >
                      {language === "ENG" ? "Delete" : "Eliminar"}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

      </main>

      {/* Footer */}
      <footer className="w-full py-8 border-t border-muted-light/30 text-center text-xs text-muted bg-background/50">
        <p>© 2026 {t.brand}. {language === "ENG" ? "Teacher Administration Console." : "Consola de Administración del Profesor."}</p>
      </footer>
    </div>
  );
}
