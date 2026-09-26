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

// Common dictionary of standard technical and domain keywords
const KEYWORD_DICTIONARY = [
  // Programming Languages
  "javascript", "typescript", "python", "java", "c++", "c#", "c", "golang", "go", "rust", "ruby", "php", "swift", "kotlin", "scala", "dart", "sql", "r",
  // Frontend
  "react", "react.js", "next.js", "nextjs", "vue", "vue.js", "angular", "svelte", "html", "html5", "css", "css3", "tailwind", "tailwindcss", "bootstrap", "redux", "zustand", "graphql", "rest", "rest api", "webpack", "vite",
  // Backend & Runtime
  "node", "node.js", "nodejs", "express", "express.js", "nest.js", "nestjs", "django", "flask", "fastapi", "spring", "spring boot", "springboot", "asp.net", "laravel", "rails", "microservices", "grpc", "websockets",
  // Databases & Storage
  "postgresql", "postgres", "mysql", "mongodb", "redis", "elasticsearch", "sqlite", "dynamodb", "cassandra", "oracle", "prisma", "typeorm", "hibernate", "firebase", "supabase", "s3",
  // Cloud & DevOps
  "aws", "amazon web services", "azure", "gcp", "google cloud", "docker", "kubernetes", "k8s", "ci/cd", "github actions", "jenkins", "terraform", "ansible", "linux", "nginx", "serverless",
  // AI, Data & ML
  "machine learning", "deep learning", "nlp", "computer vision", "tensorflow", "pytorch", "pandas", "numpy", "scikit-learn", "data analysis", "llm", "genai", "generative ai", "spark", "hadoop", "kafka",
  // Core CS & Architecture
  "data structures", "algorithms", "dsa", "system design", "object oriented programming", "oops", "design patterns", "operating systems", "dbms", "computer networks", "multithreading", "concurrency",
  // Soft & Professional Skills
  "problem solving", "communication", "team collaboration", "agile", "scrum", "git", "github", "code review", "debugging", "unit testing", "jest", "cypress"
];

/**
 * Extracts normalized keywords from freeform text
 */
export function extractKeywords(text: string): string[] {
  if (!text) return [];
  const normalized = text.toLowerCase().replace(/[^a-z0-9+#./\s-]/g, " ");
  const words = normalized.split(/\s+/).map((w) => w.trim()).filter(Boolean);
  
  const foundKeywords = new Set<string>();

  // Check dictionary multi-word and single-word keywords
  for (const kw of KEYWORD_DICTIONARY) {
    if (normalized.includes(kw)) {
      foundKeywords.add(kw);
    }
  }

  // Also include domain-specific alphanumeric tech terms
  for (const word of words) {
    if (word.length > 2 && KEYWORD_DICTIONARY.includes(word)) {
      foundKeywords.add(word);
    }
  }

  return Array.from(foundKeywords);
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
    jdKeywords.push("problem solving", "communication", "data structures", "git");
  }

  // Combine student signals
  const combinedStudentText = [
    ...(studentSkills || []),
    studentResumeText || "",
  ].join(" ").toLowerCase();

  const studentKeywords = extractKeywords(combinedStudentText);
  // Also include raw student skill tokens
  studentSkills.forEach((s) => {
    const clean = s.toLowerCase().trim();
    if (clean) studentKeywords.push(clean);
  });

  const studentKeywordSet = new Set(studentKeywords.map((k) => k.toLowerCase()));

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
  const keywordRatio = jdKeywords.length > 0 ? matchedKeywords.length / jdKeywords.length : 0.8;
  let baseScore = Math.round(keywordRatio * 75);

  // Bonus for strong profile signals
  if (studentSkills.length >= 6) baseScore += 10;
  else if (studentSkills.length >= 3) baseScore += 5;

  if (extraContext?.cgpa && extraContext?.minCgpa && extraContext.cgpa >= extraContext.minCgpa) {
    baseScore += 10;
  } else {
    baseScore += 5;
  }

  // Ensure score stays bounded [20, 98]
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

  suggestions.push(`Ensure your resume PDF details hands-on projects directly utilizing ${matchedKeywords.slice(0, 3).join(", ") || "core technologies"}.`);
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
    matchedKeywords: matchedKeywords.slice(0, 12),
    missingKeywords: missingKeywords.slice(0, 10),
    allExtractedJdKeywords: jdKeywords.slice(0, 20),
    suggestions: suggestions.slice(0, 4),
  };
}
