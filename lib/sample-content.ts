export const FORMAT_EXAMPLE = `ephemeral - lasting for a very short time
ubiquitous - present or found everywhere
pragmatic - dealing with things sensibly and realistically
eloquent - fluent and persuasive in speaking or writing
resilient - able to recover quickly from difficulties
meticulous - showing great attention to detail
ambiguous - open to more than one interpretation
tenacious - holding firmly to something; persistent`;

export const AI_PROMPT = `Convert my study material below into flashcard format.

Rules:
- Output plain text only, no markdown, no numbering, no bullets, no extra commentary
- One flashcard per line
- Format each line exactly as: term - definition
- Keep terms short and definitions concise (one sentence max)
- If a term's definition contains a dash, rephrase it to avoid the dash

Here is my material:
[PASTE YOUR NOTES HERE]`;

export const DEMO_CARDS = [
  { term: "ephemeral", definition: "lasting for a very short time" },
  { term: "ubiquitous", definition: "present or found everywhere" },
  { term: "tenacious", definition: "holding firmly; persistent" },
  { term: "eloquent", definition: "fluent and persuasive in speaking" },
];
