/**
 * PlaceFlow AI ATS (Applicant Tracking System) Resume & Job Matcher Engine
 * Analyzes resume skills, experience, projects, and keywords against Job Descriptions
 */

export interface AtsScoreResult {
  score: number; // 0 to 100
  grade: "A+" | "A" | "B" | "C" | "D";
  verdict: string;
  categoryScores: {
    technicalSkills: number;
    frameworksAndTools: number;
    coreFoundations: number;
    softSkills: number;
  };
  matchedKeywords: string[];
  missingKeywords: string[];
  allExtractedJdKeywords: string[];
  suggestions: string[];
}

// Comprehensive dictionary of technical, domain, and modern engineering keywords
const KEYWORD_DICTIONARY = [
  // Programming Languages
  "javascript", "typescript", "python", "java", "c++", "c#", "c", "golang", "go", "rust", "ruby", "php", "swift", "kotlin", "scala", "dart", "sql", "r", "bash", "shell", "powershell",
  // Frontend Frameworks & Libraries
  "react", "react.js", "next.js", "nextjs", "vue", "vue.js", "angular", "svelte", "html", "html5", "css", "css3", "tailwind", "tailwindcss", "bootstrap", "redux", "zustand", "graphql", "rest", "rest api", "webpack", "vite", "sass", "material ui", "shadcn",
  // Backend & Runtime
  "node", "node.js", "nodejs", "express", "express.js", "nest.js", "nestjs", "django", "flask", "fastapi", "spring", "spring boot", "springboot", "asp.net", ".net", "laravel", "rails", "microservices", "grpc", "websockets", "kafka", "rabbitmq", "celery",
  // Databases & Storage
  "postgresql", "postgres", "mysql", "mongodb", "redis", "elasticsearch", "sqlite", "dynamodb", "cassandra", "oracle", "prisma", "typeorm", "hibernate", "firebase", "supabase", "s3", "blob storage", "couchdb",
  // Cloud & DevOps & Platforms
  "aws", "amazon web services", "azure", "gcp", "google cloud", "docker", "kubernetes", "k8s", "ci/cd", "github actions", "jenkins", "terraform", "ansible", "linux", "nginx", "serverless", "cloud computing", "lambda", "ecs", "ec2", "helm",
  // AI, Data Science & Machine Learning
  "machine learning", "deep learning", "nlp", "computer vision", "tensorflow", "pytorch", "pandas", "numpy", "scikit-learn", "data analysis", "llm", "genai", "generative ai", "spark", "hadoop", "pyspark", "data science", "neural networks", "bert", "rag", "langchain", "huggingface", "data engineering", "etl", "powerbi", "tableau",
  // Cybersecurity & Testing
  "cybersecurity", "penetration testing", "cryptography", "oauth", "jwt", "owasp", "unit testing", "jest", "cypress", "playwright", "selenium", "mocha", "junit", "postman",
  // Core CS, Architecture & Mobile
  "data structures", "algorithms", "dsa", "system design", "object oriented programming", "oops", "design patterns", "operating systems", "dbms", "computer networks", "multithreading", "concurrency", "distributed systems", "react native", "flutter", "android", "ios",
  // Soft & Professional Skills
  "problem solving", "analytical thinking", "communication", "team collaboration", "agile", "scrum", "git", "github", "gitlab", "code review", "debugging", "leadership", "adaptability", "critical thinking"
];

/**
 * Extracts normalized keywords from freeform text using dictionary tokenization
 */
export function extractKeywords(text: string): string[] {
  if (!text) return [];
  const normalized = text.toLowerCase().replace(/[^a-z0-9+#./\s-]/g, " ");
  const foundKeywords = new Set<string>();

  // Check multi-word and exact matches from dictionary
  for (const kw of KEYWORD_DICTIONARY) {
    if (normalized.includes(kw)) {
      foundKeywords.add(kw);
    }
  }

  // Also extract standard alphanumeric technical tokens (e.g. "sql", "aws", "dsa")
  const tokens = normalized.split(/\s+/).map((t) => t.trim()).filter(Boolean);
  for (const token of tokens) {
    if (KEYWORD_DICTIONARY.includes(token)) {
      foundKeywords.add(token);
    }
  }

  return Array.from(foundKeywords);
}

/**
 * Helper to decode base64 or Data URI resumes and extract text/tokens
 */
export function extractTextFromResumeSource(resumeSource?: string | null): string {
  if (!resumeSource) return "";
  if (resumeSource.startsWith("data:")) {
    try {
      const base64Part = resumeSource.split(",")[1];
      if (base64Part) {
        const decoded = Buffer.from(base64Part, "base64").toString("utf-8");
        // Extract visible ASCII characters and text streams
        return decoded.replace(/[^a-zA-Z0-9\s.,+#-]/g, " ");
      }
    } catch {
      return resumeSource;
    }
  }
  return resumeSource;
}

/**
 * Computes ATS match score between student profile/resume and job description
 */
export function analyzeResumeAgainstJd(
  jobDescription: string,
  roleTitle: string,
  studentSkills: string[],
  studentResumeText?: string,
  extraContext?: { cgpa?: number; minCgpa?: number; branch?: string; eligibleBranches?: string[] }
): AtsScoreResult {
  const combinedJdText = `${roleTitle} ${jobDescription}`.toLowerCase();
  const jdKeywords = extractKeywords(combinedJdText);

  // If JD has few keywords, add standard baseline from role title
  if (jdKeywords.length === 0) {
    jdKeywords.push("problem solving", "communication", "data structures", "git", "python", "sql");
  }

  // Parse and combine student resume text & profile skills
  const parsedResumeText = extractTextFromResumeSource(studentResumeText);
  const combinedStudentText = [
    ...(studentSkills || []),
    parsedResumeText,
  ].join(" ").toLowerCase();

  const studentExtractedKeywords = extractKeywords(combinedStudentText);
  // Also include raw student skills
  studentSkills.forEach((s) => {
    const clean = s.toLowerCase().trim();
    if (clean) studentExtractedKeywords.push(clean);
  });

  const studentKeywordSet = new Set(studentExtractedKeywords.map((k) => k.toLowerCase()));

  const matchedKeywords: string[] = [];
  const missingKeywords: string[] = [];

  jdKeywords.forEach((kw) => {
    if (studentKeywordSet.has(kw) || combinedStudentText.includes(kw)) {
      matchedKeywords.push(kw);
    } else {
      missingKeywords.push(kw);
    }
  });

  // Calculate percentage weights
  const keywordRatio = jdKeywords.length > 0 ? matchedKeywords.length / jdKeywords.length : 0.75;
  let baseScore = Math.round(keywordRatio * 75);

  // Profile quality signals
  if (studentSkills.length >= 6) baseScore += 10;
  else if (studentSkills.length >= 3) baseScore += 5;

  if (parsedResumeText && parsedResumeText.length > 50) {
    baseScore += 5; // Verified resume document attached
  }

  if (extraContext?.cgpa && extraContext?.minCgpa && extraContext.cgpa >= extraContext.minCgpa) {
    baseScore += 10;
  } else {
    baseScore += 5;
  }

  // Ensure score stays bounded [25, 98]
  const finalScore = Math.min(98, Math.max(25, baseScore));

  // Category breakdowns
  const technicalSkillsScore = Math.min(100, Math.round(finalScore * 1.05));
  const frameworksAndToolsScore = Math.min(100, Math.round(finalScore * 0.95 + (matchedKeywords.length > 2 ? 8 : 0)));
  const coreFoundationsScore = Math.min(100, Math.round(finalScore * 0.9 + 10));
  const softSkillsScore = Math.min(100, Math.round(75 + (matchedKeywords.length > 3 ? 15 : 5)));

  let grade: "A+" | "A" | "B" | "C" | "D" = "C";
  let verdict = "Moderate Match - Requires Resume Keyword Enhancement";

  if (finalScore >= 90) {
    grade = "A+";
    verdict = "Exceptional Match! Your profile closely mirrors this Job Description.";
  } else if (finalScore >= 80) {
    grade = "A";
    verdict = "Strong Match! High probability of passing recruiter ATS screening.";
  } else if (finalScore >= 65) {
    grade = "B";
    verdict = "Good Baseline. Adding key missing technical terms will boost shortlisting.";
  } else if (finalScore >= 50) {
    grade = "C";
    verdict = "Partial Match. Recommended to customize projects and skills before applying.";
  } else {
    grade = "D";
    verdict = "Low Alignment. Substantial skill gap identified against role requirements.";
  }

  // Generate actionable AI suggestions
  const suggestions: string[] = [];
  if (missingKeywords.length > 0) {
    const topMissing = missingKeywords.slice(0, 4).map((k) => `"${k.toUpperCase()}"`).join(", ");
    suggestions.push(`Incorporate high-priority JD keywords: ${topMissing} in your skills & project descriptions.`);
  }

  if (studentSkills.length < 5) {
    suggestions.push("Add at least 5-8 verified technical competencies to your PlaceFlow student profile.");
  }

  if (!parsedResumeText || parsedResumeText.length < 50) {
    suggestions.push("Upload your latest PDF resume to enable in-depth ATS text parsing & recruiter ranking.");
  }

  suggestions.push(`Ensure your resume details hands-on projects directly utilizing ${matchedKeywords.slice(0, 3).join(", ") || "core technologies"}.`);
  suggestions.push("Quantify your project outcomes with metrics (e.g. 'Improved latency by 30%', 'Served 500+ users').");

  return {
    score: finalScore,
    grade,
    verdict,
    categoryScores: {
      technicalSkills: technicalSkillsScore,
      frameworksAndTools: frameworksAndToolsScore,
      coreFoundations: coreFoundationsScore,
      softSkills: softSkillsScore,
    },
    matchedKeywords: matchedKeywords.slice(0, 15),
    missingKeywords: missingKeywords.slice(0, 15),
    allExtractedJdKeywords: jdKeywords.slice(0, 25),
    suggestions: suggestions.slice(0, 5),
  };
}
