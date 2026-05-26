"use client";

import React, { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "../../../context/auth-context";
import { useLanguage } from "../../../context/language-context";
import { TRANSLATIONS } from "../../../lib/translations";
import { getLesson, completeLesson, saveVocabCard, submitAssignment } from "../../../lib/db";

export default function LearnLesson() {
  const params = useParams();
  const router = useRouter();
  const { user, profile, refreshProfile } = useAuth();
  const { language, setLanguage } = useLanguage();
  const t = TRANSLATIONS[language];
  
  const lessonId = params.lessonId;
  const [lesson, setLesson] = useState(null);
  const [loadingLesson, setLoadingLesson] = useState(true);

  // Learning steps: 1 (Read), 2 (Vocab SRS), 3 (Quiz), 4 (Speaking Shadowing), 5 (Completed)
  const [step, setStep] = useState(1);

  // Flashcards state (SRS)
  const [currentCardIndex, setCurrentCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [cardRatings, setCardRatings] = useState({}); // Rated cards tracking

  // Quiz state
  const [quizScore, setQuizScore] = useState(null);
  const [selectedOption, setSelectedOption] = useState(null); // MC
  const [sentenceArr, setSentenceArr] = useState([]); // Sentence Builder
  const [unusedWords, setUnusedWords] = useState([]);
  const [matchingPairs, setMatchingPairs] = useState([]); // Vocab Matching Game
  const [selectedMatch, setSelectedMatch] = useState({ type: null, value: null });

  // Speaking shadowing state
  const [isListening, setIsListening] = useState(false);
  const [transcribedText, setTranscribedText] = useState("");
  const [speakingScore, setSpeakingScore] = useState(null);
  const [speechSupported, setSpeechSupported] = useState(true);
  const [assignmentSubmitted, setAssignmentSubmitted] = useState(false);

  // Fetch lesson data from Firestore
  useEffect(() => {
    if (lessonId) {
      setLoadingLesson(true);
      getLesson(lessonId).then(res => {
        setLesson(res);
        setLoadingLesson(false);
      });
    }
  }, [lessonId]);

  // Audio synthesis helper
  const playAudio = (text) => {
    if (typeof window === "undefined" || !window.speechSynthesis) return;
    window.speechSynthesis.cancel(); // Stop current speech
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "es-ES";
    utterance.rate = 0.9; // Slightly slower for learners
    window.speechSynthesis.speak(utterance);
  };

  // Initialize Quiz States when entering step 3
  useEffect(() => {
    if (step === 3 && lesson?.quiz) {
      const quiz = lesson.quiz;
      if (quiz.type === "sentence_builder") {
        setSentenceArr([]);
        setUnusedWords([...quiz.options].sort(() => Math.random() - 0.5));
      } else if (quiz.type === "matching") {
        const lefts = quiz.pairs.map(p => ({ word: p.spanish, type: "sp" }));
        const rights = quiz.pairs.map(p => ({ word: p.english, type: "en" }));
        setMatchingPairs([...lefts, ...rights].sort(() => Math.random() - 0.5));
        setSelectedMatch({ type: null, value: null });
      }
    }
  }, [step, lesson]);

  // Speech Recognition hook setup
  useEffect(() => {
    if (typeof window !== "undefined") {
      const SpeechReg = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SpeechReg) {
        setSpeechSupported(false);
      }
    }
  }, []);

  if (loadingLesson) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!lesson) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background p-6">
        <h2 className="text-2xl font-serif font-bold text-primary mb-4">
          {language === "ENG" ? "Lesson Not Found" : "Lección no Encontrada"}
        </h2>
        <p className="text-muted mb-6">
          {language === "ENG" 
            ? "The lesson you are looking for does not exist in the curriculum." 
            : "La lección que busca no existe en el plan de estudios."}
        </p>
        <Link href="/dashboard" className="bg-primary text-white px-6 py-2.5 rounded-xl text-sm font-semibold">
          {t.learn_return_dash}
        </Link>
      </div>
    );
  }

  // --- FLASHCARDS SRS HANDLERS ---
  const handleRateCard = async (quality) => {
    if (!user) return;
    const card = lesson.vocab[currentCardIndex];
    
    // Save to SRS in Firestore
    await saveVocabCard(user.uid, card.spanish, quality);
    setCardRatings(prev => ({ ...prev, [card.spanish]: quality }));

    setIsFlipped(false);
    if (currentCardIndex < lesson.vocab.length - 1) {
      setTimeout(() => {
        setCurrentCardIndex(prev => prev + 1);
      }, 200);
    } else {
      setTimeout(() => {
        setStep(3);
      }, 400);
    }
  };

  // --- QUIZ GAME HANDLERS ---
  const handleAddWordToSentence = (word) => {
    setSentenceArr([...sentenceArr, word]);
    setUnusedWords(unusedWords.filter(w => w !== word));
  };

  const handleRemoveWordFromSentence = (word) => {
    setUnusedWords([...unusedWords, word]);
    setSentenceArr(sentenceArr.filter(w => w !== word));
  };

  const handleCheckQuiz = () => {
    const quiz = lesson.quiz;
    if (quiz.type === "multiple_choice") {
      if (selectedOption === quiz.correctIndex) {
        setQuizScore(100);
      } else {
        setQuizScore(0);
      }
    } else if (quiz.type === "sentence_builder") {
      const userStr = sentenceArr.join(" ");
      const correctStr = quiz.correctAnswer.join(" ");
      if (userStr === correctStr) {
        setQuizScore(100);
      } else {
        setQuizScore(0);
      }
    } else if (quiz.type === "matching") {
      setQuizScore(100);
    }
  };

  // Match game handlers
  const handleMatchSelect = (item) => {
    const quiz = lesson.quiz;
    if (!selectedMatch.value) {
      setSelectedMatch({ type: item.type, value: item.word });
    } else {
      if (selectedMatch.value === item.word && selectedMatch.type === item.type) {
        setSelectedMatch({ type: null, value: null });
        return;
      }

      let isMatch = false;
      if (selectedMatch.type !== item.type) {
        const spanishTerm = item.type === "sp" ? item.word : selectedMatch.value;
        const englishTerm = item.type === "en" ? item.word : selectedMatch.value;
        isMatch = quiz.pairs.some(p => p.spanish === spanishTerm && p.english === englishTerm);
      }

      if (isMatch) {
        setMatchingPairs(prev => prev.filter(p => p.word !== item.word && p.word !== selectedMatch.value));
      } else {
        alert(t.learn_quiz_matching_incorrect);
      }
      setSelectedMatch({ type: null, value: null });
    }
  };

  // --- SPEECH RECOGNITION HANDLERS ---
  const handleStartShadowing = () => {
    if (typeof window === "undefined" || !speechSupported) return;
    
    const SpeechReg = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechReg();
    recognition.lang = "es-ES";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    setTranscribedText("");
    setSpeakingScore(null);
    setIsListening(true);

    recognition.onresult = (event) => {
      const result = event.results[0][0].transcript;
      setTranscribedText(result);
      
      let matchCount = 0;
      const targetWords = lesson.speakingTarget.toLowerCase().replace(/[^a-zñáéíóúü\s]/g, "").split(" ");
      const resultWords = result.toLowerCase().replace(/[^a-zñáéíóúü\s]/g, "").split(" ");
      
      targetWords.forEach(w => {
        if (resultWords.includes(w)) matchCount++;
      });

      const score = Math.round((matchCount / targetWords.length) * 100);
      setSpeakingScore(score);
    };

    recognition.onerror = (e) => {
      console.error(e);
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognition.start();
  };

  // Submit Oral Homework to Teacher Queue
  const handleSubmitHomework = async () => {
    if (!user || !lesson) return;
    const studentName = profile?.displayName || user.displayName || user.email.split("@")[0];
    await submitAssignment(user.uid, studentName, lesson.id, "voice_recording.mp3", lesson.speakingTarget);
    setAssignmentSubmitted(true);
    alert(t.learn_homework_submitted_alert);
  };

  const handleCompleteLesson = async () => {
    if (user) {
      // Log to Firestore progress & award +25 XP
      await completeLesson(user.uid, lesson.id, 25, quizScore || 100, speakingScore || 100);
      await refreshProfile();
    }
    setStep(5);
  };

  return (
    <div className="min-h-screen bg-background flex flex-col font-sans">
      {/* Header */}
      <header className="w-full border-b border-muted-light/30 px-6 py-4 bg-background/50 backdrop-blur-md flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-4">
          <Link href="/dashboard" className="text-muted hover:text-foreground text-sm font-medium flex items-center gap-1.5 transition-colors">
            ✕ {t.learn_exit}
          </Link>
          <span className="h-5 w-px bg-muted-light/60"></span>
          <h1 className="text-base font-bold font-serif text-foreground truncate max-w-xs sm:max-w-md">
            {t[`lesson_title_${lesson.id}`] || lesson.title}
          </h1>
        </div>

        {/* Step Indicator Bullets & Language Toggle */}
        <div className="flex items-center gap-4">
          {/* Language Toggle */}
          <div className="flex items-center bg-muted-light/30 rounded-xl p-1 border border-muted-light/40">
            <button
              onClick={() => setLanguage("ENG")}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all ${
                language === "ENG"
                  ? "bg-primary text-white shadow-sm"
                  : "text-muted hover:text-foreground"
              }`}
            >
              ENG
            </button>
            <button
              onClick={() => setLanguage("ESP")}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all ${
                language === "ESP"
                  ? "bg-primary text-white shadow-sm"
                  : "text-muted hover:text-foreground"
              }`}
            >
              ESP
            </button>
          </div>

          <div className="flex items-center gap-2">
            {[1, 2, 3, 4].map(idx => (
              <div
                key={idx}
                className={`h-2.5 rounded-full transition-all duration-300 ${
                  step === idx
                    ? "w-8 bg-primary"
                    : step > idx
                    ? "w-2.5 bg-secondary"
                    : "w-2.5 bg-muted-light"
                }`}
              />
            ))}
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-5xl w-full mx-auto p-6 flex flex-col items-center justify-center">
        
        {/* STEP 1: READ STORY */}
        {step === 1 && (
          <div className="w-full grid md:grid-cols-2 gap-8 items-start my-6">
            {/* Story Panel */}
            <div className="glass-panel p-6 sm:p-8 rounded-3xl flex flex-col gap-6">
              <div className="flex justify-between items-center">
                <span className="text-xs uppercase tracking-wider font-semibold text-primary">{t.learn_read_title}</span>
                <button
                  onClick={() => playAudio(lesson.storyContent.split("\n\n").slice(1).join(" "))}
                  className="bg-primary/10 hover:bg-primary/20 text-primary rounded-xl px-3 py-1.5 text-xs font-semibold flex items-center gap-1 transition-all"
                >
                  🔊 {t.learn_play_audio}
                </button>
              </div>

              <h2 className="text-2xl font-serif font-bold border-b border-muted-light/30 pb-3">
                {t[`story_title_${lesson.id}`] || lesson.storyTitle}
              </h2>

              <div className="flex flex-col gap-4 text-foreground/90 whitespace-pre-line leading-relaxed text-sm">
                {lesson.storyContent}
              </div>

              <div className="border-t border-muted-light/30 pt-4 flex flex-col gap-3">
                <h4 className="text-xs uppercase tracking-wider font-bold text-muted">{t.learn_translation}</h4>
                <div className="text-xs text-muted leading-relaxed whitespace-pre-line bg-muted-light/10 p-4 rounded-xl">
                  {lesson.storyTranslation}
                </div>
              </div>
            </div>

            {/* Grammar / Nuance Panel */}
            <div className="flex flex-col gap-6 sticky top-24">
              <div className="glass-panel p-6 sm:p-8 rounded-3xl border-l-4 border-l-secondary bg-secondary/5">
                <h3 className="text-lg font-serif font-bold text-secondary mb-2">{t.learn_objectives}</h3>
                <p className="text-xs text-muted leading-relaxed mb-4">{t[`lesson_obj_${lesson.id}`] || lesson.objectives}</p>
                
                <h3 className="text-lg font-serif font-bold text-secondary mb-3">{t.learn_grammar}</h3>
                <div className="text-xs text-foreground/80 leading-relaxed font-mono whitespace-pre-line bg-background/60 p-4 rounded-xl border border-secondary/15">
                  {t[`lesson_nuance_${lesson.id}`] || lesson.indianNuance}
                </div>
              </div>
              
              <button
                onClick={() => setStep(2)}
                className="w-full bg-primary hover:bg-primary-hover text-white py-4 rounded-2xl text-base font-semibold shadow-lg shadow-primary/20 transition-all hover:scale-[1.01] text-center cursor-pointer"
              >
                {t.learn_go_vocab} ➔
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: VOCABULARY FLASHCARDS (SRS) */}
        {step === 2 && (
          <div className="w-full max-w-xl flex flex-col items-center gap-8 my-6">
            <div className="text-center">
              <span className="text-xs uppercase tracking-wider font-semibold text-primary">{t.learn_vocab_title}</span>
              <h2 className="text-xl font-serif font-bold mt-2">{t.learn_vocab_rate}</h2>
              <p className="text-xs text-muted mt-1">{t.learn_vocab_card_of} {currentCardIndex + 1} {t.learn_vocab_of} {lesson.vocab.length}</p>
            </div>

            {/* Card Container */}
            <div
              onClick={() => setIsFlipped(!isFlipped)}
              className="w-full h-80 relative cursor-pointer group"
              style={{ perspective: "1000px" }}
            >
              <div
                className={`w-full h-full duration-500 rounded-3xl shadow-xl glass-panel relative flex flex-col items-center justify-center p-8 transition-transform`}
                style={{
                  transformStyle: "preserve-3d",
                  transform: isFlipped ? "rotateY(180deg)" : "rotateY(0deg)"
                }}
              >
                {/* Front Side */}
                <div
                  className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center"
                  style={{ backfaceVisibility: "hidden" }}
                >
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      playAudio(lesson.vocab[currentCardIndex].spanish);
                    }}
                    className="absolute top-4 right-4 text-primary bg-primary/10 px-2 py-1 rounded-lg text-xs cursor-pointer"
                  >
                    🔊 {language === "ENG" ? "Hear" : "Escuchar"}
                  </button>
                  <h3 className="text-3xl font-serif font-black text-primary mb-2">
                    {lesson.vocab[currentCardIndex].spanish}
                  </h3>
                  <span className="text-xs text-muted uppercase tracking-widest font-semibold bg-muted-light/40 px-2.5 py-1 rounded-full">
                    {lesson.vocab[currentCardIndex].difficulty === "easy" 
                      ? (language === "ENG" ? "easy" : "fácil") 
                      : lesson.vocab[currentCardIndex].difficulty === "medium" 
                      ? (language === "ENG" ? "medium" : "medio") 
                      : (language === "ENG" ? "hard" : "difícil")}
                  </span>
                  <span className="text-xs text-muted mt-8 opacity-60">{t.learn_vocab_tap_flip}</span>
                </div>

                {/* Back Side */}
                <div
                  className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center"
                  style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
                >
                  <h3 className="text-3xl font-serif font-black text-secondary mb-2">
                    {lesson.vocab[currentCardIndex].english}
                  </h3>
                  <p className="text-xs text-muted uppercase tracking-widest">{t.dash_srs_meaning}</p>
                  <span className="text-xs text-muted mt-8 opacity-60">{t.learn_vocab_tap_flip_back}</span>
                </div>
              </div>
            </div>

            {/* SRS rating buttons */}
            <div className="w-full">
              {isFlipped ? (
                <div className="flex flex-col gap-3 animate-fade-in">
                  <span className="text-center text-xs font-bold text-muted uppercase tracking-wider">{language === "ENG" ? "How easily did you recall this?" : "¿Con qué facilidad recordaste esto?"}</span>
                  <div className="grid grid-cols-4 gap-2">
                    <button
                      onClick={() => handleRateCard(1)}
                      className="bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/25 rounded-xl py-3 text-xs font-bold transition-all cursor-pointer"
                    >
                      {t.dash_srs_forgot} (1)
                    </button>
                    <button
                      onClick={() => handleRateCard(3)}
                      className="bg-yellow-500/10 hover:bg-yellow-500/20 text-yellow-500 border border-yellow-500/25 rounded-xl py-3 text-xs font-bold transition-all cursor-pointer"
                    >
                      {t.dash_srs_hard} (3)
                    </button>
                    <button
                      onClick={() => handleRateCard(4)}
                      className="bg-green-500/10 hover:bg-green-500/20 text-green-500 border border-green-500/25 rounded-xl py-3 text-xs font-bold transition-all cursor-pointer"
                    >
                      {language === "ENG" ? "Good" : "Bien"} (4)
                    </button>
                    <button
                      onClick={() => handleRateCard(5)}
                      className="bg-blue-500/10 hover:bg-blue-500/20 text-blue-500 border border-blue-500/25 rounded-xl py-3 text-xs font-bold transition-all cursor-pointer"
                    >
                      {t.dash_srs_perfect} (5)
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => setIsFlipped(true)}
                  className="w-full bg-secondary hover:bg-secondary-hover text-white py-3.5 rounded-2xl font-semibold transition-all shadow-md text-center cursor-pointer"
                >
                  {t.learn_vocab_reveal} ➔
                </button>
              )}
            </div>
          </div>
        )}

        {/* STEP 3: PRACTICE QUIZ ENGINE */}
        {step === 3 && (
          <div className="w-full max-w-2xl flex flex-col gap-8 my-6">
            <div className="text-center">
              <span className="text-xs uppercase tracking-wider font-semibold text-primary">{t.learn_quiz_title}</span>
              <h2 className="text-2xl font-serif font-bold mt-2">{t.learn_quiz_sub}</h2>
            </div>

            <div className="glass-panel p-8 rounded-3xl flex flex-col gap-6">
              <p className="font-bold text-sm text-foreground/80">{t[`quiz_question_${lesson.id}`] || lesson.quiz.question}</p>
              
              {/* QUIZ TYPE: MULTIPLE CHOICE */}
              {lesson.quiz.type === "multiple_choice" && (
                <div className="flex flex-col gap-3">
                  {lesson.quiz.options.map((opt, idx) => (
                    <button
                      key={idx}
                      onClick={() => {
                        if (quizScore !== null) return;
                        setSelectedOption(idx);
                      }}
                      className={`w-full text-left p-4 rounded-xl text-sm font-medium border transition-all ${
                        quizScore !== null
                          ? idx === lesson.quiz.correctIndex
                            ? "bg-green-500/10 border-green-500/30 text-green-600"
                            : selectedOption === idx
                            ? "bg-red-500/10 border-red-500/30 text-red-600"
                            : "bg-background border-muted-light/40 opacity-50"
                          : selectedOption === idx
                          ? "border-primary bg-primary/5 text-primary"
                          : "border-muted-light/60 hover:bg-muted-light/10"
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              )}

              {/* QUIZ TYPE: SENTENCE BUILDER */}
              {lesson.quiz.type === "sentence_builder" && (
                <div className="flex flex-col gap-6">
                  {/* Selected Words Area */}
                  <div className="w-full min-h-16 border-2 border-dashed border-muted-light/50 p-4 rounded-xl flex flex-wrap gap-2 items-center bg-background/50">
                    {sentenceArr.map((word, idx) => (
                      <button
                        key={idx}
                        onClick={() => {
                          if (quizScore !== null) return;
                          handleRemoveWordFromSentence(word);
                        }}
                        className="bg-primary text-white text-sm font-semibold px-3.5 py-1.5 rounded-lg shadow-sm"
                      >
                        {word}
                      </button>
                    ))}
                  </div>

                  {/* Word Bank */}
                  <div className="flex flex-wrap gap-2 justify-center">
                    {unusedWords.map((word, idx) => (
                      <button
                        key={idx}
                        onClick={() => {
                          if (quizScore !== null) return;
                          handleAddWordToSentence(word);
                        }}
                        className="bg-background border border-muted-light/80 hover:bg-muted-light/20 text-sm font-semibold px-3.5 py-1.5 rounded-lg transition-all"
                      >
                        {word}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* QUIZ TYPE: VOCABULARY MATCHING */}
              {lesson.quiz.type === "matching" && (
                <div className="flex flex-col gap-6">
                  {matchingPairs.length === 0 ? (
                    <div className="text-center text-green-500 font-bold p-6">
                      {language === "ENG" ? "🎉 All vocabulary matched successfully!" : "🎉 ¡Todo el vocabulario se ha emparejado correctamente!"}
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-3">
                      {matchingPairs.map((item, idx) => {
                        const isSelected = selectedMatch.value === item.word && selectedMatch.type === item.type;
                        return (
                          <button
                            key={idx}
                            onClick={() => handleMatchSelect(item)}
                            className={`p-4 rounded-xl text-sm font-semibold border transition-all text-center ${
                              isSelected
                                ? "border-primary bg-primary/10 text-primary scale-[1.01]"
                                : "border-muted-light bg-background hover:bg-muted-light/10"
                            }`}
                          >
                            {item.word}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Action Buttons */}
              <div className="border-t border-muted-light/30 pt-6">
                {quizScore === null ? (
                  <button
                    onClick={handleCheckQuiz}
                    disabled={
                      lesson.quiz.type === "multiple_choice"
                        ? selectedOption === null
                        : lesson.quiz.type === "sentence_builder"
                        ? sentenceArr.length === 0
                        : matchingPairs.length > 0
                    }
                    className="w-full bg-primary hover:bg-primary-hover disabled:bg-muted text-white py-3 rounded-xl font-bold shadow-md transition-all cursor-pointer"
                  >
                    {lesson.quiz.type === "matching" ? t.learn_quiz_confirm : t.learn_quiz_check}
                  </button>
                ) : (
                  <div className="flex flex-col gap-4 text-center">
                    {quizScore === 100 ? (
                      <div className="text-green-500 font-bold">{t.learn_quiz_correct}</div>
                    ) : (
                      <div className="text-red-500 font-bold">
                        ❌ {t.learn_quiz_incorrect}{" "}
                        <span className="font-mono underline">
                          {lesson.quiz.type === "multiple_choice"
                            ? lesson.quiz.options[lesson.quiz.correctIndex]
                            : lesson.quiz.correctAnswer.join(" ")}
                        </span>
                      </div>
                    )}
                    <button
                      onClick={() => {
                        setQuizScore(null);
                        setSelectedOption(null);
                        setStep(4);
                      }}
                      className="w-full bg-secondary hover:bg-secondary-hover text-white py-3 rounded-xl font-bold shadow-md transition-all cursor-pointer"
                    >
                      {t.learn_quiz_go_shadow} ➔
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* STEP 4: SPEECH SHADOWING */}
        {step === 4 && (
          <div className="w-full max-w-xl flex flex-col gap-8 my-6">
            <div className="text-center">
              <span className="text-xs uppercase tracking-wider font-semibold text-primary">{t.learn_shadow_title}</span>
              <h2 className="text-2xl font-serif font-bold mt-2">{t.learn_shadow_sub}</h2>
            </div>

            <div className="glass-panel p-8 rounded-3xl flex flex-col gap-6 text-center">
              <div className="bg-muted-light/10 p-6 rounded-2xl border border-muted-light/30">
                <button
                  onClick={() => playAudio(lesson.speakingPrompt)}
                  className="text-xs text-primary bg-primary/10 px-3 py-1 rounded-full font-bold mb-3 cursor-pointer"
                >
                  🔊 {language === "ENG" ? "Hear Prompt" : "Escuchar Pregunta"}
                </button>
                <h3 className="text-lg text-muted font-medium mb-1">{t.learn_shadow_teacher}</h3>
                <p className="text-xl font-serif italic font-semibold text-foreground/90">{lesson.speakingPrompt}</p>
              </div>

              <div className="flex flex-col gap-2">
                <h4 className="text-xs font-bold text-muted uppercase tracking-wider">{t.learn_shadow_target}</h4>
                <p className="text-2xl font-serif font-black text-primary">{lesson.speakingTarget}</p>
              </div>

              {!speechSupported ? (
                <div className="bg-yellow-500/10 border border-yellow-500/30 text-yellow-600 rounded-xl p-4 text-xs leading-relaxed">
                  {language === "ENG" 
                    ? "⚠️ Speech recognition is not supported in this browser. Please use Chrome or Safari. You can manually complete the step below." 
                    : "⚠️ El reconocimiento de voz no es compatible con este navegador. Utilice Chrome o Safari. Puede completar el paso manualmente a continuación."}
                </div>
              ) : (
                <div className="flex flex-col items-center gap-4 py-4">
                  <button
                    onClick={handleStartShadowing}
                    disabled={isListening}
                    className={`w-20 h-20 rounded-full flex items-center justify-center text-white transition-all shadow-lg hover:scale-105 cursor-pointer ${
                      isListening
                        ? "bg-red-500 animate-pulse shadow-red-500/20"
                        : "bg-primary shadow-primary/30"
                    }`}
                  >
                    {isListening ? (
                      <span className="text-xs font-bold">{t.learn_shadow_listening}</span>
                    ) : (
                      <span className="text-2xl">🎙</span>
                    )}
                  </button>
                  <span className="text-xs text-muted">
                    {isListening ? t.learn_shadow_speaking : t.learn_shadow_mic}
                  </span>
                </div>
              )}

              {transcribedText && (
                <div className="flex flex-col gap-3 bg-muted-light/20 p-4 rounded-xl border border-muted-light/40 text-left">
                  <div className="text-xs text-muted uppercase tracking-wider font-bold">{t.learn_shadow_you_said}</div>
                  <p className="text-sm font-semibold italic text-foreground">&ldquo;{transcribedText}&rdquo;</p>
                  
                  {speakingScore !== null && (
                    <div className="flex items-center gap-4 mt-2">
                      <div className="flex-1 bg-muted-light rounded-full h-2">
                        <div
                          className="bg-primary h-2 rounded-full transition-all duration-500"
                          style={{ width: `${speakingScore}%` }}
                        />
                      </div>
                      <span className="text-sm font-bold text-primary">{speakingScore}% {t.learn_shadow_match}</span>
                    </div>
                  )}
                </div>
              )}

              <div className="border-t border-muted-light/30 pt-4 flex flex-col gap-3">
                <button
                  onClick={handleSubmitHomework}
                  disabled={speakingScore === null || assignmentSubmitted}
                  className="w-full border border-secondary text-secondary hover:bg-secondary/15 py-2.5 rounded-xl text-xs font-bold transition-all disabled:opacity-50"
                >
                  {assignmentSubmitted ? `✓ ${t.learn_shadow_submitted}` : `📥 ${t.learn_shadow_submit}`}
                </button>
              </div>

              <button
                onClick={handleCompleteLesson}
                className="w-full bg-primary hover:bg-primary-hover text-white py-3.5 rounded-2xl font-bold shadow-md transition-all mt-4"
              >
                {t.learn_shadow_complete} ➔
              </button>
            </div>
          </div>
        )}

        {/* STEP 5: COMPLETED CONGRATULATIONS */}
        {step === 5 && (
          <div className="w-full max-w-md text-center flex flex-col items-center gap-6 my-12 animate-fade-in">
            <div className="text-7xl animate-bounce">🏆</div>
            <h2 className="text-3xl font-serif font-black text-primary">{t.learn_congrats}</h2>
            <p className="text-base text-muted max-w-xs leading-relaxed">
              {language === "ENG" ? (
                <>You completed the lesson <span className="font-semibold text-foreground">&ldquo;{t[`lesson_title_${lesson.id}`] || lesson.title}&rdquo;</span> successfully.</>
              ) : (
                <>Completaste la lección <span className="font-semibold text-foreground">&ldquo;{t[`lesson_title_${lesson.id}`] || lesson.title}&rdquo;</span> con éxito.</>
              )}
            </p>

            <div className="glass-panel p-6 rounded-2xl w-full flex items-center justify-around border border-muted-light/40">
              <div className="flex flex-col">
                <span className="text-2xl font-black text-accent">+25</span>
                <span className="text-xs text-muted font-semibold uppercase">{t.learn_xp_earned}</span>
              </div>
              <div className="h-8 w-px bg-muted-light"></div>
              <div className="flex flex-col">
                <span className="text-2xl font-black text-primary">🔥 +1</span>
                <span className="text-xs text-muted font-semibold uppercase">{t.learn_streak_day}</span>
              </div>
            </div>

            <div className="flex flex-col gap-3 w-full mt-4">
              <button
                onClick={() => router.push("/dashboard")}
                className="w-full bg-primary hover:bg-primary-hover text-white py-3.5 rounded-2xl font-bold shadow-md transition-all text-center"
              >
                {t.learn_return_dash}
              </button>
              <button
                onClick={() => {
                  setStep(1);
                  setCurrentCardIndex(0);
                  setQuizScore(null);
                  setSpeakingScore(null);
                  setTranscribedText("");
                  setAssignmentSubmitted(false);
                }}
                className="w-full border border-muted hover:bg-muted-light/10 text-foreground py-3 rounded-2xl text-sm font-semibold transition-colors"
              >
                {t.learn_review_again}
              </button>
            </div>
          </div>
        )}

      </main>
    </div>
  );
}
