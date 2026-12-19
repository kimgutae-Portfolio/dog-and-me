export type VideoWork = {
  id: string;
  title: string;
  englishTitle?: string;
  description: string;
  videoSrc: string;
  posterSrc: string;
  instagramUrl?: string;
  durationSeconds?: number;
  width?: number;
  height?: number;
  publishedOn?: string;
};

const sources = [
  {
    id: "nico", englishTitle: "Five memories with Nico", title: "ニコと私の五つの思い出", publishedOn: "2026-12-07",
    description: "お迎えの日、夏のひまわり、秋のキャンプ。ミニチュア・シュナウザーのニコと過ごした五つの思い出を描いたサンプル作品。",
    durationSeconds: 38.8,
  },
  {
    id: "DgHES2JiK8S", englishTitle: "Five memories with Komugi", title: "こむぎと、五つの記憶", publishedOn: "2026-11-24",
    description: "桜の公園、海、誕生日。いつもの日々をつないだ五つの記憶。",
    instagramUrl: "https://www.instagram.com/reels/DgHES2JiK8S/",
  },
  {
    id: "Dfq3Ws3i1yI", englishTitle: "Five memories with Mugi", title: "むぎと、五つの記憶", publishedOn: "2026-11-13",
    description: "雨の日の窓辺から、晴れ間の散歩へ。むぎの穏やかな一日。",
    instagramUrl: "https://www.instagram.com/p/Dfq3Ws3i1yI/",
  },
  {
    id: "DfPU0G9C65k", englishTitle: "Five memories with Posong", title: "ポソンイと、五つの記憶", publishedOn: "2026-11-02",
    description: "お姉ちゃんとのお出かけと家でのひと休み。重ねてきた時間を一冊に。",
    instagramUrl: "https://www.instagram.com/p/DfPU0G9C65k/",
  },
  {
    id: "De02TpMiV9M", englishTitle: "Five memories with Haru", title: "ハルと、五つの記憶", publishedOn: "2026-10-23",
    description: "桜の道、黄色いボール、窓辺の光。ハルと過ごした日々を振り返る物語。",
    instagramUrl: "https://www.instagram.com/p/De02TpMiV9M/",
  },
  {
    id: "DeYhGaDiaQA", englishTitle: "Five memories with Pocchan", title: "ポッちゃんと、五つの記憶", publishedOn: "2026-10-12",
    description: "初めての日、友だち、家族との旅行。これからも重ねたい思い出。",
    instagramUrl: "https://www.instagram.com/p/DeYhGaDiaQA/",
  },
  {
    id: "Dd-oi7dChlG", englishTitle: "Five memories with Lulu", title: "ルルと、五つの記憶", publishedOn: "2026-10-02",
    description: "箱根の旅、三歳のお祝い、ドッグラン。ルルと家族の五つの記憶。",
    instagramUrl: "https://www.instagram.com/p/Dd-oi7dChlG/",
  },
];

export const videoWorks: readonly VideoWork[] = sources.map((work) => ({
  durationSeconds: 38.915238,
  ...work,
  videoSrc: `/works/${work.id}.mp4`,
  posterSrc: `/works/${work.id}.jpg`,
  width: 1280,
  height: 720,
}));

export function formatWorkDuration(seconds: number) {
  const total = Math.max(0, Math.round(seconds));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}
