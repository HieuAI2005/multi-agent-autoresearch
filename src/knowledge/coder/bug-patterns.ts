/**
 * Bug Patterns — Coder Knowledge Base
 *
 * Common bug patterns for automated detection during code review.
 */

export interface BugPattern {
  id: string;
  category: "security" | "performance" | "reliability" | "correctness" | "style";
  severity: "critical" | "major" | "minor";
  pattern: string;           // display name
  regex: RegExp;
  issue: string;
  fix: string;
  languages?: string[] | null;  // null = all languages
}

export const BUG_PATTERNS: BugPattern[] = [
  // ─── Security ───────────────────────────────────────────────────────────────
  {
    id: "eval_usage",
    category: "security",
    severity: "critical",
    pattern: "eval() usage",
    regex: /\beval\s*\(/,
    issue: "Code injection via eval() — user input can execute arbitrary code",
    fix: "Use JSON.parse() for JSON, or refactor to avoid dynamic code execution",
    languages: null,
  },
  {
    id: "sql_injection",
    category: "security",
    severity: "critical",
    pattern: "SQL concatenation",
    regex: /['"]\s*(SELECT|INSERT|UPDATE|DELETE)\s*[^\n]*\+[^\n]*/i,
    issue: "SQL injection — concatenating user input into SQL query",
    fix: "Use parameterized queries / prepared statements",
  },
  {
    id: "innerHTML_assignment",
    category: "security",
    severity: "major",
    pattern: "innerHTML assignment",
    regex: /\.innerHTML\s*=/,
    issue: "Cross-Site Scripting (XSS) vulnerability — direct HTML injection",
    fix: "Use .textContent for plain text, or sanitize with DOMPurify before setting innerHTML",
    languages: ["javascript", "typescript"],
  },
  {
    id: "hardcoded_password",
    category: "security",
    severity: "major",
    pattern: "Hardcoded credentials",
    regex: /(password|passwd|pwd|secret|apikey|api_key)\s*[=:]\s*['"][^'"]+['"]/i,
    issue: "Hardcoded credentials — secrets should be in environment variables",
    fix: "Use process.env.SECRET_NAME or a secrets manager (AWS Secrets Manager, HashiCorp Vault)",
    languages: null,
  },
  {
    id: "weak_hash",
    category: "security",
    severity: "major",
    pattern: "Weak hash (MD5/SHA1 for passwords)",
    regex: /\b(md5|sha1)\s*\(|hashlib\.md5|hashlib\.sha1/i,
    issue: "MD5/SHA1 are broken for passwords — use bcrypt, scrypt, or Argon2",
    fix: "Use bcrypt.hash() or hashlib.pbkdf2_hmac() with sufficient iterations",
    languages: ["python", "javascript", "typescript"],
  },
  {
    id: "path_traversal",
    category: "security",
    severity: "major",
    pattern: "Path traversal risk",
    regex: /open\s*\(\s*(req|request|user|input).*\+/,
    issue: "Path traversal — user input concatenated into file path",
    fix: "Validate and sanitize paths, use os.path.realpath() to resolve",
    languages: ["python"],
  },
  {
    id: "yaml_load",
    category: "security",
    severity: "major",
    pattern: "yaml.load without Loader",
    regex: /yaml\.load\s*\([^,)]*\)(?!\s*,\s*Loader)/,
    issue: "YAML deserialization vulnerability — yaml.load can execute arbitrary code",
    fix: "Use yaml.safe_load() or yaml.load(data, Loader=yaml.SafeLoader)",
    languages: ["python"],
  },
  {
    id: "pickle_load",
    category: "security",
    severity: "critical",
    pattern: "pickle.load from untrusted source",
    regex: /pickle\.load\s*\(/,
    issue: "Pickle deserialization — unpickling untrusted data can execute arbitrary code",
    fix: "Use JSON or a safe serialization format; if pickle is needed, validate source",
    languages: ["python"],
  },

  // ─── Performance ───────────────────────────────────────────────────────────
  {
    id: "nested_loops",
    category: "performance",
    severity: "minor",
    pattern: "Nested loops over collections",
    regex: /for\s*\([^{]*\)\s*\{[^}]*for\s*\(/,
    issue: "Nested loops — potential O(n²) or worse complexity",
    fix: "Consider hash map, sorting, or more efficient algorithm",
    languages: null,
  },
  {
    id: "sequential_awaits_loop",
    category: "performance",
    severity: "major",
    pattern: "Sequential awaits in loop",
    regex: /for\s*\([^)]*\)\s*\{[^}]*\bawait\b[^}]*\bawait\b[^}]*\}/,
    issue: "Sequential awaits in loop — should use Promise.all() for parallel execution",
    fix: "Use Promise.all() or Promise.allSettled() to run requests in parallel",
    languages: ["javascript", "typescript"],
  },
  {
    id: "n_plus_one",
    category: "performance",
    severity: "major",
    pattern: "N+1 query pattern",
    regex: /for\s*\([^)]*\)\s*\{[^}]*(await.*query|SELECT|FROM)[^}]*\}/,
    issue: "N+1 query — running database query inside loop",
    fix: "Use batch query or JOIN to fetch all data at once",
    languages: null,
  },
  {
    id: "string_concat_loop",
    category: "performance",
    severity: "minor",
    pattern: "String concatenation in loop",
    regex: /\+=.*\n.*for\s*\(|for\s*\([^)]*\)[^{]*\{[^}]*\+=/,
    issue: "String concatenation in loop is O(n²) in some languages",
    fix: "Use list.append() + ''.join() in Python, or array + join() in JS",
    languages: ["python"],
  },

  // ─── Reliability ───────────────────────────────────────────────────────────
  {
    id: "empty_catch",
    category: "reliability",
    severity: "critical",
    pattern: "Empty catch block",
    regex: /catch\s*\([^)]*\)\s*\{\s*\}/,
    issue: "Empty catch — errors are silently swallowed",
    fix: "Log the error, or re-throw with context: catch(e) { throw new Error('context: '+e.message) }",
    languages: null,
  },
  {
    id: "broad_exception",
    category: "reliability",
    severity: "major",
    pattern: "Catching broad Exception",
    regex: /except\s*:\s*(?!.*(?:raise|log))|except\s+Exception\s*:/,
    issue: "Catching bare Exception or Exception — catches SystemExit, KeyboardInterrupt",
    fix: "Catch specific exceptions. Use except Exception only if re-raising others",
    languages: ["python"],
  },
  {
    id: "uncanceled_timer",
    category: "reliability",
    severity: "major",
    pattern: "setTimeout without clearTimeout",
    regex: /setTimeout\s*\([^)]*\)[^}]*clearTimeout/,
    issue: "Memory leak — timer created but might not be cleared",
    fix: "Store timer ID and call clearTimeout() in cleanup / use AbortController",
    languages: ["javascript", "typescript"],
  },
  {
    id: "floating_promise",
    category: "reliability",
    severity: "minor",
    pattern: "Floating promise (unhandled async)",
    regex: /\bawait\s+[a-z][a-zA-Z]+\s*\(/,
    issue: "Promise created but result not awaited — might silently fail",
    fix: "Add await, or explicitly handle: .catch(console.error)",
    languages: ["javascript", "typescript"],
  },
  {
    id: "no_timeout_fetch",
    category: "reliability",
    severity: "minor",
    pattern: "fetch without timeout",
    regex: /fetch\s*\([^)]*\)(?!\s*.*timeout)/,
    issue: "fetch() without timeout can hang indefinitely on network issues",
    fix: "Use AbortSignal.timeout() or setTimeout + AbortController",
    languages: ["javascript", "typescript"],
  },

  // ─── Correctness ───────────────────────────────────────────────────────────
  {
    id: "todo_fixme",
    category: "correctness",
    severity: "minor",
    pattern: "TODO/FIXME in code",
    regex: /(TODO|FIXME|HACK|XXX|NOTE):/,
    issue: "TODO/FIXME comment found — unresolved issue in code",
    fix: "Resolve the TODO or create a tracked issue",
    languages: null,
  },
  {
    id: "hardcoded_magic_number",
    category: "correctness",
    severity: "minor",
    pattern: "Magic numbers",
    regex: /(?<![a-zA-Z_])(?<!\.)(\d{2,})\b(?!\s*[/*%])/,
    issue: "Magic number — unclear what this number represents",
    fix: "Extract to named constant with descriptive name",
    languages: null,
  },
  {
    id: "compare_to_none",
    category: "correctness",
    severity: "major",
    pattern: "Using == instead of is for None",
    regex: /==\s*(None|null)/,
    issue: "Use 'is None' for None comparison — '==' works but 'is' is more idiomatic and correct",
    fix: "Replace '== None' with 'is None'",
    languages: ["python"],
  },
];

/**
 * Scan code for bug patterns
 */
export function scanForBugPatterns(
  code: string,
  language?: string,
): BugPattern[] {
  const results: BugPattern[] = [];
  for (const pattern of BUG_PATTERNS) {
    if (language && pattern.languages !== null && !pattern.languages?.includes(language)) continue;
    if (pattern.regex.test(code)) {
      results.push(pattern);
    }
  }
  return results;
}

/**
 * Get patterns by category
 */
export function getPatternsByCategory(category: BugPattern["category"]): BugPattern[] {
  return BUG_PATTERNS.filter((p) => p.category === category);
}

/**
 * Get patterns by severity
 */
export function getPatternsBySeverity(severity: BugPattern["severity"]): BugPattern[] {
  return BUG_PATTERNS.filter((p) => p.severity === severity);
}
