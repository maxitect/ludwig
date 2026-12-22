import type { Metadata } from "next";
import Link from "next/link";
import { Credit } from "@/components/brand";
import { ProsePage, ProseSection, proseLink } from "@/components/shell/prose-page";
import { fanSiteDescription } from "@/config/site";

const title = "What is a Ludwig puzzle?";

export const metadata: Metadata = {
  title,
  description: fanSiteDescription(
    "The puzzles in Ludwig: reverse chess, the gear puzzle and cryptic crosswords, where to play free, and whether there is a puzzle book.",
  ),
  alternates: { canonical: "/ludwig-puzzles" },
};

type Part = string | { href: string; text: string };

const questions: { question: string; answer: Part[] }[] = [
  {
    question: title,
    answer: [
      "In the BBC drama Ludwig, John Taylor is a puzzle maker who publishes under the name Ludwig. A Ludwig puzzle, then, is one from the show: reverse chess, the gear puzzle and the cryptic crosswords are the ones to know.",
    ],
  },
  {
    question: "What is reverse chess?",
    answer: [
      "You are shown a chess position in the middle of a game. Instead of finding the next move, you work out the move or moves that led there. It appears in series one, episode four. Play it in ",
      { href: "/reverse-chess", text: "Reverse Chess" },
      ".",
    ],
  },
  {
    question: "What is the gear puzzle?",
    answer: [
      "From series two, episode two: the dancers at a cèilidh, drawn as gears that turn and move in and out. On this site, you find the moment when every dancer but one looks away from the victim, and name the one who doesn’t. Try ",
      { href: "/gears", text: "the Gear Puzzle" },
      ".",
    ],
  },
  {
    question: "What about the cryptic crosswords?",
    answer: [
      "The first episode opens with one. Most clues give the answer twice, as a definition and as wordplay. The show’s puzzle consultant, Alan Connor, has also made Ludwig puzzles for the Guardian. The ",
      { href: "/puzzles/crossword", text: "crosswords here" },
      ", cryptic and quick, are this site’s own, not the show’s or the Guardian’s.",
    ],
  },
  {
    question: "Where can I play Ludwig puzzles free?",
    answer: [
      "Here, without an account. This is an unofficial fan site, not made or endorsed by the BBC, and its puzzles are its own, based on the kinds in the show. Beyond reverse chess and the gear puzzle, ",
      { href: "/puzzles", text: "the Collection" },
      " has word, logic, spatial and cipher puzzles. There is also a ",
      { href: "/snowed-in", text: "Christmas mystery in seven puzzles" },
      ".",
    ],
  },
  {
    question: "Is there a Ludwig puzzle book?",
    answer: [
      "As of December 2026 I have not found an official one. The Ludwig books in the programme are part of its story. Alan Connor has a puzzle book of his own, ",
      {
        href: "https://www.penguin.co.uk/books/488015/passcode-by-connor-alan/9780241870990",
        text: "Passcode",
      },
      ", which its publisher does not present as a Ludwig book. This site is not a book either, though you can ",
      { href: "/print", text: "print this week’s puzzles" },
      ".",
    ],
  },
];

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: questions.map(({ question, answer }) => ({
    "@type": "Question",
    name: question,
    acceptedAnswer: {
      "@type": "Answer",
      text: answer.map((part) => (typeof part === "string" ? part : part.text)).join(""),
    },
  })),
};

export default function LudwigPuzzlesPage() {
  return (
    <ProsePage>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <Credit level={1} top="Questions about" bottom="Ludwig puzzles" />
      {questions.map(({ question, answer }) => (
        <ProseSection key={question} title={question}>
          <p>
            {answer.map((part) =>
              typeof part === "string" ? (
                part
              ) : (
                <Link key={part.href} href={part.href} prefetch={false} className={proseLink}>
                  {part.text}
                </Link>
              ),
            )}
          </p>
        </ProseSection>
      ))}
    </ProsePage>
  );
}
