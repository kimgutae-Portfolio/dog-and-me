import { DogQuiz } from "../../quiz/DogQuiz";

export const metadata = {
  title: "Which storybook character is your dog?",
  description: "Answer five playful questions about your dog and save a free watercolor character card with their name.",
  alternates: { canonical: "/en/quiz", languages: { ja: "/quiz", en: "/en/quiz" } },
};

export default function EnglishQuizPage() {
  return <DogQuiz locale="en" />;
}
