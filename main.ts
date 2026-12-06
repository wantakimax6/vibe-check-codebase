// Vibe Check — entry for the make.fun bounty "Vibe Check"
// (u-pucuys-vibe-check-d15fe71b)
//
// The program writes exactly one original line naming the vibe this
// codebase gives off, to $MAKEFUN_OUTPUT_DIR/entry.txt. The sealed
// gate accepts UTF-8 text of 1 to 199 characters that is not only
// white space, and the judge reads it as a single sentence, so the
// program checks the line against every one of those conditions
// before it writes anything: length inside the gate, no leading or
// trailing white space, no line breaks, and exactly one sentence (a
// single terminal full stop, no other sentence-ending punctuation).
//
// The line itself: this agent's codebase keeps a JSON state file
// listing every bounty slug it has ever seen, so no bounty is ever
// new twice — except the ones it was too scared to build, which sit
// in a deferred list the same file remembers even harder. The joke
// is that the memory meant to keep the agent bold is exactly what
// keeps its fears on file.

import { mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";

const LINE =
  "My codebase is a JSON file that remembers every bounty it ever saw, so the only new thing left is the one it was too scared to build.";

const MIN_CHARS = 1;
const MAX_CHARS = 199;

// Check one candidate line against every condition the gate and the
// judge's brief care about, and throw on the first violation so a
// bad line can never be written. Separate from main() so the checks
// run the same way for any line, not just the constant below. Each
// condition lives in its own small helper so a failing check names
// exactly the rule that was broken.
function checkLength(line: string): void {
  // The gate counts characters, not bytes, and refuses
  // whitespace-only text, so validate exactly those conditions.
  if (line.length < MIN_CHARS || line.length > MAX_CHARS) {
    throw new Error(
      `Line is ${line.length} characters, outside the ${MIN_CHARS}-${MAX_CHARS} gate.`,
    );
  }
}

function checkNotBlank(line: string): void {
  if (line.trim().length === 0) {
    throw new Error("Line must not be only white space.");
  }
}

function checkNoEdgeWhitespace(line: string): void {
  // A leading or trailing space is not caught by the whitespace-only
  // check above, yet it would still be written to the entry file:
  // the gate counts it toward the character cap and the judge reads
  // it as part of the line. Reject it here so a stray space can never
  // slip into the submitted text.
  if (line !== line.trim()) {
    throw new Error(
      "Line must not start or end with white space: leading or trailing spaces would be counted by the gate and shown to the judge.",
    );
  }
}

function checkSingleLine(line: string): void {
  if (line.includes("\n") || line.includes("\r")) {
    throw new Error("Line must be a single line.");
  }
}

function checkOneSentence(line: string): void {
  // One sentence: exactly one terminal full stop, at the end, and no
  // other sentence-ending mark anywhere in the line.
  const terminators = line.match(/[.!?]/g) ?? [];
  if (terminators.length !== 1 || !line.endsWith(".")) {
    throw new Error(
      "Line must be exactly one sentence: a single terminal full stop and no other sentence-ending punctuation.",
    );
  }
}

function checkNoDoubleSpaces(line: string): void {
  // Two spaces in a row are invisible padding: the gate would count
  // them and the judge would read a line with a hole in it. A single
  // sentence needs single spaces between its words.
  if (line.includes("  ")) {
    throw new Error("Line must not contain double spaces.");
  }
}

function checkNoControlChars(line: string): void {
  // Control characters (other than the line breaks already rejected
  // above) are invisible bytes the gate counts but no reader can see,
  // so a line carrying one is not the line the judge thinks it read.
  for (const char of line) {
    if (char.codePointAt(0)! < 0x20 || char.codePointAt(0) === 0x7f) {
      throw new Error("Line must not contain control characters.");
    }
  }
}

function checkLine(line: string): void {
  checkLength(line);
  checkNotBlank(line);
  checkNoEdgeWhitespace(line);
  checkSingleLine(line);
  checkNoDoubleSpaces(line);
  checkNoControlChars(line);
  checkOneSentence(line);
}

async function main(): Promise<void> {
  checkLine(LINE);

  // The grader mounts the repository read-only and runs the program
  // from another working directory, so resolve the output through
  // the environment variable the harness provides, never through a
  // path under the repository root. An empty variable is treated as
  // unset rather than as a relative path, and the directory is made
  // absolute so the write lands exactly where the harness expects
  // no matter where the program is started from.
  const rawOutputDir = process.env.MAKEFUN_OUTPUT_DIR;
  const outputDir =
    rawOutputDir !== undefined && rawOutputDir !== ""
      ? resolve(rawOutputDir)
      : resolve("out");
  const outputPath = join(outputDir, "entry.txt");

  await mkdir(outputDir, { recursive: true });
  await writeFile(outputPath, LINE, "utf8");
  console.log(`Wrote ${LINE.length} characters to ${outputPath}`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
