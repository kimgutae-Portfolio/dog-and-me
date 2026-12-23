export const heroes = {
  explorer: {
    image: "/works/nico.jpg", tint: "#ebf2e6", ink: "#325c4b",
    ja: {
      title: "よりみち探検家",
      lines: ["いつもの角をひとつ曲がれば、", "そこはもう、知らない国。"],
      detail: "初めての道に出ると、足どりが軽くなる子。ときどき振り向くのは、見つけたものをあなたにも見せたいからかもしれません。",
      scene: "散歩の途中、振り返ってあなたを待つ一枚。",
    },
    en: {
      title: "The Little Explorer",
      lines: ["One turn down a side street", "and a whole new world begins."],
      detail: "Your dog picks up the pace on unfamiliar paths. That little look back might be an invitation to come and see what they’ve found.",
      scene: "A glance back at you halfway down a new trail.",
    },
  },
  detective: {
    image: "/works/Dfq3Ws3i1yI.jpg", tint: "#e5eff9", ink: "#264f7c",
    ja: {
      title: "窓辺の名探偵",
      lines: ["雨音にまじって聞こえたのは、", "世界でいちばん好きな足音。"],
      detail: "小さな物音にも、片耳だけぴくり。いつものお散歩道に増えた植木鉢も、あなたより先に気づいていそうです。",
      scene: "窓の向こうに何かを見つけて、耳をすませる横顔。",
    },
    en: {
      title: "The Window Detective",
      lines: ["Two ears pick out familiar footsteps", "in the patter of the rain."],
      detail: "One ear twitches at the faintest sound. Your dog probably spotted the new flowerpot on your usual walk long before you did.",
      scene: "A profile by the window, ears tilted toward a sound.",
    },
  },
  dreamer: {
    image: "/works/DeYhGaDiaQA.jpg", tint: "#f9eddf", ink: "#815333",
    ja: {
      title: "おひるね魔法使い",
      lines: ["隣にごろんと寝ころぶと、", "忙しい時計も、ひとやすみ。"],
      detail: "日なたと、あなたの隣。家じゅうでいちばん心地いい場所を知っている子です。寝息を聞くうちに、あなたの肩の力もすっと抜けていきます。",
      scene: "いつもの毛布から、前足だけがはみ出した寝姿。",
    },
    en: {
      title: "The Nap Wizard",
      lines: ["One little sigh beside you", "and even the clock takes a nap."],
      detail: "Your dog knows the two coziest spots in the house. One is in the sunshine. The other is right beside you, where a sleepy sigh helps you unwind too.",
      scene: "Two paws poking out from under a favorite blanket.",
    },
  },
  sunshine: {
    image: "/film/moka/04-storybook-autumn.webp", tint: "#fff3cf", ink: "#815118",
    ja: {
      title: "しっぽの応援団長",
      lines: ["ただいま、の「た」を聞く前に、", "しっぽのパレードが始まった。"],
      detail: "あなたと目が合うだけで、しっぽが大忙し。しょんぼりした日にも、おもちゃをひとつ持ってきて、ふたりの遊びに誘ってくれる子です。",
      scene: "お気に入りのおもちゃをくわえて、駆け寄ってくる瞬間。",
    },
    en: {
      title: "The Wagging Cheerleader",
      lines: ["Before you can say “I’m home,”", "the welcome parade begins."],
      detail: "A glance from you is enough to set that tail in motion. Even on your hardest day, a toy lands at your feet and suddenly it’s time to play.",
      scene: "A dash toward you with a favorite toy in their mouth.",
    },
  },
} as const;

export type Hero = keyof typeof heroes;
type Question = {
  picture: string;
  ja: string;
  en: string;
  options: [Hero, string, string][];
};

export const questions: Question[] = [
  {
    picture: "02-storybook-train",
    ja: "初めての場所に着いたら？",
    en: "You arrive somewhere new. What does your dog do first?",
    options: [
      ["explorer", "先頭に立って、ぐんぐん進む", "Takes the lead to explore"],
      ["detective", "立ち止まって、鼻をくんくん", "Stops to sniff the air"],
      ["dreamer", "私の足もとで、ひとまずひと休み", "Settles in at my feet"],
      ["sunshine", "出会う人みんなに、しっぽをふりふり", "Wags hello to everyone"],
    ],
  },
  {
    picture: "01-storybook-rain",
    ja: "雨でお散歩がおあずけ。どう過ごす？",
    en: "It’s too rainy for a walk. What’s the plan?",
    options: [
      ["dreamer", "毛布にもぐって二度寝", "Goes back to bed under a blanket"],
      ["sunshine", "おもちゃを私のひざにぽとん", "Drops a toy into my lap"],
      ["detective", "窓から通りをじっと観察", "Keeps watch from the window"],
      ["explorer", "ソファの下の宝探しを始める", "Hunts for treasure under the sofa"],
    ],
  },
  {
    picture: "03-storybook-bread",
    ja: "台所から、おいしそうな匂いがしたら？",
    en: "Something smells delicious in the kitchen…",
    options: [
      ["detective", "耳を立てて、袋の音を聞き分ける", "Listens for a familiar rustle"],
      ["explorer", "匂いのもとを探して台所を一周", "Follows the scent around the kitchen"],
      ["sunshine", "頼まれる前から、お手を披露", "Offers a paw without being asked"],
      ["dreamer", "寝たまま、鼻だけぴくぴく", "Just a nose twitch, still lying down"],
    ],
  },
  {
    picture: "04-storybook-autumn",
    ja: "風に吹かれて、落ち葉がひらり。",
    en: "A leaf dances past on the breeze. What happens next?",
    options: [
      ["sunshine", "ぴょんと跳ねて、私を遊びに誘う", "Bounces up to get me to play"],
      ["dreamer", "日なたでのんびり見送る", "Watches from a sunny spot"],
      ["explorer", "落ち葉を追いかけて走り出す", "Races off after it"],
      ["detective", "落ちた場所を念入りに調べる", "Inspects the landing spot"],
    ],
  },
  {
    picture: "05-storybook-lantern",
    ja: "おやすみ前、いつもの習慣は？",
    en: "What’s the last thing your dog does before bed?",
    options: [
      ["dreamer", "私にぴったりくっついて眠る", "Curls up close against me"],
      ["detective", "家族がみんないるか確かめる", "Checks everyone is home"],
      ["sunshine", "もう一回だけ！と遊びに誘う", "Asks for just one more game"],
      ["explorer", "家じゅうをぐるっとひと回り", "Makes one last trip around the house"],
    ],
  },
];

// For a 2–2–1 tie, use the first choice between the tied characters.
export function quizResult(answers: readonly Hero[]): Hero | null {
  if (answers.length !== questions.length) return null;
  const score = (hero: Hero) => answers.filter(answer => answer === hero).length;
  return answers.reduce((best, hero) => score(hero) > score(best) ? hero : best);
}
