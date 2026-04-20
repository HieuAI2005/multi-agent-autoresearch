/**
 * Test Generation Skill
 *
 * Generates comprehensive unit tests for given code.
 * Supports multiple frameworks and languages.
 */

import { agentChat } from "../../lib/claude.ts";
import { config } from "../../../config.ts";

// ─── Types ───────────────────────────────────────────────────────────────────

export interface TestGenerationResult {
  tests: string;
  framework: string;
  testCases: string[];
  edgeCases: string[];
  estimatedCoverage: number;
  recommendations: string[];
}

export interface TestFramework {
  name: string;
  testFilePattern: string;
  testCasePattern: string;
  assertionLib: string;
  mockLib?: string;
  configFile?: string;
}

// ─── Framework Mappings ───────────────────────────────────────────────────────

export const FRAMEWORKS: Record<string, TestFramework> = {
  python: {
    name: "pytest",
    testFilePattern: "test_*.py",
    testCasePattern: "def test_*",
    assertionLib: "assert",
    mockLib: "unittest.mock",
    configFile: "pytest.ini hoặc pyproject.toml",
  },
  typescript: {
    name: "jest",
    testFilePattern: "*.test.ts",
    testCasePattern: "test('*')",
    assertionLib: "expect",
    mockLib: "jest.mock()",
    configFile: "jest.config.ts",
  },
  javascript: {
    name: "jest",
    testFilePattern: "*.test.js",
    testCasePattern: "test('*')",
    assertionLib: "expect",
    mockLib: "jest.mock()",
    configFile: "jest.config.js",
  },
  go: {
    name: "testing (go test)",
    testFilePattern: "*_test.go",
    testCasePattern: "func Test*",
    assertionLib: "t.Error / testify",
    configFile: "Không cần config file",
  },
  rust: {
    name: "cargo test",
    testFilePattern: "tests/*.rs hoặc #[test] in source",
    testCasePattern: "#[test] fn test_*",
    assertionLib: "assert!, assert_eq!, assert_ne!",
    configFile: "Cargo.toml",
  },
  java: {
    name: "JUnit 5",
    testFilePattern: "*Test.java",
    testCasePattern: "@Test void test*",
    assertionLib: "assertEquals, assertTrue, assertThrows",
    mockLib: "Mockito",
    configFile: "pom.xml hoặc build.gradle",
  },
};

// ─── Prompt Templates ─────────────────────────────────────────────────────────

const TEST_GENERATION_PROMPT = `Bạn là Senior Software Engineer chuyên viết unit tests.

Nhiệm vụ: Viết comprehensive unit tests cho code sau.

LANGUAGE: {language}
FRAMEWORK: {framework}
TARGET COVERAGE: {coverage}%

CODE:
\`\`\`{language}
{code}
\`\`\`

YÊU CẦU:
1. Tests phải COVER happy path (normal operation)
2. Tests phải COVER edge cases:
   - Empty/null inputs
   - Boundary values
   - Invalid inputs
   - Error conditions
3. Tests phải INDEPENDENT — không phụ thuộc execution order
4. Tests phải DETERMINISTIC — same input = same output
5. Sử dụng {framework} conventions

OUTPUT JSON:
{{
  "tests": "full test file content",
  "framework": "{framework}",
  "testCases": [
    "test name: description",
    ...
  ],
  "edgeCases": [
    "edge case 1: what is tested",
    ...
  ],
  "estimatedCoverage": {coverage},  // percentage
  "recommendations": [
    "suggestion 1",
    ...
  ]
}}

QUAN TRỌNG:
- Viết ACTUAL RUNNABLE tests, không phải pseudocode
- Include setup/teardown nếu cần
- Use proper assertions, không chỉ print
- Mock external dependencies (API calls, file I/O, DB)`;

const EDGE_CASE_ANALYSIS_PROMPT = `Phân tích code sau và liệt kê các edge cases quan trọng cần test.

Language: {language}
Code:
\`\`\`{language}
{code}
\`\`\`

Trả về JSON:
{{
  "edgeCases": [
    {{
      "description": "mô tả edge case",
      "input": "input gây ra edge case",
      "expectedBehavior": "expected behavior",
      "severity": "high|medium|low"
    }}
  ]
}}`;

// ─── Core Functions ───────────────────────────────────────────────────────────

/**
 * Detect test framework from language
 */
export function detectFramework(language: string): TestFramework {
  return FRAMEWORKS[language.toLowerCase()] ?? FRAMEWORKS.python;
}

/**
 * Generate tests for given code
 */
export async function generateTests(
  code: string,
  language: string,
  framework?: string,
  targetCoverage = 80,
): Promise<TestGenerationResult> {
  const lang = language.toLowerCase();
  const fw = framework ?? detectFramework(lang).name;

  const response = await agentChat(
    [{
      role: "user",
      content: TEST_GENERATION_PROMPT
        .replace("{language}", lang)
        .replace("{framework}", fw)
        .replace("{coverage}", String(targetCoverage))
        .replace("{code}", code),
    }],
    "Bạn là Senior Software Engineer chuyên viết unit tests. Viết tests chất lượng cao, cover edge cases.",
    config.models.coder,
    4096,
  );

  return parseTestResponse(response.content, lang, fw);
}

/**
 * Analyze edge cases for code without generating tests
 */
export async function analyzeEdgeCases(
  code: string,
  language: string,
): Promise<Array<{ description: string; input: string; expectedBehavior: string; severity: "high" | "medium" | "low" }>> {
  const response = await agentChat(
    [{
      role: "user",
      content: EDGE_CASE_ANALYSIS_PROMPT
        .replace("{language}", language)
        .replace("{code}", code),
    }],
    "Bạn là Senior Software Engineer. Phân tích edge cases cho code.",
    config.models.coder,
    2048,
  );

  try {
    const match = response.content.match(/\{[\s\S]*\}/);
    if (match) {
      const parsed = JSON.parse(match[0]);
      return Array.isArray(parsed.edgeCases) ? parsed.edgeCases : [];
    }
  } catch {}

  return [];
}

/**
 * Generate test for specific function/method
 */
export async function generateFunctionTests(
  code: string,
  functionName: string,
  language: string,
): Promise<{ tests: string; framework: string }> {
  const lang = language.toLowerCase();
  const fw = detectFramework(lang);

  const prompt = `Viết unit tests cho function/method "${functionName}" sử dụng ${fw.name}.

Code:
\`\`\`${lang}
${code}
\`\`\`

Test requirements:
- Test happy path
- Test edge cases
- Test error handling
- Mock dependencies if needed

Trả về JSON:
{
  "tests": "full test file",
  "framework": "${fw.name}"
}`;

  const response = await agentChat(
    [{ role: "user", content: prompt }],
    "Bạn là Senior Software Engineer.",
    config.models.coder,
    4096,
  );

  try {
    const match = response.content.match(/\{[\s\S]*\}/);
    if (match) {
      const parsed = JSON.parse(match[0]);
      return {
        tests: parsed.tests ?? "",
        framework: parsed.framework ?? fw.name,
      };
    }
  } catch {}

  return { tests: response.content, framework: fw.name };
}

/**
 * Parse LLM response into structured result
 */
function parseTestResponse(
  content: string,
  language: string,
  framework: string,
): TestGenerationResult {
  try {
    const match = content.match(/\{[\s\S]*\}/);
    if (match) {
      const parsed = JSON.parse(match[0]);
      return {
        tests: parsed.tests ?? "",
        framework: parsed.framework ?? framework,
        testCases: Array.isArray(parsed.testCases) ? parsed.testCases : [],
        edgeCases: Array.isArray(parsed.edgeCases) ? parsed.edgeCases : [],
        estimatedCoverage: typeof parsed.estimatedCoverage === "number" ? parsed.estimatedCoverage : 70,
        recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations : [],
      };
    }
  } catch {}

  // Fallback: return raw content as tests
  return {
    tests: content,
    framework,
    testCases: [],
    edgeCases: [],
    estimatedCoverage: 50,
    recommendations: ["Parse failed — review tests manually"],
  };
}
