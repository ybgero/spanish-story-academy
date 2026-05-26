export const COURSES = {
  spanish_a1: {
    id: "spanish_a1",
    title: "Spanish A1: Beginner Foundations",
    description: "Start your Spanish journey with storytelling & real-life dialogue.",
    level: "A1",
    modules: ["a1_introductions", "a1_daily_life"]
  }
};

export const MODULES = {
  a1_introductions: {
    id: "a1_introductions",
    courseId: "spanish_a1",
    title: "Module 1: Foundations & Introductions",
    description: "Master basic greetings, self-introductions, countries, questions, and pronunciation rules.",
    lessons: ["l1_greetings", "l2_introductions", "l3_questions", "l4_pronunciation", "l5_mini_quiz"]
  },
  a1_daily_life: {
    id: "a1_daily_life",
    courseId: "spanish_a1",
    title: "Module 2: Daily Life & Ordering Food",
    description: "Order food at a traditional Spanish café, ask directions, and describe your daily habits.",
    lessons: ["l6_cafe", "l7_directions"]
  }
};

export const LESSONS = {
  l1_greetings: {
    id: "l1_greetings",
    moduleId: "a1_introductions",
    title: "Lesson 1: Greetings & Expressions",
    objectives: "Learn to greet formally and informally, say goodbye, and express politeness.",
    grammarFocus: "Tú vs. Usted (Informal vs. Formal situations)",
    storyTitle: "Meeting Sofia at the Airport",
    storyContent: `Amit arrives at Madrid-Barajas Airport. He meets Sofia, who is holding a sign with his name.
    
    Sofia: "¡Hola! Buenos días, ¿eres Amit?"
    Amit: "¡Hola! Sí, buenos días. Yo soy Amit. ¿Qué tal?"
    Sofia: "Muy bien, gracias. ¡Hasta luego!" (Sofia jokes as they head to the exit).
    Amit: "¡Jaja! Gracias por la bienvenida."`,
    storyTranslation: `Amit llega al aeropuerto de Madrid-Barajas. Conoce a Sofía, quien sostiene un cartel con su nombre.
    
    Sofia: "Hello! Good morning, are you Amit?"
    Amit: "Hello! Yes, good morning. I am Amit. How are you?"
    Sofia: "Very well, thank you. See you later! (Sofia jokes as they head to the exit)."
    Amit: "Haha! Thank you for the welcome."`,
    indianNuance: `💡 **Indian Learner Connection**:
    1. **Tú vs. Usted**: In Spanish, "tú" is used for friends and peers, while "usted" is for elders or formal settings. This matches Hindi perfectly:
       - **Tú** = तुम (tum) or तू (too)
       - **Usted** = आप (aap)
    2. **Pronunciation of 'h'**: The letter 'h' is always silent in Spanish. "Hola" is pronounced "Ola", and "hasta" is pronounced "asta".`,
    vocab: [
      { spanish: "hola", english: "hello", difficulty: "easy" },
      { spanish: "buenos días", english: "good morning", difficulty: "easy" },
      { spanish: "buenas tardes", english: "good afternoon", difficulty: "easy" },
      { spanish: "buenas noches", english: "good night", difficulty: "easy" },
      { spanish: "adiós", english: "goodbye", difficulty: "easy" },
      { spanish: "gracias", english: "thank you", difficulty: "easy" },
      { spanish: "por favor", english: "please", difficulty: "easy" }
    ],
    speakingPrompt: "¡Hola! Buenos días. ¿Qué tal?",
    speakingTarget: "Hola, buenos días. Muy bien, gracias.",
    quiz: {
      type: "multiple_choice",
      question: "Which expression means 'Good afternoon'?",
      options: ["Buenos días", "Buenas tardes", "Buenas noches", "Adiós"],
      correctIndex: 1
    },
    culturalNote: "In Spain, people greet with a handshake in formal settings, or two light kisses on the cheeks (one on each side) in informal settings among friends.",
    worksheetUrl: "#"
  },
  l2_introductions: {
    id: "l2_introductions",
    moduleId: "a1_introductions",
    title: "Lesson 2: Introducing Yourself",
    objectives: "Learn to introduce your name, profession, and ask others their names.",
    grammarFocus: "Subject Pronouns (Yo, Tú) and verbs 'ser' & 'llamarse' (singular)",
    storyTitle: "Introductions at the Café",
    storyContent: `Amit and Sofia sit down for a quick cup of coffee. Amit introduces his profession.
    
    Sofia: "Amit, ¿a qué te dedicas? ¿Eres estudiante?"
    Amit: "No, no soy estudiante. Yo soy ingeniero. Me llamo Amit. ¿Y tú?"
    Sofia: "Me llamo Sofía. Yo soy guía turística en Madrid."
    Amit: "Encantado de conocerte, Sofía."`,
    storyTranslation: `Amit y Sofía se sientan para tomar una taza de café rápida. Amit presenta su profesión.
    
    Sofia: "Amit, what do you do? Are you a student?"
    Amit: "No, I am not a student. I am an engineer. My name is Amit. And you?"
    Sofia: "My name is Sofia. I am a tourist guide in Madrid."
    Amit: "Pleased to meet you, Sofia."`,
    indianNuance: `💡 **Indian Learner Connection**:
    1. **Verb 'llamarse'**: The verb literally means 'to call oneself' (e.g. *me llamo* = I call myself). This mirrors the Hindi expression: "मेरा नाम Amit है" or "मुझे Amit बुलाते हैं".
    2. **Subject Pronoun Drop**: Just like in Hindi where you say "इंजीनियर हूँ" (Ingineer hoon) instead of "मैं इंजीनियर हूँ" (Main ingineer hoon), Spanish allows you to drop pronouns like 'yo' (e.g. *soy ingeniero* instead of *yo soy ingeniero*).`,
    vocab: [
      { spanish: "yo", english: "I", difficulty: "easy" },
      { spanish: "tú", english: "you (informal)", difficulty: "easy" },
      { spanish: "me llamo", english: "my name is", difficulty: "medium" },
      { spanish: "te llamas", english: "your name is", difficulty: "medium" },
      { spanish: "soy", english: "I am", difficulty: "easy" },
      { spanish: "eres", english: "you are", difficulty: "easy" },
      { spanish: "ingeniero", english: "engineer", difficulty: "medium" }
    ],
    speakingPrompt: "¿Cómo te llamas tú?",
    speakingTarget: "Me llamo Amit y soy ingeniero.",
    quiz: {
      type: "sentence_builder",
      question: "Arrange the words to say: 'I am an engineer.'",
      options: ["ingeniero", "Yo", "soy"],
      correctAnswer: ["Yo", "soy", "ingeniero"]
    },
    culturalNote: "When introduced to someone in Spanish-speaking countries, it is customary to smile and say 'Mucho gusto' (Pleasure) or 'Encantado/a' (Delighted).",
    worksheetUrl: "#"
  },
  l3_questions: {
    id: "l3_questions",
    moduleId: "a1_introductions",
    title: "Lesson 3: Asking Basic Questions",
    objectives: "Learn to ask about country of origin, nationality, and place of residence.",
    grammarFocus: "Preposition 'de' for origin, and basic question words (cómo, de dónde, dónde)",
    storyTitle: "Sofia's Hometown",
    storyContent: `Amit asks Sofia where she is from, and she describes her home city of Seville.
    
    Amit: "Sofía, ¿de dónde eres?"
    Sofia: "Soy de España, de Sevilla. ¿Y tú, Amit? ¿Eres de la India?"
    Amit: "Sí, soy de la India, de Delhi. Pero ahora vivo en Madrid."
    Sofia: "¡Qué interesante! Yo también vivo en Madrid."`,
    storyTranslation: `Amit le pregunta a Sofía de dónde es, y ella describe su ciudad natal, Sevilla.
    
    Amit: "Sofia, where are you from?"
    Sofia: "I am from Spain, from Seville. And you, Amit? Are you from India?"
    Amit: "Yes, I am from India, from Delhi. But now I live in Madrid."
    Sofia: "How interesting! I also live in Madrid."`,
    indianNuance: `💡 **Indian Learner Connection**:
    1. **Preposition 'de'**: In Spanish, to state where you are from, you use *ser + de + country* (e.g. *soy de la India*). This maps directly to the Hindi particle "से" (se): "मैं इण्डिया से हूँ" (Main India se hoon).
    2. **India's Gender**: Spain is "España" (feminine) and India is referred to as "la India" (feminine with article). Just like Hindi, nouns have grammatical gender.`,
    vocab: [
      { spanish: "de dónde", english: "where from", difficulty: "medium" },
      { spanish: "la India", english: "India", difficulty: "easy" },
      { spanish: "España", english: "Spain", difficulty: "easy" },
      { spanish: "de", english: "from / of", difficulty: "easy" },
      { spanish: "dónde", english: "where", difficulty: "easy" },
      { spanish: "vivo", english: "I live", difficulty: "medium" },
      { spanish: "vives", english: "you live", difficulty: "medium" }
    ],
    speakingPrompt: "¿De dónde eres tú?",
    speakingTarget: "Soy de la India, de Delhi.",
    quiz: {
      type: "multiple_choice",
      question: "Which word completes: 'Yo ____ de la India.'?",
      options: ["eres", "soy", "llamo", "vive"],
      correctIndex: 1
    },
    culturalNote: "Madrid and Delhi share a vibrant, bustling urban lifestyle, but Madrid operates on a much later schedule, with lunch around 2:30 PM and dinner after 9:30 PM!",
    worksheetUrl: "#"
  },
  l4_pronunciation: {
    id: "l4_pronunciation",
    moduleId: "a1_introductions",
    title: "Lesson 4: Pronunciation Basics",
    objectives: "Master pure vowels, tapped and rolled R sounds, and basic stress rules.",
    grammarFocus: "Vowel phonetics and the Spanish R tap",
    storyTitle: "Practicing the Rolled R",
    storyContent: `Sofia gives Amit a quick lesson on pronouncing difficult Spanish letter sounds.
    
    Sofia: "Amit, en español, la letra R tiene un sonido especial. Di: 'Quiero una tostada rápido'."
    Amit: "Quiero una tostada rrrápido. ¡Qué difícil!"
    Sofia: "¡Jaja! Lo haces muy bien. Las vocales son puras, como en hindi."
    Amit: "Sí, A-E-I-O-U. ¡Eso es muy fácil!"`,
    storyTranslation: `Sofía le da a Amit una lección rápida sobre la pronunciación de los sonidos difíciles de las letras en español.
    
    Sofia: "Amit, in Spanish, the letter R has a special sound. Say: 'I want a toast quickly'."
    Amit: "I want a toast quickly. How difficult!"
    Sofia: "Haha! You do it very well. The vowels are pure, like in Hindi."
    Amit: "Yes, A-E-I-O-U. That is very easy!"`,
    indianNuance: `💡 **Indian Learner Connection**:
    1. **Vowels match Hindi**: In English, vowels have diphthongs (e.g. the 'a' in 'gate' slides). In Spanish, vowels are short and flat—exactly like Hindi:
       - **A** = आ (aa in 'papa')
       - **E** = ए (ay in 'pen')
       - **I** = ई (ee in 'machine')
       - **O** = ओ (oh in 'pot')
       - **U** = ऊ (oo in 'rule')
    2. **R tapped vs rolled**: The single tapped R (e.g. *pero* - but) sounds exactly like the Hindi "ड़" or "र". The double RR (e.g. *perro* - dog) requires rolling the tongue!`,
    vocab: [
      { spanish: "el sonido", english: "sound", difficulty: "medium" },
      { spanish: "las vocales", english: "vowels", difficulty: "medium" },
      { spanish: "fácil", english: "easy", difficulty: "easy" },
      { spanish: "difícil", english: "difficult", difficulty: "medium" },
      { spanish: "rápido", english: "quickly / fast", difficulty: "medium" }
    ],
    speakingPrompt: "Intenta decir esta palabra: 'rápido'",
    speakingTarget: "rápido",
    quiz: {
      type: "multiple_choice",
      question: "Which of these letters is completely silent in Spanish?",
      options: ["R", "L", "H", "C"],
      correctIndex: 2
    },
    culturalNote: "The rolling R sound is called a 'voiced alveolar trill'. Even native Spanish children spend their early years practicing this, so don't be discouraged if it takes time!",
    worksheetUrl: "#"
  },
  l5_mini_quiz: {
    id: "l5_mini_quiz",
    moduleId: "a1_introductions",
    title: "Lesson 5: Module 1 Mini-Quiz",
    objectives: "Review greetings, name introductions, origin questions, and pronunciation stress rules.",
    grammarFocus: "Comprehensive Module 1 Review",
    storyTitle: "The Introductions Challenge",
    storyContent: `Amit takes a quick oral quiz from Sofia to confirm he has mastered all introductions.
    
    Sofia: "Muy bien, Amit. Vamos a hacer una revisión rápida de todo. ¿Listo?"
    Amit: "Sí, estoy listo. ¡Adelante!"
    Sofia: "Salúdame, dime tu nombre, profesión y de dónde eres."
    Amit: "¡Hola, buenas tardes! Me llamo Amit. Soy ingeniero y soy de la India."
    Sofia: "¡Excelente! Un diez sobre diez."`,
    storyTranslation: `Amit toma una prueba oral rápida de Sofía para confirmar que ha dominado todas las presentaciones.
    
    Sofia: "Very well, Amit. We are going to do a quick review of everything. Ready?"
    Amit: "Yes, I am ready. Go ahead!"
    Sofia: "Greet me, tell me your name, profession, and where you are from."
    Amit: "Hello, good afternoon! My name is Amit. I am an engineer and I am from India."
    Sofia: "Excellent! A ten out of ten."`,
    indianNuance: `💡 **Indian Learner Connection**:
    Review all details: vowel purity (Hindi vowels), Tú vs Usted (Tum vs Aap), and Tap R (soft r/d).`,
    vocab: [
      { spanish: "listo", english: "ready", difficulty: "medium" },
      { spanish: "adelante", english: "go ahead", difficulty: "easy" },
      { spanish: "revisión", english: "review", difficulty: "medium" },
      { spanish: "excelente", english: "excellent", difficulty: "easy" }
    ],
    speakingPrompt: "Dime tu nombre, de dónde eres y tu profesión.",
    speakingTarget: "Me llamo Amit, soy de la India y soy ingeniero.",
    quiz: {
      type: "matching",
      question: "Match the greetings and origin phrases to their meanings.",
      pairs: [
        { spanish: "hola", english: "hello" },
        { spanish: "gracias", english: "thank you" },
        { spanish: "soy de la India", english: "I am from India" },
        { spanish: "me llamo", english: "my name is" }
      ]
    },
    culturalNote: "Completing your first module calls for celebration! In Spain, you might toast with a glass of horchata or tinto de verano to mark the milestone.",
    worksheetUrl: "#"
  },
  l6_cafe: {
    id: "l6_cafe",
    moduleId: "a1_daily_life",
    title: "Lesson 6: Ordering Food at a Café",
    objectives: "Learn ordering vocabulary, expressing desires politely, and names of typical breakfast items.",
    grammarFocus: "Verb 'querer' (to want) and ordering constructions",
    storyTitle: "Amit Orders Breakfast",
    storyContent: `Amit goes to a local cafeteria in Madrid to order breakfast.
    
    Camarero: "¡Buenas tardes! ¿Qué desea tomar?"
    Amit: "Hola. Para mí, un café con leche y una tostada de tomate, por favor."
    Camarero: "¡Muy bien! ¿Y para beber?"
    Amit: "Quiero agua, gracias."`,
    storyTranslation: `Amit va a una cafetería local en Madrid para pedir el desayuno.
    
    Waiter: "Good afternoon! What would you like to have?"
    Amit: "Hello. For me, a coffee with milk and a tomato toast, please."
    Waiter: "Very well! And to drink?"
    Amit: "I want water, thank you."`,
    indianNuance: `💡 **Indian Learner Connection**:
    - **Polite Requests**: In Spanish, saying "Para mí..." (For me...) is a standard, polite way to order, similar to "मेरे लिए..." (Mere liye...) in Hindi. It doesn't sound demanding.`,
    vocab: [
      { spanish: "café con leche", english: "coffee with milk", difficulty: "easy" },
      { spanish: "tostada", english: "toast", difficulty: "easy" },
      { spanish: "quiero", english: "I want", difficulty: "easy" },
      { spanish: "para mí", english: "for me", difficulty: "medium" },
      { spanish: "camarero", english: "waiter", difficulty: "medium" }
    ],
    speakingPrompt: "¿Qué desea tomar, señor?",
    speakingTarget: "Para mí un café con leche, por favor.",
    quiz: {
      type: "multiple_choice",
      question: "What does 'café con leche' mean?",
      options: ["Black coffee", "Coffee with milk", "Cold coffee", "Tea with milk"],
      correctIndex: 1
    },
    culturalNote: "A traditional Spanish breakfast consists of pan con tomate (toast with grated tomato, olive oil, and salt) along with a fresh café con leche.",
    worksheetUrl: "#"
  },
  l7_directions: {
    id: "l7_directions",
    moduleId: "a1_daily_life",
    title: "Lesson 7: Finding the Plaza Mayor",
    objectives: "Learn to ask for locations, understand left/right directions, and distinguish ser vs. estar for places.",
    grammarFocus: "Verb 'estar' for locations",
    storyTitle: "Asking directions on the street",
    storyContent: `Amit leaves the café and asks a passerby for directions to the famous Plaza Mayor.
    
    Amit: "Disculpe, ¿dónde está la Plaza Mayor?"
    Peatón: "La Plaza Mayor está muy cerca. Gira a la derecha y camina recto por cinco minutos."
    Amit: "¡Muchas gracias! Muy amable."
    Peatón: "De nada. ¡Buen viaje!"`,
    storyTranslation: `Amit sale del café y le pide indicaciones a un transeúnte para llegar a la famosa Plaza Mayor.
    
    Amit: "Excuse me, where is the Plaza Mayor?"
    Passerby: "The Plaza Mayor is very close. Turn right and walk straight for five minutes."
    Amit: "Thank you very much! Very kind."
    Passerby: "You're welcome. Have a good trip!"`,
    indianNuance: `💡 **Indian Learner Connection**:
    - **Estar for Location**: Locations of physical places are always expressed with the verb *estar* (e.g. *está cerca*, *dónde está*), even if the place is permanent. Compare this to Hindi where "हूँ/है" is used for both permanent traits and locations.`,
    vocab: [
      { spanish: "dónde está", english: "where is", difficulty: "easy" },
      { spanish: "a la derecha", english: "to the right", difficulty: "medium" },
      { spanish: "recto", english: "straight ahead", difficulty: "medium" },
      { spanish: "cerca", english: "close / nearby", difficulty: "easy" },
      { spanish: "de nada", english: "you're welcome", difficulty: "easy" }
    ],
    speakingPrompt: "Disculpe, ¿dónde está el baño?",
    speakingTarget: "El baño está al fondo a la derecha.",
    quiz: {
      type: "multiple_choice",
      question: "Which Spanish verb do you use to express location?",
      options: ["ser", "estar", "tener", "querer"],
      correctIndex: 1
    },
    culturalNote: "Plaza Mayor is the historical central plaza of Madrid, built during Philip III's reign. It features grand architecture, restaurants, and is a major meeting point.",
    worksheetUrl: "#"
  }
};
