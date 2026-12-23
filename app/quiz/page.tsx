import { DogQuiz } from "./DogQuiz";

export const metadata = {
  title: "うちの子が絵本の主人公だったら？｜愛犬の性格診断",
  description: "いつものしぐさを思い浮かべて、5つの質問に答えるだけ。愛犬の名前を入れた水彩の診断カードを無料で保存できます。",
  alternates: { canonical: "/quiz", languages: { ja: "/quiz", en: "/en/quiz" } },
};

export default function QuizPage() {
  return <DogQuiz locale="ja" />;
}
