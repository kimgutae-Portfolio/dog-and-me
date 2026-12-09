"use client";

import Link from "next/link";
import chatStyles from "./AdminChat.module.css";
import { ClipZoomEditor, DEFAULT_ZOOM, type ClipZoom } from "./ClipZoomEditor";
import {
  ChangeEvent,
  FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../components/AuthProvider";
import { getSupabaseBrowserClient } from "../lib/supabase/client";
import { uploadMessageAttachment } from "../lib/supabase/uploads";
import { hasCurrentConsent } from "../lib/consent";
import { APPLICATIONS_OPEN, DEFAULT_SITE_ORIGIN } from "../lib/site";
import { getMemoryPlan, formatYen } from "../lib/pricing";
import { AdminPushCenter } from "./AdminPushCenter";
import type {
  FilmConcept,
  LineStickerDelivery,
  LineStickerStatus,
  MemoryOrder,
  OrderAsset,
  OrderMemory,
  OrderMessage,
  PhotoAnalysisStatus,
  Profile,
  RenderProgressEvent,
  RevisionRequest,
  SecurityEvent,
} from "../lib/supabase/types";
import {
  getProductionFields,
  ORDER_STATUS_LABELS,
  SECURITY_EVENT_LABELS,
  type OrderStatus,
} from "../lib/supabase/types";

type ConceptDraft = {
  title: string;
  tone: string;
  summary: string;
  storyScenes: Record<string, string>;
};
type VideoMode = "review" | "final";
type AttentionCount = { messages: number; revisions: number };

const emptyConcept: ConceptDraft = {
  title: "",
  tone: "",
  summary: "",
  storyScenes: {},
};

type ConceptJsonRecord = Record<string, unknown>;

function asRecord(value: unknown): ConceptJsonRecord | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as ConceptJsonRecord)
    : null;
}

function asText(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function normalizedText(value: string) {
  return value.toLocaleLowerCase().replace(/[\s「」『』。、・:：!?！？]/g, "");
}

function readImageDimensions(file: File) {
  return new Promise<{ width: number; height: number }>((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      const dimensions = {
        width: image.naturalWidth,
        height: image.naturalHeight,
      };
      URL.revokeObjectURL(objectUrl);
      resolve(dimensions);
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("image_dimensions_unavailable"));
    };
    image.src = objectUrl;
  });
}

function sceneCandidates(value: ConceptJsonRecord) {
  const candidates = [value.story_scenes, value.storyScenes, value.scenes, value.stories];
  return candidates.find((item) => Array.isArray(item)) as unknown[] | undefined;
}

function conceptCandidate(root: ConceptJsonRecord, slot: "A" | "B"): ConceptJsonRecord | null {
  const lower = slot.toLowerCase();
  const direct = root[`concept_${lower}`] ?? root[`concept${slot}`];
  const directRecord = asRecord(direct);
  if (directRecord) return directRecord;
  const concepts = root.concepts;
  if (Array.isArray(concepts)) {
    return asRecord(
      concepts.find((item) => {
        const record = asRecord(item);
        return asText(record?.slot).toUpperCase() === slot;
      }),
    );
  }
  if (asRecord(concepts)) {
    const record = concepts as ConceptJsonRecord;
    return asRecord(record[slot] ?? record[lower] ?? record[`concept_${lower}`]);
  }
  return null;
}

function conceptFromJson(value: unknown, memories: OrderMemory[], slot: "A" | "B") {
  const root = asRecord(value);
  if (!root) throw new Error("JSONのルートはオブジェクトにしてください。");
  const candidate = conceptCandidate(root, slot);
  if (!candidate) throw new Error(`構成案${slot}が見つかりません。concept_${slot.toLowerCase()}を確認してください。`);
  const title = asText(candidate.title ?? candidate.name);
  const tone = asText(candidate.tone ?? candidate.style);
  const summary = asText(candidate.summary ?? candidate.overview ?? candidate.outline);
  if (!title || !summary) throw new Error(`構成案${slot}のタイトルと概要が必要です。`);
  const scenes = sceneCandidates(candidate) ?? [];
  const storyScenes: Record<string, string> = {};
  memories.forEach((memory, index) => {
    const matchingScene = scenes
      .map(asRecord)
      .filter(Boolean)
      .find((scene) => {
        const number = Number(scene?.story_number ?? scene?.storyNumber ?? scene?.memory_number ?? scene?.number);
        const sceneTitle = asText(scene?.story_title ?? scene?.storyTitle ?? scene?.memory_title ?? scene?.title);
        return number === memory.sort_order || number === memory.sort_order + 1 ||
          (sceneTitle && normalizedText(sceneTitle) === normalizedText(memory.title));
      }) ?? asRecord(scenes[index]);
    const text = asText(
      matchingScene?.text ??
        matchingScene?.scene_text ??
        matchingScene?.story_text ??
        matchingScene?.description ??
        matchingScene?.scene,
    );
    if (!text) throw new Error(`構成案${slot}の物語${index + 1}の文章が見つかりません。`);
    storyScenes[memory.id] = text;
  });
  return { title, tone, summary, storyScenes } satisfies ConceptDraft;
}

function parseConceptJson(value: unknown, memories: OrderMemory[]) {
  if (memories.length !== 5) throw new Error("先に5つの物語を読み込んでください。");
  return {
    a: conceptFromJson(value, memories, "A"),
    b: conceptFromJson(value, memories, "B"),
  };
}
const STORYBOOK_STYLE_PROFILE = {
  id: "storybook_watercolor_v1",
  dog_treatment:
    "soft painted dog with natural proportions, restrained watercolor and gouache texture",
  background_treatment:
    "rich illustrated environment with visible paper texture and clear story-specific atmosphere",
  transition_treatment:
    "direct curved page turn from one approved story page to the next; no bridge background",
  avoid: [
    "photorealistic dog",
    "oversized anime eyes",
    "tear stains or invented coat markings",
    "film blur",
    "film grain",
    "heavy vignette",
    "letterbox",
    "embedded text",
  ],
} as const;
const MEMORY_STORYBOOK_PRODUCTION_PROTOCOL = {
  id: "MEMORY STORYBOOK PRODUCTION",
  version: "3.1",
  prompt_filename: "MEMORY_STORYBOOK_PRODUCTION_v3_1.txt",
  source_photo_policy:
    "Use only the one administrator-selected primary customer photo for each story as its identity-locked reference in the original aspect ratio. Preserve the same dog's face, proportions, coat, tail, and visible accessories except the leash. Keep the collar, but remove the entire leash, including its handle, lead rope or strap, and leash attachment clip. Naturally reconstruct the revealed fur or existing background without adding objects or changing the dog's pose or proportions. This leash-removal rule overrides accessory preservation and source descriptions. Never add unselected photos, pad, blur, crop, or send the raw photo directly to the video generation tool.",
  page_image_policy:
    "Keep the dog as faithful as possible to the primary reference while recomposing the scene into a new 16:9 watercolor-and-gouache storybook page. Remove every person completely and reconstruct the vacated area as a simple, natural continuation of the existing environment without adding replacement objects.",
  story_pages: {
    count: 5,
    model: "video_generation_ai",
    duration_seconds: 5,
    duration_rule:
      "Every story is produced as one continuous 5-second clip. No story selection or extended clip is used.",
  },
  transition_video_count: 0,
  transition_page_count: 0,
} as const;
const CONCEPT_PROPOSAL_PROMPT = `WAN MEMORY STORY CONCEPT PROPOSAL v1.0

첨부한 order.json과 stories/01~05에 각각 한 장씩 들어 있는 관리자가 선택한 메인 사진만 읽고 고객에게 제시할 구성안 A와 B를 작성해줘.

규칙
- 아직 그림, 이미지 생성 프롬프트, 영상 생성 프롬프트를 만들지 않는다.
- 고객이 제공한 5개 이야기를 모두 포함한다.
- 각 이야기의 메인 사진 1장만 참고하고, 미선택 사진이나 다른 이야기의 사진을 보조 자료로 추론하지 않는다.
- 고객이 제공하지 않은 사람, 장소, 사건, 감정을 사실처럼 추가하지 않는다.
- A안과 B안은 연결 방식과 감정의 흐름이 분명히 달라야 한다.
- 움직이는 수채·과슈 그림책을 전제로 한다.
- 고객에게 보여줄 내용은 자연스러운 일본어로 작성한다.
- JSON 외의 설명을 작성하지 않는다.

반환 형식
{
  "concept_a": {"title":"","tone":"","summary":"","story_scenes":[{"story_number":1,"story_title":"","text":""},{"story_number":2,"story_title":"","text":""},{"story_number":3,"story_title":"","text":""},{"story_number":4,"story_title":"","text":""},{"story_number":5,"story_title":"","text":""}]},
  "concept_b": {"title":"","tone":"","summary":"","story_scenes":[{"story_number":1,"story_title":"","text":""},{"story_number":2,"story_title":"","text":""},{"story_number":3,"story_title":"","text":""},{"story_number":4,"story_title":"","text":""},{"story_number":5,"story_title":"","text":""}]}
}`;

const STORYBOOK_IMAGE_PROMPT = `WAN MEMORY STORYBOOK PAGE PRODUCTION v2.1

첨부 자료
- order.json
- stories/01~05의 관리자가 선택한 메인 사진 각 1장
- style_reference.png: 모든 페이지에 공통으로 적용할 화풍 기준 이미지

첨부한 order.json의 selected_concept와 stories/01~05의 메인 사진을 읽고, 고객 확인용 그림책 페이지를 실제로 제작해줘.

style_reference.png는 화풍만 참고한다.
style_reference.png에 등장하는 강아지, 체형, 포즈, 목줄, 벚꽃, 꽃잎, 강, 산책로, 계절, 장소, 사물, 사건은 어떤 이야기에도 가져오지 않는다.

진행 방법
- 이야기 01부터 05까지 반드시 한 번에 한 이야기씩 순서대로 처리한다.
- 각 이야기에는 관리자가 선택한 primary 사진 1장만 첨부된다.
- 해당 primary 사진만 강아지 정체성, 신체 비율, 액세서리, 중심 행동, 장소와 구도의 기준으로 사용한다.
- 다른 이야기의 사진이나 고객이 올린 미선택 사진을 참고하거나 특징을 섞지 않는다.
- style_reference.png는 색감, 수채 표현, 선묘, 종이 질감, 배경 묘사 방식에만 사용한다.
- 각 이야기마다 원본 사진을 직접 변형한 이미지가 아닌 새로운 16:9 그림책 페이지 이미지 1장을 제작한다.
- 원본 사진의 종횡비는 그대로 읽고, 크롭·패딩·블러 확장 없이 새로운 16:9 장면으로 재구성한다.
- 이번 단계에서는 영상 생성 프롬프트를 작성하지 않는다.

입력 이미지 역할
- Image 1: primary reference
  - 강아지 정체성, 체형, 액세서리, 행동, 장면 구성의 최우선 기준
- style_reference.png: style-only reference
  - 화풍만 참고하고 내용이나 강아지 외형은 절대 복사하지 않음

강아지 정체성 규칙
- 사람이나 배경을 제거·재구성하는 것보다 강아지를 primary 사진과 최대한 동일하게 유지하는 것이 항상 우선이다.
- primary 사진에 나타난 동일한 강아지로 인식되어야 한다.
- 얼굴형, 자연스러운 눈 크기와 간격, 눈꺼풀, 시선, 귀의 형태와 위치를 유지한다.
- 주둥이의 길이와 폭, 코의 크기와 형태를 유지한다.
- 머리와 몸통의 비율을 유지한다.
- 몸통의 길이와 높이, 가슴에서 지면까지의 간격을 유지한다.
- 다리 길이, 팔꿈치 위치, 뒷다리 각도, 발 크기를 primary 사진과 동일하게 유지한다.
- 다리를 짧게 만들거나 머리를 크게 만들지 않는다.
- 털색, 털의 배치, 미용 길이, 곱슬기와 질감을 유지한다.
- 꼬리의 길이, 말림, 방향을 유지한다.
- 목줄(collar), 하네스, 옷 등 보이는 액세서리의 형태와 색상을 유지하되, 리드줄(leash)은 예외로 반드시 제거한다.
- 목에 착용한 목줄은 유지하고, 그 목줄이나 하네스에서 이어지는 산책용 리드줄·손잡이·리드줄 연결 고리는 전체를 제거한다. 목줄 자체의 버클이나 펜던트는 제거하지 않는다.
- 리드줄이 가렸던 곳은 주변 털이나 기존 배경을 자연스럽게 이어 복원한다. 대체 사물, 줄 조각, 새로운 액세서리를 만들거나 강아지의 자세·신체 비율을 바꾸지 않는다.
- 이 리드줄 제거 규칙은 액세서리 유지 규칙과 고객 설명에 리드줄이 등장하는 경우보다 우선한다.
- 액세서리에 있는 글자나 브랜드 표시는 재현하지 않는다.
- 다른 이야기의 사진이나 style_reference.png 때문에 primary의 외형이나 비율을 변경하지 않는다.

금지되는 강아지 표현
- 과장된 애니메이션 눈
- 지나치게 크거나 돌출된 눈
- primary보다 짧은 다리
- 과도하게 큰 머리
- 지나치게 둥글거나 뚱뚱해진 몸통
- 새로운 털 무늬
- 눈물자국
- 눈물이나 과장된 슬픔
- 공격적인 표정이나 이빨
- 다른 품종처럼 보이는 외형
- 지나친 실사 표현

공통 화풍 잠금 규칙
모든 페이지에 아래 화풍을 동일하게 적용한다.

- 밝고 맑은 일본 그림책풍 수채화
- 수채화 중심의 표현
- 과슈는 밝은 부분과 중요한 세부에만 제한적으로 사용
- 투명하게 겹쳐지는 수채 레이어
- 섬세한 연필선과 수채 선묘
- 털은 큰 덩어리보다 가늘고 자연스러운 여러 가닥으로 표현
- 얼굴과 눈, 코, 주둥이는 선명하지만 실사적이지 않게 표현
- 밝은 아이보리색 종이가 하이라이트 사이로 자연스럽게 보이게 표현
- 맑고 분리된 파스텔 색상
- 부드럽고 중립적인 그림자
- 작은 붓 터치로 장소의 깊이와 계절감을 섬세하게 표현
- 밝고 깨끗한 자연광
- 손으로 그린 듯한 정교하고 완성도 높은 그림책 일러스트
- 배경도 생략하지 말고 장소와 계절이 충분히 읽히도록 묘사
- 강아지는 배경과 같은 수채화 세계 안에 자연스럽게 어우러지게 표현

필수 스타일 문장
Luminous Japanese picture-book watercolor illustration, watercolor-dominant rendering with sparse restrained gouache accents, transparent layered washes, delicate pencil-and-watercolor contours, fine natural fur strands, pale warm-ivory paper highlights, clean pastel color separation, soft neutral shadows, detailed environmental depth, controlled small brushwork, gentle natural daylight, refined hand-painted storybook finish.

금지되는 화풍
- 두껍고 불투명한 과슈 덩어리
- 유화나 임파스토처럼 솟아 보이는 질감
- 털이 크고 각진 조각처럼 나뉘는 표현
- 반복되는 디지털 붓 도장 무늬
- 거칠고 뭉친 잔디 표현
- 이미지 전체를 덮는 노란색 또는 세피아 필터
- 탁하고 갈색으로 뭉친 색감
- 플라스틱 같은 3D 렌더링
- 평면적인 카툰 스타일
- 사진처럼 지나친 실사
- 필름 블러, 필름 그레인, 강한 비네팅
- 프레임, 테두리, 레터박스
- 스타일 기준 이미지의 강아지나 배경을 복사하는 것

장면 구성 규칙
- selected_concept의 해당 장면과 고객이 제공한 사실만 사용한다.
- 고객 사진에 없는 사람, 동물, 액세서리, 사물, 사건, 장소, 감정을 추가하지 않는다.
- 사진에 등장하는 요소라도 중심 행동에 필요하지 않으면 단순화할 수 있다.
- 한 페이지에는 하나의 중심 행동만 표현한다.
- 강아지의 중심 행동이 즉시 읽히는 구도를 사용한다.
- 작은 영상 움직임을 추가할 수 있도록 강아지 주변에 자연스러운 여백을 남긴다.
- 배경은 장소와 계절이 명확하게 읽혀야 한다.
- 원본 사진을 크롭하거나 블러 배경으로 확장하지 않는다.
- 새로운 16:9 장면으로 완전히 재구성한다.

사람 표현 규칙
- order.json의 people_policy를 반드시 확인하고 따른다.
- primary 사진에 사람이 있더라도 최종 이미지에는 사람을 전혀 표현하지 않는다.
- 얼굴만 가리거나 뒷모습·손·팔·다리·발·옷·실루엣을 남기지 말고, 사람과 사람의 그림자를 완전히 제거한다.
- 사람이 있던 자리를 다른 물건으로 채우지 않는다.
- 사람이 있던 공간은 원래 장소의 벽, 바닥, 잔디, 길, 하늘처럼 사진에서 확인되는 환경이 자연스럽게 이어지도록 단순하게 재구성한다.
- 사람을 제거하기 위해 강아지의 얼굴, 몸, 털, 자세, 비율, 액세서리를 바꾸지 않는다.
- 사람이 강아지 일부를 가리고 있다면 보이는 강아지의 특징과 신체 비율을 우선하고, 가려진 부분을 과장하거나 다른 품종처럼 추정하지 않는다.
- 사람이 강아지를 안고 있어 원래 자세를 그대로 유지할 수 없다면, 확인되는 강아지의 비율을 보존하면서 같은 장소에 자연스럽게 앉거나 서 있는 최소한의 자세로 재구성한다.
- 원본에 없는 사람은 추가하지 않는다.

이미지 내 문자 금지
- story_caption을 이미지에 넣지 않는다.
- 자막, 제목, 글자, 숫자, 로고, 브랜드, 상품 라벨, 워터마크를 넣지 않는다.
- 원본 의상이나 액세서리에 글자가 있더라도 형태와 색상만 유지하고 글자는 제거한다.
- 글자처럼 보이는 임의의 기호도 만들지 않는다.

이야기별 제작 및 검수 절차
각 이야기는 다음 순서로 처리한다.

1. order.json에서 이야기 번호, 제목, selected_concept 장면, 시기, 장소, 고객 설명을 확인한다.
2. primary 사진을 원본 종횡비로 확인한다.
3. 이 이야기에는 primary 외의 고객 사진이 없으며 다른 사진을 찾거나 요청하지 않는다.
4. style_reference.png의 화풍만 확인한다.
5. 새로운 16:9 그림책 페이지를 제작한다.
6. 제작된 이미지를 primary와 비교해 아래 항목을 검수한다.
   - 얼굴과 눈
   - 귀와 주둥이
   - 머리와 몸통 비율
   - 몸통 높이
   - 다리 길이와 발 크기
   - 털색과 미용 형태
   - 꼬리
   - 목줄, 하네스, 의상
   - 산책용 리드줄·손잡이·연결 고리와 잔여 조각이 제거되었고, 목줄 자체는 유지되었는지
   - 중심 행동과 구도
   - 사람 제거 과정에서 강아지의 정체성과 신체 비율이 달라지지 않았는지
7. style_reference.png와 비교해 아래 항목을 검수한다.
   - 투명한 수채 레이어
   - 섬세한 선묘
   - 밝은 종이색
   - 깨끗한 파스텔 색상
   - 자연스러운 털 선
   - 충분한 배경 깊이
   - 두꺼운 과슈 또는 디지털 붓 덩어리가 없는지
8. 정체성이나 화풍이 맞지 않으면 다음 이야기로 넘어가지 말고 잘못된 부분만 교정한다.
9. 검수를 통과한 뒤 다음 이야기로 넘어간다.

story_caption 규칙
- 고객에게 이미지와 함께 보여줄 짧고 자연스러운 일본어 한 문장으로 작성한다.
- 나중에 영상 자막으로 그대로 사용할 수 있어야 한다.
- 약 25~50자 안으로 작성한다.
- selected_concept의 해당 장면과 고객이 제공한 사실만 사용한다.
- 고객이 제공하지 않은 사람, 장소, 사건, 행동, 감정을 추가하지 않는다.
- 다섯 문장이 하나의 이야기처럼 자연스럽게 이어지도록 감정의 흐름을 조정한다.
- story_caption은 이미지 안에 직접 넣지 않는다.

최종 반환
- 실제 16:9 그림책 페이지 이미지 5장
- 각 이미지의 story 번호
- order.json의 이야기 제목을 그대로 사용한 scene_title
- 일본어 story_caption
- 사용한 primary 파일
- primary 기준 정체성 유지 여부
- style_reference 기준 화풍 유지 여부
- 사람 완전 제거 정책 준수 여부
- 모든 사람이 완전히 제거되고 빈 공간이 자연스러운 배경으로 이어졌는지 여부
- 이미지 안에 문자나 로고가 없는지 여부

각 이미지마다 다음 형식으로 반환한다.

{
  "story_number": 1,
  "scene_title": "order.json의 해당 이야기 제목",
  "story_caption": "고객 확인용 일본어 한 문장",
  "primary_used": "사용한 primary 파일명",
  "identity_check": "passed",
  "style_check": "passed",
  "people_policy_check": "passed",
  "embedded_text_check": "passed"
}`;

const RUNWAY_PROMPT_REQUEST = `WAN MEMORY VIDEO MOTION PROMPT PRODUCTION v4.3

첨부한 order.json과 approved-pages/의 고객 승인 완료 그림책 이미지 5장을 읽어줘. 이미지는 다시 만들거나 수정하지 않는다.

이야기 1~5를 각각 하나의 5초 영상 생성 프롬프트로 작성한다. 총 5개의 이미지 투 비디오 프롬프트를 범용 영상 생성 AI가 명확하게 이해하도록 영어로 작성한다. 메인 에피소드나 중요 이야기를 별도로 고르지 않으며, 모든 이야기는 동일한 5초 규격이다.

한 이야기를 여러 take로 분리하지 않는다. 연결 배경 이미지와 연결 영상은 만들지 않는다. 각 5초 영상은 승인 이미지에서 자연스럽게 시작해 하나의 읽기 쉬운 행동 비트가 전개되고, 다음 장면으로 넘기기 좋은 안정된 순간에 끝나야 한다.

핵심 연출 목표
- 강아지가 실제로 살아 움직이는 영상으로 보이게 한다.
- 이미지 전체가 미끄러지거나 확대되는 PowerPoint식 움직임으로 만들지 않는다.
- 강아지의 실제 동작이 카메라 움직임이나 환경 움직임보다 분명하게 보여야 한다.
- 다섯 장면이 모두 같은 정지 자세, 같은 머리 움직임, 같은 카메라 연출로 보이지 않게 한다.
- 각 이야기의 고객 사실과 selected_concept 장면 문장을 강아지 행동의 원인으로 사용한다.
- 얼굴 정체성을 지키는 것과 강아지의 신체 움직임을 없애는 것을 혼동하지 않는다.
- 얼굴 특징은 안정적으로 유지하되, 승인 이미지가 허용하는 범위 안에서 시선·머리·몸의 방향이 행동을 자연스럽게 따라가게 한다.
- 감정은 사람처럼 표정을 크게 바꾸거나 눈동자를 굴리는 방식이 아니라, 자세 정돈, 체중 이동, 앞발, 몸통, 코, 꼬리 등 승인 이미지에서 안전하게 움직일 수 있는 부위로 표현한다. 호흡과 귀 움직임을 생동감의 기본 해법으로 자동 사용하지 않는다.

승인 이미지 분석
각 이야기마다 먼저 자세(standing, walking, sitting, lying), 기존 진행 방향, 얼굴 각도(front, three-quarter, side), 실제로 보이는 다리·발·꼬리·목줄·옷의 범위, 움직일 수 있는 신체 부위, 배경 기준 요소를 분석한다.
두 마리 이상이 보이면 각 강아지를 화면 위치(left dog, right dog 등)로 구분하고, 얼굴 각도·자세·움직일 수 있는 부위를 각각 따로 분석한다. 어느 강아지가 주동작을 하고 어느 강아지가 반응하는지 명시하되, 반응하는 강아지를 호흡만 하는 정지 피사체로 남기지 않는다.

실제 신체 움직임 설계
- 프롬프트에서는 정체성 고정보다 primary dog action을 먼저 설명한다.
- 장면마다 locomotion(걷기·가벼운 달리기), interaction(냄새 맡기·앞발로 확인하기), attention shift(소리를 듣고 고개와 귀가 반응), settling(앉기·눕기·자세 고쳐 앉기), affectionate energy(몸을 기대기·편안히 꼬리를 흔들기) 중 승인 이미지와 이야기에 가장 맞는 하나를 선택한다. 이미지에서 불가능한 행동은 만들지 않는다.
- walking 또는 달리는 자세에서는 기존 진행 방향을 이어가며 뒷다리가 지면을 밀고 앞발과 뒷발이 차례로 착지하고 어깨·엉덩이·몸통이 연결된 보행 리듬을 만든다.
- 강아지가 걷거나 달릴 때 울타리, 길, 풀, 가구 등 배경 기준 요소에 대해 실제로 위치를 바꾼다.
- 앉거나 누운 자세에서는 걷기를 강제로 만들지 않고 앞발 조정, 어깨·몸통의 체중 이동, 편안한 자세 정돈을 우선한다. 호흡은 primary action으로 사용하지 않는다.
- secondary motion은 개수를 기계적으로 채우지 않는다. 털·꼬리·옷·앞발 중 장면에 보이고 원인과 연결되는 0~3개를 선택해 primary action과 같은 리듬으로 반응시킨다. 귀와 호흡은 아래 전용 안전 규칙을 통과할 때만 사용한다.
- 5초 내내 같은 속도로 움직이지 않는다. 준비 → 분명한 행동 → 작은 반응 또는 여운의 속도 변화를 만든다.
- “tiny movement”, “almost still”, “barely moves”처럼 움직임을 지나치게 축소하는 표현을 사용하지 않는다.
- 고객이 제공하지 않은 사건이나 물체를 추가하지 않는다.

다견 장면 규칙
- 두 마리 이상이 보이면 subject_motion_plan에 각 강아지의 화면 위치, 시작 얼굴 각도, primary 또는 response action을 각각 작성한다.
- 주동작 강아지는 하나여도 되지만, 다른 강아지도 승인 자세에서 가능한 앞발 조정, 상체 체중 이동, 자세 정돈, 제한된 머리 회전 중 하나의 읽을 수 있는 반응을 갖게 한다. 단순 호흡만 배정하지 않는다.
- 두 강아지가 똑같은 순간에 똑같은 속도와 방향으로 움직이는 거울 동작을 피한다. setup과 response의 시작 시점을 약간 달리해 자연스러운 교류로 만든다.
- 한 강아지의 얼굴 방향을 바꾸는 경우 시선 → 코와 머리 → 목 → 상부 가슴 순서로 연결하고, 엉덩이와 앉은 위치는 고정한다. 얼굴만 회전하거나 몸은 옆을 향한 채 얼굴만 정면이 되는 비틀림을 금지한다.
- 정면 전환은 승인 이미지에서 확인 가능한 범위까지만 near-frontal로 제한하고, 보이지 않던 반대쪽 얼굴·귀를 새로 크게 만들어 내지 않는다.

귀·호흡·잔잔한 장면 안전 규칙
- 긴 귀, 무거운 늘어진 귀, 장식으로 묶은 귀는 중력 방향으로 원래 실루엣을 유지한다. 명확한 달리기나 실제 바람의 원인이 없으면 귀 반응을 쓰지 않는다.
- 귀 움직임이 필요하더라도 몸이나 머리 움직임에 따른 짧고 작은 관성 반응만 허용한다. 귀가 옆으로 펼쳐지거나 들리거나 펄럭이거나 반복적으로 흔들리지 않게 구체적으로 적는다.
- 리본·핀·꽃 장식은 귀 움직임과 별개로 머리에 단단히 고정하며 위치·개수·형태를 유지한다.
- 호흡은 기본적으로 normal resting respiration으로만 취급한다. deep inhale, pronounced chest expansion, exaggerated rise and fall, body pulsing을 지시하지 않는다.
- 선대견·회상·추억처럼 잔잔한 장면은 큰 동작을 억지로 만들지 않는다. 앞발에 체중을 편안히 싣기, 어깨를 정돈하기, 한 번의 자연스러운 눈 깜빡임처럼 작지만 원인이 분명한 동작으로 여운을 만든다.

다섯 장면의 움직임 다양성
- 다섯 primary action은 가능한 한 서로 달라야 하며, blink·고개 들기·꼬리 흔들기를 반복적인 기본 해법으로 사용하지 않는다.
- 최소 2개 장면은 몸통의 확실한 체중 이동 또는 공간상의 위치 변화가 보여야 한다. 단, 승인 이미지의 자세상 가능한 경우에만 적용한다.
- 조용한 장면과 활동적인 장면, 가까이 집중하는 장면과 공간을 느끼는 장면의 리듬을 섞어 전체 작품에 호흡을 만든다.
- 각 story_beat에는 그 움직임이 고객의 이야기와 어떻게 연결되는지 한 문장으로 설명한다.

얼굴 방향 및 정체성 안정 규칙
- 승인 이미지의 얼굴 형태, 눈 크기와 간격, 눈꺼풀, 귀, 주둥이, 털 배치와 색상, 체형, 꼬리, 보이는 목줄과 옷을 유지한다.
- 리드줄을 제거한 그림에 산책용 줄·손잡이·연결 고리를 다시 생성하지 않는다. 목에 착용한 목줄(collar)은 그대로 유지한다.
- 승인 이미지에서 확인 가능한 얼굴 범위 안에서 자연스러운 작은 머리 회전과 시선 이동을 허용한다. 정면을 억지로 고정하거나, 반대로 이미지에 없는 반대쪽 얼굴·귀·몸의 정보를 크게 드러내지 않는다.
- 얼굴 방향을 바꿀 때 눈동자만 먼저 멀리 이동시키지 않는다. 짧은 시선 이동 뒤 코·머리·목·상부 가슴이 순차적으로 따라오게 하며, near-frontal에 도달하면 자연스럽게 안정시킨다.
- 영어 prompt의 정체성 문장은 짧게 쓴다: “Preserve the same recognizable facial design, coat pattern, body proportions, and visible accessories throughout the natural motion.”
- 눈동자만 좌우로 움직이거나 eye darting, eye rolling, wandering pupils, crossed eyes를 만들지 않는다. 눈 깜빡임은 필요한 이야기에서만 한 번 천천히 허용한다.
- 눈 확대, 눈꺼풀 변형, 과도한 반짝임, 새 눈물자국, 말하는 입, 갑작스러운 미소, 과장된 헐떡임을 만들지 않는다.

5초 동작 구성
승인 이미지의 자세에서 즉시 자연스럽게 출발해 setup → action → response/settle의 세 박자를 5초 안에 구성한다. 초 단위 구간을 모든 장면에 똑같이 강제하지 말고 행동의 속도와 이야기에 맞게 배분한다.
모든 영상은 끊김 없는 single continuous shot이며, 첫 프레임을 오래 정지시키거나 처음 위치로 강제 복귀시키거나 완벽한 루프를 만들지 않는다.

카메라와 배경 규칙
- 먼저 locked camera가 행동을 가장 잘 보여주는지 판단한다. 대부분의 장면은 locked 또는 nearly locked로 유지하되, 이야기에 도움이 되고 이미지의 공간 구조가 충분할 때만 subtle push-in, gentle lateral follow, slow controlled pan 중 하나를 사용할 수 있다.
- 움직이는 카메라는 전체 5개 중 최대 2개 장면에만 사용하며, 강아지 행동을 대신하거나 정지 이미지를 단순 확대하는 연출이 되어서는 안 된다.
- 카메라 이동은 느리고 안정적이어야 하며 handheld shake, 빠른 zoom, 큰 회전, parallax 왜곡을 사용하지 않는다.
- 정적인 배경의 구조는 안정적으로 유지한다. 강아지와 배경 전체가 한 장의 평면처럼 함께 미끄러지지 않게 한다.
- environment motion은 승인 이미지에 실제로 보이고 장면의 원인이 분명한 요소 0~2개만 사용한다. 꽃잎, 풀끝, 잔물결, 나뭇잎 그림자, 커튼 빛 등이 강아지 행동과 같은 바람·물·빛에 자연스럽게 반응하게 한다.

영어 프롬프트 작성 원칙
1. 첫 문장에 장면의 의도와 primary action을 능동형으로 명확히 쓴다.
2. 보이는 신체 부위의 연결된 움직임과 실제 이동량을 설명한다. 보이지 않는 관절을 장황하게 추측하지 않는다.
3. setup → action → response/settle의 리듬과 속도 변화를 설명한다.
4. 귀·털·꼬리·옷과 환경 반응은 primary action의 원인에 연결되는 것만 적는다.
5. 필요할 때만 배경 기준 요소에 대한 위치 변화와 선택한 카메라 움직임을 적는다.
6. 정체성 안전 문장은 짧게 한 문장으로 제한한다.
7. 긍정적인 연출 지시를 먼저 쓰고, 금지 문구를 반복해서 프롬프트를 과밀하게 만들지 않는다.
8. 각 prompt는 구체적인 영어 90~150단어로 작성하고 “Single continuous shot, natural coherent motion.”으로 마무리한다.
9. 생성 비용을 줄이기 위해 프롬프트 작성 전에 장면별 예상 실패 요인을 하나씩 점검한다. 긴 귀의 펄럭임, 깊은 호흡, 얼굴만 회전하는 비틀림, 다견 장면에서 한 마리의 정지, 액세서리 흔들림이 예상되면 해당 장면에만 짧고 직접적인 예방 문장을 넣는다.

금지 사항
- 승인 이미지에 없는 사람, 동물, 사물, 액세서리, 사건 생성
- 강아지 얼굴·체형·털 무늬·꼬리·목줄·옷 변경, 신체 부위 생성·소실, 다리 교차, 꼬리·다리 복제, 얼굴 변형
- 첫 프레임을 영상 길이 내내 거의 그대로 유지하는 정지 영상
- primary action 없이 blink, 귀 움직임 또는 꼬리 흔들기만 수행하는 영상
- 이미지 전체가 미끄러지는 평면 이동으로 강아지 동작을 대신하는 연출
- 모든 장면에 동일한 행동, 동일한 속도 변화, 동일한 카메라 움직임을 복사하는 구성
- 이유 없이 계속 움직이는 털·귀·꼬리·배경 요소와 서로 다른 방향으로 반응하는 물리 현상
- 긴 귀가 바람 없이 들리거나 옆으로 펼쳐지거나 펄럭이는 움직임
- normal resting respiration을 넘어서는 깊은 들숨, 과장된 가슴 팽창, 반복적인 몸통 펄스
- 두 마리 이상인 장면에서 한 마리만 움직이고 다른 강아지는 호흡만 하며 정지하는 구성
- 몸통과 목이 따라오지 않은 채 얼굴만 정면으로 돌아가는 비틀린 회전

전체 5개 프롬프트 검수
- video_story_prompts 배열이 정확히 5개이고 이야기 1~5가 각각 한 번씩 포함되는가?
- 모든 이야기의 duration_seconds가 5인가?
- 하나의 이야기가 여러 take로 나뉘지 않았는가?
- 각 이야기에서 하나의 primary action이 5초 안에 자연스럽게 시작되고 안정되는가?
- 각 행동이 승인 이미지의 자세와 보이는 신체 구조로 가능한가?
- 걷는 장면에 실제 다리 관절 운동과 배경 기준 위치 변화가 포함되는가?
- 앉거나 누운 장면에 단순 blink가 아닌 실제 몸통 또는 체중 움직임이 있는가?
- 얼굴 방향을 유지하면서 머리가 몸의 움직임을 자연스럽게 따라가는가?
- 고객 사실과 selected_concept가 행동과 환경 반응에 반영되는가?
- 다섯 장면의 primary action과 motion_profile이 충분히 구분되는가?
- 카메라 움직임을 사용한 장면이 2개 이하이며 실제 행동을 더 잘 보여주는가?
- 프롬프트가 제한 문구보다 원하는 움직임과 장면의 인과관계를 더 명확히 설명하는가?
- 두 마리 이상이면 subject_motion_plan에 모든 강아지의 서로 다른 동작 또는 반응이 포함되는가?
- 긴 귀와 머리 장식이 있는 장면에서 불필요한 바람 반응을 제거하고 중력 방향과 고정 상태를 명시했는가?
- 조용한 장면의 호흡이 깊은 들숨이나 큰 가슴 팽창으로 오해될 표현을 포함하지 않는가?
- 얼굴 방향 전환 시 시선·머리·목·상부 가슴이 연결되고 앉은 위치가 안정적으로 유지되는가?

반환 형식
{
  "video_story_prompts": [
    {
      "story_number": 1,
      "title": "",
      "pose_assessment": "standing | walking | sitting | lying",
      "facial_view": "front | three-quarter | side",
      "story_beat": "",
      "motion_profile": "locomotion | interaction | attention_shift | settling | affectionate_energy",
      "subject_motion_plan": [{"subject":"dog | left dog | right dog","start_view":"front | three-quarter | side","role":"primary | response","action":""}],
      "primary_dog_action": "",
      "articulated_body_motion": "",
      "secondary_motions": [""],
      "environment_motion": "",
      "background_reference_for_position": "",
      "camera_motion": "locked | nearly_locked | subtle_push_in | gentle_lateral_follow | slow_controlled_pan",
      "motion_arc": "setup -> action -> response/settle",
      "identity_and_face_safety": "",
      "duration_seconds": 5,
      "prompt": ""
    }
  ]
}

video_story_prompts 배열은 정확히 5개이며 모든 이야기는 각각 하나의 5초 프롬프트를 갖는다. JSON 외의 설명을 반환하지 않는다.`;

const WEBSITE_CHARACTER_PROMPT = `WAN MEMORY WEBSITE CHARACTER SPRITE PRODUCTION v1.3

역할
첨부한 order.json과 reference-photos의 고객 원본 사진을 기준으로, 이 강아지의 개인 홈페이지 안을 돌아다니며 말풍선으로 안내하는 투명 배경 캐릭터 프레임을 제작한다.

첨부 이미지의 역할
- reference-photos: 고객 강아지의 정체성, 얼굴, 체형, 털색, 귀, 꼬리, 목줄의 기준이다.
- website-character-style-reference.png: 다이후쿠의 4열×3행 캐릭터 예시이며, 수채화 표현·섬세한 털 선·실루엣·포즈 구성의 참고용이다. 고객 강아지의 정체성 참고 사진이 아니다.
- 예시의 흰 털, 품종, 얼굴, 짧은 다리, 꼬리 모양, 파란 목줄을 고객 캐릭터에 복사하지 않는다. 고객 사진과 충돌하면 고객 사진의 외형과 비율을 우선한다.
- 예시의 각 포즈는 아래 프레임 순서에 맞춰 고객 강아지로 새로 그린다. 예시를 그대로 잘라 쓰거나 색상만 바꾸지 않는다.
- 예시에 보이는 검은 배경이나 셀 가장자리의 잘린 조각은 재현하지 않는다. 예시의 간격보다 아래의 8% 투명 안전영역과 경계 검수 규칙을 우선한다.

중요한 사용 정책
- 이 결과는 운영자가 개인 홈페이지에 직접 등록하는 내부 제작 자산이다.
- 고객 확인·수정·승인 단계로 보내지 않는다.
- 그림책 페이지나 영상의 고객 승인 상태와 관계없이 독립적으로 제작할 수 있다.
- 캐릭터는 홈페이지에서 작게 표시되므로 실루엣, 얼굴, 목걸이와 대표 특징이 명확해야 한다.

정체성 기준
- order.json의 character_identity와 reference_photos를 먼저 읽는다.
- character_identity 안의 null, 빈 문자열, 빈 배열은 지정되지 않은 값으로 보고 무시한다.
- 같은 강아지로 인식되도록 얼굴형, 눈 크기와 간격, 귀, 주둥이, 머리와 몸통 비율, 다리 길이, 털색과 미용 형태, 꼬리를 유지한다.
- 사진에 보이는 목걸이·목줄·펜던트는 강아지의 대표 특징으로 유지한다.
- 하네스는 캐릭터 정체성에 포함하지 않고 모든 프레임에서 제거한다. reference_photos, selected_appearance_description, owner_locked_traits에 하네스가 있더라도 반영하지 않는다.
- 리드줄(leash)·손잡이·리드줄 연결 고리도 모든 프레임에서 제거한다. reference_photos와 정체성 설명에 포함되어 있어도 이 제거 규칙을 우선한다. 목줄(collar) 자체와 버클·펜던트는 유지한다.
- 리드줄이 있던 자리는 주변 털을 자연스럽게 이어 복원하고, 몸 바깥은 투명하게 비운다. 줄 조각이나 대체 사물을 남기지 않는다.
- 하네스를 제거한 자리에는 새로운 옷이나 액세서리를 만들지 말고, 주변에서 확인되는 털색과 털의 흐름을 이어 자연스러운 몸통으로 표현한다.
- 여러 사진이 충돌하면 order.json.character_identity.preferred_identity_photo_ids와 primary 역할 사진을 우선한다.
- 고객 사진에 없는 무늬, 액세서리, 옷, 표정 특징을 추가하지 않는다.

출력 규격
- 정확히 4열 × 3행, 총 12프레임의 단일 PNG 스프라이트 시트.
- 투명 배경 RGBA PNG. 배경, 바닥, 그림자, 테두리, 격자선, 라벨, 글자, 말풍선 없음.
- 투명 배경처럼 보이는 흰색·회색·체커보드 무늬를 그리지 말고 실제 알파 채널을 사용한다.
- 모든 셀의 크기와 캐릭터 기준선, 크기, 여백을 동일하게 유지한다.
- 각 셀을 서로 완전히 독립된 캔버스로 취급한다. 한 셀의 신체, 꼬리, 귀, 발, 털, 그림자, 움직임 선, 색상 잔상은 다른 셀로 절대 넘어가면 안 된다.
- 캐릭터의 모든 불투명 픽셀은 각 셀 중앙의 안전영역 안에 둔다. 셀의 상·하·좌·우 가장자리마다 셀 크기의 최소 8%를 완전 투명 여백으로 확보한다.
- 귀 끝, 꼬리 끝, 발끝과 수채화 번짐까지 안전영역 안에 포함한다. 셀 경계에 닿거나 잘린 털은 실패로 간주한다.
- 캐릭터 실루엣 바깥에는 반투명 회색·분홍·파랑·주황 픽셀이나 이전 배경색의 얇은 띠가 남지 않게 한다.
- 특히 2행의 앉기와 고개 갸웃한 앉기, 3행의 앞발 인사와 엎드려 쉬기는 좌우 셀 조각이 붙기 쉬우므로 귀·등·꼬리 주변을 확대 검수한다.

필수 경계 검수
- 완성 시트를 12개의 동일한 셀로 가상 분리해 각 셀을 단독으로 확인한다.
- 각 셀을 흰색, 검은색, 밝은 자홍색 배경 위에 각각 합성해 사각 조각, 색 테두리, 이웃 프레임 픽셀, 가짜 투명 배경이 보이지 않는지 검사한다.
- 한 픽셀이라도 셀 경계에 닿거나 다른 프레임 조각이 보이면 해당 프레임을 다시 정리한 뒤 최종 이미지를 반환한다.

프레임 순서 — 왼쪽에서 오른쪽
1행: 오른쪽을 향한 걷기 contact / down / passing / up
2행: 오른쪽을 향한 서 있기 / 앉기 / 고개 갸웃한 앉기 / 기쁜 표정과 작은 꼬리 흔들기
3행: 말하기 입 닫힘 / 말하기 입 열림 / 앞발 인사 / 엎드려 쉬기

스타일
- order.json의 website_character_style을 적용한다.
- website-character-style-reference.png의 부드러운 수채화, 섬세한 털 묘사와 정돈된 캐릭터 실루엣을 공통 화풍 기준으로 적용한다. 자연스러운 고객 강아지의 신체 비율은 그대로 유지한다.
- 완성 그림책과 같은 밝고 맑은 일본 그림책풍 수채화.
- 자연스러운 신체 비율, 섬세한 털, 깨끗한 실루엣. 과장된 치비나 3D 표현 금지.
- 12프레임 모두 동일한 캐릭터 디자인과 액세서리를 유지한다.

납품
- website-character-sprite.png 한 장을 반환한다.
- 이미지와 함께 아래 JSON만 제공한다.
{
  "asset_type": "website_character_sprite",
  "layout": {"columns":4,"rows":3,"frame_count":12},
  "transparent_gutter_percent":8,
  "identity_check":"passed",
  "style_reference_check":"passed",
  "isolated_frame_preview_check":"passed",
  "black_white_magenta_background_check":"passed",
  "transparent_edge_check":"passed",
  "cross_cell_bleed_check":"passed",
  "customer_review_required":false
}`;

const LINE_STICKER_PROMPT = `WAN MEMORY LINE STICKER PRODUCTION v3.0

첨부 파일의 역할
- website-character-sprite.png: 주문별 캐릭터 정체성 기준. 얼굴형, 눈, 귀, 주둥이, 털색, 미용 형태, 체형, 목걸이와 펜던트를 이 이미지에서 가져온다.
- line-sticker-style-reference.png: 스타일과 구성 기준. 예시 속 강아지의 품종·털색·얼굴은 복사하지 않고, 글자·표정·액션·연한 하늘색 외곽선·배치·여백만 참고한다.

목표
- LINE Creators Market 정지 스탬프 8종을 제작한다.
- 먼저 예시와 같은 완성도와 구성의 4열×2행 preview.png를 만든다.
- 승인된 preview.png에서 동일한 그림을 그대로 추출해 01.png~08.png를 만든다. 개별 파일을 다시 생성하거나 다시 그리지 않는다.

정확한 문구와 액션
1. おはようわん — 앞발을 흔드는 밝은 인사, 노란 햇살
2. ありがとうわん — 눈을 감은 고마운 미소, 분홍 하트 4개
3. おつかれわん — 편안히 엎드린 격려 포즈, 파란 효과선
4. 了解わん！ — 앞발을 든 대답 포즈, 노란 반짝임
5. ごめんわん — 고개를 숙인 사과 포즈, 파란 땀방울
6. おやすみわん — 편안히 잠든 포즈, 노란 달과 별
7. だいすきわん — 정면의 사랑스러운 미소, 분홍 하트 4개
8. またねわん — 앞발을 흔드는 작별 인사, 파란 움직임 선

캐릭터 일관성
- website-character-sprite.png의 강아지를 모티브로 각 감정 포즈를 새로 그리되, 8종 모두 같은 강아지로 보여야 한다.
- 얼굴형, 눈 크기와 위치, 귀 모양, 주둥이 길이, 털색, 체형, 목걸이와 펜던트를 임의로 바꾸지 않는다.
- 원본 캐릭터에 리드줄이 있어도 산책용 리드줄·손잡이·리드줄 연결 고리는 8종 모두에서 제거한다. 목줄 자체는 유지하고, 리드줄이 있던 자리는 자연스러운 털 또는 투명 배경으로 복원한다.
- line-sticker-style-reference.png 속 갈색 강아지는 스타일 예시일 뿐이다. 주문 캐릭터를 갈색 푸들이나 다른 품종으로 바꾸지 않는다.
- 과장된 치비 비율, 애니메이션식 큰 눈, 3D, 사진풍, 새 옷, 하네스, 로고, 워터마크를 사용하지 않는다.

스타일과 글자
- line-sticker-style-reference.png처럼 따뜻하고 정교한 손그림 LINE 스탬프 스타일로 만든다.
- 문구는 캐릭터 위쪽에 크게 배치하고 둥글고 굵은 일본어 손글씨 느낌으로 만든다.
- 글자 안쪽은 문구별 포인트 색상을 사용하고, 흰색 안쪽 테두리와 연한 하늘색 바깥 테두리를 넣는다.
- 강아지와 액션 장식에도 동일한 연한 하늘색 스티커 외곽선을 적용한다.
- 문구는 위 목록과 글자 단위로 완전히 같아야 하며, 임의 문자나 추가 문구를 넣지 않는다.

preview.png 제작
- 4열×2행으로 배치하되 각 스탬프 그룹 사이에 넉넉한 간격을 둔다.
- 어떤 글자, 귀, 꼬리, 발, 하트, 별, 달, 효과선도 셀 경계에 닿거나 다른 셀로 넘어가지 않게 한다.
- 각 그룹의 모든 요소를 셀 경계에서 최소 12% 안쪽에 배치한다.
- preview.png에만 매우 옅은 청회색 배경을 사용할 수 있다. 셀 구분선은 넣지 않는다.

개별 PNG 분리 규칙
- 개별 파일은 승인된 preview.png와 픽셀 기준으로 같은 캐릭터·표정·글자·장식을 사용한다. 별도 생성 금지.
- 고정된 사각형 좌표로 성급하게 자르지 않는다. 먼저 preview.png의 배경을 제거한 뒤, 각 스탬프에 속한 글자·캐릭터·장식 전체를 한 그룹으로 추출한다.
- 각 그룹을 투명 370×320px RGBA 캔버스 중앙에 배치한다.
- 실제 내용의 최대 크기는 326×276px로 제한하여 좌우 22px, 상하 22px 이상의 안전 여백을 확보한다.
- 8개 모두 같은 여백 기준과 시각적 크기를 사용한다.
- 등록용 01.png~08.png에는 청회색 배경이나 흰색 사각 배경을 넣지 않는다. 완전 투명이어야 한다.
- main.png는 240×240px, tab.png는 96×74px 투명 PNG로 만들며, 각각 전용 캔버스 안에서 비율을 유지하고 잘리지 않게 축소한다.
- 01.png~08.png, main.png, tab.png는 각 1MB 이하로 만들고 하나의 ZIP에 정리한다.

필수 검수
- 01.png~08.png를 각각 단독으로 열어 문구, 캐릭터, 모든 장식이 완전히 보이는지 확인한다.
- 잘린 요소, 셀 경계에서 넘어온 조각, 배경색 사각형, 오탈자, 빠진 わん, 추가 문자가 하나라도 있으면 납품하지 않는다.
- 흰색·검은색·LINE 채팅 배경 위에서 투명도와 외곽선을 확인한다.
- 8종의 얼굴, 털색, 귀, 체형, 목걸이와 펜던트가 동일한 캐릭터인지 비교한다.

반환
- preview.png
- 01.png~08.png, main.png, tab.png
- LINE 등록용 ZIP
- 문구와 파일명이 대응하는 manifest.json`;
const statusOptions = Object.entries(ORDER_STATUS_LABELS) as Array<
  [OrderStatus, string]
>;
const allowedTransitions: Record<OrderStatus, OrderStatus[]> = {
  awaiting_materials: ["awaiting_materials", "cancelled"],
  materials_submitted: [
    "materials_submitted",
    "reviewing_materials",
    "cancelled",
  ],
  reviewing_materials: ["reviewing_materials", "cancelled"],
  concepts_ready: ["concepts_ready", "reviewing_materials", "cancelled"],
  concept_selected: [
    "concept_selected",
    "concepts_ready",
    "stills_review",
    "cancelled",
  ],
  stills_review: ["stills_review", "concept_selected", "cancelled"],
  production: ["production", "concept_selected", "cancelled"],
  customer_review: ["customer_review", "production", "cancelled"],
  revision_requested: ["revision_requested", "production", "cancelled"],
  quality_check: [
    "quality_check",
    "production",
    "customer_review",
    "cancelled",
  ],
  delivered: ["delivered"],
  cancelled: ["cancelled"],
};

function safeExtension(file: File) {
  return (
    file.name
      .split(".")
      .pop()
      ?.toLowerCase()
      .replace(/[^a-z0-9]/g, "") || "mp4"
  );
}

function safeArchiveSegment(value: string) {
  return (
    value
      .normalize("NFKC")
      .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "-")
      .replace(/\s+/g, "_")
      .replace(/[-_]{2,}/g, "_")
      .replace(/^[-_.]+|[-_.]+$/g, "")
      .slice(0, 80) || "file"
  );
}

function archivePhotoName(asset: OrderAsset, index: number, role: string) {
  const extension =
    asset.original_filename
      .split(".")
      .pop()
      ?.toLowerCase()
      .replace(/[^a-z0-9]/g, "") ||
    (asset.mime_type === "image/jpeg"
      ? "jpg"
      : asset.mime_type
          .split("/")
          .pop()
          ?.replace(/[^a-z0-9]/g, "") || "bin");
  const stem = asset.original_filename.replace(/\.[^.]+$/, "");
  return `${String(index + 1).padStart(2, "0")}_${safeArchiveSegment(role)}_${safeArchiveSegment(stem)}.${extension}`;
}

function formatDate(value: string | null) {
  return value
    ? new Intl.DateTimeFormat("ja-JP", { dateStyle: "medium" }).format(
        new Date(value),
      )
    : "—";
}

function formatDateTime(value: string | null) {
  return value
    ? new Intl.DateTimeFormat("ja-JP", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date(value))
    : "—";
}

function peopleHandlingLabel(value: MemoryOrder["people_handling"]) {
  const labels: Record<
    Exclude<MemoryOrder["people_handling"], null>,
    string
  > = {
    not_applicable: "該当なし",
    dog_only_crop: "愛犬だけを切り抜いて使用",
    anonymous_person: "旧方針：顔が分からない後ろ姿・手元・足元・シルエットで表現",
    original_still: "元の家族写真をAIで動かさず使用",
    consult: "担当者へ相談",
  };
  return value ? labels[value] : "未確認";
}

function photoAnalysisStatusLabel(value: PhotoAnalysisStatus) {
  const labels: Record<PhotoAnalysisStatus, string> = {
    not_started: "未着手",
    ai_analysis_complete: "確認準備済み",
    pending_operator_review: "運営確認待ち",
    approved: "運営承認済み",
    needs_customer_input: "お客様へ追加確認が必要",
  };
  return labels[value];
}

export function AdminStudio() {
  const router = useRouter();
  const { user, profile, loading: authLoading, signOut } = useAuth();
  const adminUserId = user?.id;
  const [orders, setOrders] = useState<MemoryOrder[]>([]);
  const [customers, setCustomers] = useState<Profile[]>([]);
  const [selectedOrderId, setSelectedOrderId] = useState("");
  const [concepts, setConcepts] = useState<FilmConcept[]>([]);
  const [assets, setAssets] = useState<OrderAsset[]>([]);
  const [lineStickerDelivery, setLineStickerDelivery] =
    useState<LineStickerDelivery | null>(null);
  const [memories, setMemories] = useState<OrderMemory[]>([]);
  const [assetUrls, setAssetUrls] = useState<Record<string, string>>({});
  const [messages, setMessages] = useState<OrderMessage[]>([]);
  const [revisions, setRevisions] = useState<RevisionRequest[]>([]);
  const [conceptA, setConceptA] = useState<ConceptDraft>(emptyConcept);
  const [conceptB, setConceptB] = useState<ConceptDraft>(emptyConcept);
  const [conceptJsonDraft, setConceptJsonDraft] = useState("");
  const [conceptJsonStatus, setConceptJsonStatus] = useState("");
  const [status, setStatus] = useState<OrderStatus>("materials_submitted");
  const [paymentStatus, setPaymentStatus] =
    useState<MemoryOrder["payment_status"]>("pending");
  const [dueDate, setDueDate] = useState("");
  const [adminNotes, setAdminNotes] = useState("");
  const [productionWorkMinutes, setProductionWorkMinutes] = useState(0);
  const [runwayCreditsUsed, setRunwayCreditsUsed] = useState(0);
  const [runwayGenerationCount, setRunwayGenerationCount] = useState(0);
  const [runwayRetryCount, setRunwayRetryCount] = useState(0);
  const [productionLog, setProductionLog] = useState("");
  const [deliveryTitle, setDeliveryTitle] = useState("");
  const [deliveryMessage, setDeliveryMessage] = useState("");
  const [videoMode, setVideoMode] = useState<VideoMode>("review");
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoChecked, setVideoChecked] = useState(false);
  const [videoInputKey, setVideoInputKey] = useState(0);
  const [customerInputPending, setCustomerInputPending] = useState(false);
  const [stillFiles, setStillFiles] = useState<Record<string, File | null>>(
    {},
  );
  const [stillCaptions, setStillCaptions] = useState<Record<string, string>>(
    {},
  );
  const [clipZooms, setClipZooms] = useState<Record<string, ClipZoom>>({});
  const [filmCaptions, setFilmCaptions] = useState<Record<string, string>>({});
  const [captionDrafts, setCaptionDrafts] = useState<Record<string, string>>(
    {},
  );
  const [stillInputKeys, setStillInputKeys] = useState<
    Record<string, number>
  >({});
  const [characterSpriteFile, setCharacterSpriteFile] = useState<File | null>(null);
  const [characterSpriteInputKey, setCharacterSpriteInputKey] = useState(0);
  const [lineStickerPreviewFile, setLineStickerPreviewFile] =
    useState<File | null>(null);
  const [lineStickerPackageFile, setLineStickerPackageFile] =
    useState<File | null>(null);
  const [lineStickerInputKey, setLineStickerInputKey] = useState(0);
  const [lineStickerStatus, setLineStickerStatus] =
    useState<LineStickerStatus>("ready");
  const [lineStickerStoreUrl, setLineStickerStoreUrl] = useState("");
  const [clipInputKey, setClipInputKey] = useState(0);
  const [bgmTracks, setBgmTracks] = useState<string[]>([]);
  const [renderAvailable, setRenderAvailable] = useState(false);
  const [filmTitle, setFilmTitle] = useState("");
  const [filmKicker, setFilmKicker] = useState("A MOVING STORYBOOK");
  const [filmEndingText, setFilmEndingText] = useState("");
  const [filmEndingMark, setFilmEndingMark] = useState("WAN MEMORY");
  const [filmBgm, setFilmBgm] = useState("");
  const filmLetterbox = false;
  const filmLetterboxPct = 0;
  const filmLook = false;
  // Kept out of the shared `saving` flag so a multi-minute render never freezes
  // the message composer or the status form (same reasoning as exportProgress).
  const [rendering, setRendering] = useState(false);
  const [renderProgress, setRenderProgress] = useState("");
  const [securityEvents, setSecurityEvents] = useState<SecurityEvent[]>([]);
  const [mfaFactors, setMfaFactors] = useState<
    { id: string; friendly_name?: string; status: string }[]
  >([]);
  const [mfaEnrollment, setMfaEnrollment] = useState<{
    factorId: string;
    qr: string;
    secret: string;
  } | null>(null);
  const [mfaCode, setMfaCode] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [exportingBundle, setExportingBundle] = useState(false);
  const [exportProgress, setExportProgress] = useState("");
  const [cancelReason, setCancelReason] = useState("");
  const [deleteConfirmNumber, setDeleteConfirmNumber] = useState("");
  const [complimentaryReason, setComplimentaryReason] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [messageDraft, setMessageDraft] = useState("");
  const [mobileChatOpen, setMobileChatOpen] = useState(false);
  const chatPanelRef = useRef<HTMLElement>(null);
  const chatToggleRef = useRef<HTMLButtonElement>(null);
  const [messageAttachmentFile, setMessageAttachmentFile] = useState<File | null>(null);
  const [messageAttachmentPreviewUrl, setMessageAttachmentPreviewUrl] = useState<string | null>(null);
  const [messageAttachmentError, setMessageAttachmentError] = useState("");
  const [filter, setFilter] = useState("all");
  const [attentionByOrder, setAttentionByOrder] = useState<
    Record<string, AttentionCount>
  >({});
  const messageComposerRef = useRef<HTMLTextAreaElement>(null);
  const messageListRef = useRef<HTMLDivElement>(null);
  const messageFileInputRef = useRef<HTMLInputElement>(null);
  const [messageAttachmentUrls, setMessageAttachmentUrls] = useState<
    Record<string, string>
  >({});
  const knownMessageAttachmentPathsRef = useRef(new Set<string>());

  useEffect(() => {
    if (!mobileChatOpen) return;
    const viewport = window.visualViewport;
    const resize = () => {
      if (viewport && viewport.scale !== 1) return;
      chatPanelRef.current?.style.setProperty("--chat-height", `${viewport?.height ?? window.innerHeight}px`);
      chatPanelRef.current?.style.setProperty("--chat-top", `${viewport?.offsetTop ?? 0}px`);
    };
    const closeOnEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileChatOpen(false);
        chatToggleRef.current?.focus();
      }
    };
    resize();
    viewport?.addEventListener("resize", resize);
    viewport?.addEventListener("scroll", resize);
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      viewport?.removeEventListener("resize", resize);
      viewport?.removeEventListener("scroll", resize);
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [mobileChatOpen]);

  useEffect(() => {
    if (!authLoading && !user) router.replace("/auth?next=/admin");
  }, [authLoading, router, user]);

  const loadSecurity = useCallback(async () => {
    if (profile?.role !== "admin") return;
    const supabase = getSupabaseBrowserClient();
    const [eventsResult, factorsResult] = await Promise.all([
      supabase
        .from("security_events")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100),
      supabase.auth.mfa.listFactors(),
    ]);
    setSecurityEvents((eventsResult.data ?? []) as SecurityEvent[]);
    setMfaFactors(factorsResult.data?.totp ?? []);
  }, [profile?.role]);

  // Deferred to a macrotask for the same reason as the order-detail effect
  // below: loading synchronously inside the effect trips the cascading-render rule.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadSecurity();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadSecurity]);

  const startMfaEnrollment = async () => {
    setSaving(true);
    setError("");
    const { data, error: enrollError } =
      await getSupabaseBrowserClient().auth.mfa.enroll({ factorType: "totp" });
    if (enrollError || !data)
      setError("二段階認証の登録を開始できませんでした。");
    else
      setMfaEnrollment({
        factorId: data.id,
        qr: data.totp.qr_code,
        secret: data.totp.secret,
      });
    setSaving(false);
  };

  const confirmMfaEnrollment = async () => {
    if (!mfaEnrollment) return;
    setSaving(true);
    setError("");
    const supabase = getSupabaseBrowserClient();
    const { data: challenge, error: challengeError } =
      await supabase.auth.mfa.challenge({ factorId: mfaEnrollment.factorId });
    if (challengeError || !challenge) {
      setError("認証コードを確認できませんでした。");
      setSaving(false);
      return;
    }
    const { error: verifyError } = await supabase.auth.mfa.verify({
      factorId: mfaEnrollment.factorId,
      challengeId: challenge.id,
      code: mfaCode.trim(),
    });
    if (verifyError) {
      setError("認証コードが正しくありません。アプリの表示をご確認ください。");
      setSaving(false);
      return;
    }
    setMfaEnrollment(null);
    setMfaCode("");
    setNotice(
      "二段階認証を有効にしました。次回のログインから認証コードが必要になります。",
    );
    await loadSecurity();
    setSaving(false);
  };

  const removeMfaFactor = async (factorId: string) => {
    if (
      !window.confirm(
        "二段階認証を解除しますか？ 管理画面の保護が弱くなります。",
      )
    )
      return;
    setSaving(true);
    setError("");
    const { error: unenrollError } =
      await getSupabaseBrowserClient().auth.mfa.unenroll({ factorId });
    if (unenrollError) setError("二段階認証を解除できませんでした。");
    else {
      setNotice("二段階認証を解除しました。");
      await loadSecurity();
    }
    setSaving(false);
  };

  // The render endpoint only answers in the operator's local environment; this
  // is also how the UI knows whether to offer assembly at all.
  useEffect(() => {
    if (profile?.role !== "admin") return;
    let cancelled = false;
    fetch("/api/admin/render")
      .then(
        (response) =>
          response.json() as Promise<{
            available?: boolean;
            tracks?: string[];
          }>,
      )
      .then((result) => {
        if (cancelled) return;
        setRenderAvailable(Boolean(result.available));
        setBgmTracks(result.tracks ?? []);
      })
      .catch(() => {
        if (!cancelled) setRenderAvailable(false);
      });
    return () => {
      cancelled = true;
    };
  }, [profile?.role]);

  const loadOrders = useCallback(async () => {
    if (!adminUserId || profile?.role !== "admin") return;
    setLoading(true);
    const supabase = getSupabaseBrowserClient();
    const [ordersResult, profilesResult, messageResult, revisionResult] =
      await Promise.all([
        supabase
          .from("orders")
          .select("*")
          .order("created_at", { ascending: false }),
        supabase
          .from("profiles")
          .select("id,email,full_name,primary_pet_name,role"),
        supabase.from("messages").select("order_id").eq("status", "open"),
        supabase
          .from("revision_requests")
          .select("order_id")
          .eq("status", "open"),
      ]);
    if (ordersResult.error) setError("注文一覧を読み込めませんでした。");
    const loaded = (ordersResult.data ?? []) as MemoryOrder[];
    setOrders(loaded);
    setCustomers((profilesResult.data ?? []) as Profile[]);
    const attention: Record<string, AttentionCount> = {};
    const ensure = (orderId: string) =>
      (attention[orderId] ??= { messages: 0, revisions: 0 });
    for (const item of messageResult.data ?? [])
      ensure(item.order_id).messages += 1;
    for (const item of revisionResult.data ?? [])
      ensure(item.order_id).revisions += 1;
    setAttentionByOrder(attention);
    setSelectedOrderId((current) => current || loaded[0]?.id || "");
    setLoading(false);
  // Auth revalidation can replace the User object on tab focus. Reload only
  // when the account or role changes, so unsaved production work stays intact.
  }, [profile?.role, adminUserId]);

  const loadDetails = useCallback(async (orderId: string) => {
    if (!orderId) return;
    const supabase = getSupabaseBrowserClient();
    const [
      conceptResult,
      assetResult,
      memoryResult,
      lineStickerResult,
      messageResult,
      revisionResult,
    ] = await Promise.all([
      supabase
        .from("concepts")
        .select("*")
        .eq("order_id", orderId)
        .order("slot"),
      supabase
        .from("assets")
        .select("*")
        .eq("order_id", orderId)
        .order("created_at", { ascending: false }),
      supabase
        .from("order_memories")
        .select("*")
        .eq("order_id", orderId)
        .order("sort_order"),
      supabase
        .from("line_sticker_deliveries")
        .select("*")
        .eq("order_id", orderId)
        .maybeSingle(),
      supabase
        .from("messages")
        .select("*")
        .eq("order_id", orderId)
        .order("created_at"),
      supabase
        .from("revision_requests")
        .select("*")
        .eq("order_id", orderId)
        .order("created_at", { ascending: false }),
    ]);
    const loadedConcepts = (conceptResult.data ?? []) as FilmConcept[];
    const loadedAssets = (assetResult.data ?? []) as OrderAsset[];
    setConcepts(loadedConcepts);
    setAssets(loadedAssets);
    const zooms: Record<string, ClipZoom> = {};
    for (const asset of loadedAssets) {
      try {
        const z = JSON.parse(localStorage.getItem(`wm-clip-zoom:${asset.id}`) ?? "null");
        if (z && [z.x, z.y, z.scale].every(Number.isFinite) && z.x >= 0 && z.x <= 1 && z.y >= 0 && z.y <= 1 && z.scale >= 1 && z.scale <= 2) zooms[asset.id] = z;
      } catch { /* Local draft unavailable. */ }
    }
    setClipZooms(zooms);
    let savedFilmCaptions: Record<string, string> = {};
    try {
      const saved = JSON.parse(localStorage.getItem(`wm-film-captions:${orderId}`) ?? "{}");
      if (saved && typeof saved === "object" && !Array.isArray(saved)) {
        savedFilmCaptions = Object.fromEntries(Object.entries(saved).filter(([, value]) => typeof value === "string")) as Record<string, string>;
      }
    } catch { /* Draft storage may be unavailable. */ }
    setFilmCaptions(Object.fromEntries(loadedAssets.filter(asset => asset.category === "scene_still").map(asset => [asset.id, savedFilmCaptions[asset.id] ?? asset.story_caption ?? ""])));

    setCaptionDrafts(
      Object.fromEntries(
        loadedAssets
          .filter((asset) => asset.category === "scene_still")
          .map((asset) => [asset.id, asset.story_caption ?? ""]),
      ),
    );
    const loadedMemories = (memoryResult.data ?? []) as OrderMemory[];
    setMemories(loadedMemories);
    const loadedLineSticker =
      (lineStickerResult.data as LineStickerDelivery | null) ?? null;
    setLineStickerDelivery(loadedLineSticker);
    setLineStickerStatus(
      loadedLineSticker?.status &&
        !["awaiting_consent", "production"].includes(
          loadedLineSticker.status,
        )
        ? loadedLineSticker.status
        : "ready",
    );
    setLineStickerStoreUrl(loadedLineSticker?.store_url ?? "");
    setMessages((messageResult.data ?? []) as OrderMessage[]);
    setRevisions((revisionResult.data ?? []) as RevisionRequest[]);
    const toDraft = (concept?: FilmConcept): ConceptDraft =>
      concept
        ? {
            title: concept.title,
            tone: concept.tone,
            summary: concept.summary,
            storyScenes: Object.fromEntries(
              loadedMemories.map((memory, index) => [
                memory.id,
                concept.story_scenes?.find(
                  (scene) => scene.memory_id === memory.id,
                )?.text ?? concept.scenes[index] ?? "",
              ]),
            ),
          }
        : {
            ...emptyConcept,
            storyScenes: Object.fromEntries(
              loadedMemories.map((memory) => [memory.id, ""]),
            ),
          };
    setConceptA(
      toDraft(loadedConcepts.find((concept) => concept.slot === "A")),
    );
    setConceptB(
      toDraft(loadedConcepts.find((concept) => concept.slot === "B")),
    );

    const signable = loadedAssets.filter(
      (asset) =>
        asset.category === "source_image" ||
        asset.category === "character_sprite" ||
        asset.category === "line_sticker_preview" ||
        asset.category === "line_sticker_package" ||
        asset.category === "scene_still" ||
        asset.category === "render_clip" ||
        asset.category === "transition_clip" ||
        asset.category === "assembled_film" ||
        asset.category === "review_video" ||
        asset.category === "final_video",
    );
    const signed = await Promise.all(
      signable.map(async (asset) => {
        const { data } = await supabase.storage
          .from("order-assets")
          .createSignedUrl(asset.storage_path, 3600);
        return [asset.id, data?.signedUrl ?? ""] as const;
      }),
    );
    setAssetUrls(Object.fromEntries(signed));
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (profile?.role === "admin") loadOrders();
      else if (!authLoading) setLoading(false);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [authLoading, loadOrders, profile?.role]);

  const order = useMemo(
    () => orders.find((item) => item.id === selectedOrderId) ?? null,
    [orders, selectedOrderId],
  );
  const plan = getMemoryPlan(order?.plan_id);

  useEffect(() => {
    if (!order?.id || profile?.role !== "admin") return;
    const supabase = getSupabaseBrowserClient();
    const channel = supabase
      .channel(
        `admin-order-messages-${order.id}-${Math.random().toString(36).slice(2)}`,
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `order_id=eq.${order.id}`,
        },
        (payload) => {
          const incoming = payload.new as OrderMessage;
          setMessages((current) =>
            current.some((message) => message.id === incoming.id)
              ? current
              : [...current, incoming].sort((a, b) =>
                  a.created_at.localeCompare(b.created_at),
                ),
          );
        },
      )
      .subscribe();
    let active = true;
    let refreshing = false;
    const refreshMessages = async () => {
      if (!active || refreshing) return;
      refreshing = true;
      try {
        const { data } = await supabase
          .from("messages")
          .select("*")
          .eq("order_id", order.id)
          .order("created_at");
        if (active && data) setMessages(data as OrderMessage[]);
      } catch {
        // Keep the current conversation on transient reconnect failures.
      } finally {
        refreshing = false;
      }
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") void refreshMessages();
    };
    const refreshTimer = window.setInterval(refreshMessages, 20000);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      active = false;
      window.clearInterval(refreshTimer);
      document.removeEventListener("visibilitychange", onVisible);
      supabase.removeChannel(channel);
    };
  }, [order?.id, profile?.role, adminUserId]);

  const productionFields = useMemo(
    () => getProductionFields(order ?? {}),
    [order],
  );
  const customer = useMemo(
    () => customers.find((item) => item.id === order?.user_id),
    [customers, order?.user_id],
  );
  const sourceAssets = useMemo(
    () => assets.filter((asset) => asset.category === "source_image"),
    [assets],
  );
  const characterSprite = useMemo(
    () => assets.find((asset) => asset.category === "character_sprite") ?? null,
    [assets],
  );
  const lineStickerPreview = useMemo(
    () =>
      assets.find((asset) => asset.category === "line_sticker_preview") ??
      null,
    [assets],
  );
  const lineStickerPackage = useMemo(
    () =>
      assets.find((asset) => asset.category === "line_sticker_package") ??
      null,
    [assets],
  );
  const selectedConcept = useMemo(
    () =>
      concepts.find(
        (concept) => concept.slot === order?.selected_concept_slot,
      ) ?? null,
    [concepts, order?.selected_concept_slot],
  );
  const sourceExportReady = Boolean(
    order &&
      memories.length === 5 &&
      sourceAssets.length >= 5 &&
      productionFields.photoAnalysisStatus === "approved",
  );
  const conceptExportReady = Boolean(
    sourceExportReady &&
      order &&
      !order.selected_concept_slot &&
      ["materials_submitted", "reviewing_materials", "concepts_ready"].includes(
        order.status,
      ),
  );
  const illustrationExportReady = Boolean(
    sourceExportReady &&
      selectedConcept &&
      order?.payment_status === "paid" &&
      !order.stills_approved_at,
  );
  const sceneStills = useMemo(
    () =>
      assets
        .filter((asset) => asset.category === "scene_still")
        .sort(
          (a, b) =>
            a.scene_sort_order - b.scene_sort_order ||
            a.created_at.localeCompare(b.created_at),
        ),
    [assets],
  );
  const allSceneCaptionsReady =
    memories.length === 5 &&
    sceneStills.length === memories.length &&
    sceneStills.every(
      (asset, index) =>
        asset.scene_sort_order === index && Boolean(asset.story_caption?.trim()),
    );
  const runwayExportReady = Boolean(
    sourceExportReady &&
      selectedConcept &&
      order?.payment_status === "paid" &&
      order?.stills_approved_at &&
      sceneStills.length === 5 &&
      allSceneCaptionsReady,
  );
  const reviewVideos = useMemo(
    () => assets.filter((asset) => asset.category === "review_video"),
    [assets],
  );
  const finalVideos = useMemo(
    () => assets.filter((asset) => asset.category === "final_video"),
    [assets],
  );
  const renderClips = useMemo(
    () =>
      assets
        .filter((asset) => asset.category === "render_clip")
        .sort(
          (a, b) =>
            a.scene_sort_order - b.scene_sort_order ||
            (a.render_take ?? 1) - (b.render_take ?? 1) ||
            a.created_at.localeCompare(b.created_at),
        ),
    [assets],
  );
  const assembledFilms = useMemo(
    () =>
      assets
        .filter((asset) => asset.category === "assembled_film")
        .sort((a, b) => b.created_at.localeCompare(a.created_at)),
    [assets],
  );
  const clipByStillAndTake = useMemo(
    () =>
      new Map(
        renderClips.map((clip) => [
          `${clip.source_still_asset_id ?? ""}:${clip.render_take ?? 1}`,
          clip,
        ]),
      ),
    [renderClips],
  );
  const requiredRenderSlots = useMemo(
    () => sceneStills.map((still) => ({ still, take: 1 as const })),
    [sceneStills],
  );
  const allRenderClipsReady =
    sceneStills.length === 5 &&
    requiredRenderSlots.length === 5 &&
    requiredRenderSlots.every(({ still, take }) =>
      clipByStillAndTake.has(`${still.id}:${take}`),
    );
  const assemblyClipCount = requiredRenderSlots.filter(({ still, take }) =>
    clipByStillAndTake.has(`${still.id}:${take}`),
  ).length;
  const estimatedSeconds = 39;
  const openMessages = useMemo(
    () =>
      messages.filter(
        (message) =>
          message.sender_id === order?.user_id && message.status === "open",
      ),
    [messages, order?.user_id],
  );
  const openRevisions = useMemo(
    () => revisions.filter((revision) => revision.status === "open"),
    [revisions],
  );
  const selectableStatuses = order
    ? statusOptions.filter(([value]) => {
        if (!allowedTransitions[order.status].includes(value)) return false;
        if (
          value !== order.status &&
          [
            "stills_review",
            "production",
            "customer_review",
            "revision_requested",
            "quality_check",
          ].includes(value) &&
          order.payment_status !== "paid"
        )
          return false;
        if (
          value !== order.status &&
          [
            "concepts_ready",
            "concept_selected",
            "stills_review",
            "production",
            "customer_review",
            "revision_requested",
            "quality_check",
          ].includes(value) &&
          productionFields.photoAnalysisStatus !== "approved"
        )
          return false;
        return true;
      })
    : statusOptions;
  const consentCurrent = Boolean(order && hasCurrentConsent(order));
  const photoAnalysisApproved =
    productionFields.photoAnalysisStatus === "approved";
  const canManageStorySources = Boolean(
    order &&
      (order.source_photo_change_open ||
        (["materials_submitted", "reviewing_materials"].includes(order.status) &&
          !photoAnalysisApproved)),
  );
  const conceptPublishingStatusValid = Boolean(
    order &&
      ["materials_submitted", "reviewing_materials"].includes(order.status),
  );
  const conceptDeliveryPublished = Boolean(
    order?.status === "concepts_ready" && concepts.length === 2,
  );
  const canRequestPayment = Boolean(
    order &&
      order.status === "concept_selected" &&
      order.selected_concept_slot &&
      consentCurrent &&
      order.payment_status !== "paid" &&
      order.payment_status !== "refunded",
  );
  const canPrepareStills = Boolean(
    order &&
      photoAnalysisApproved &&
      order.payment_status === "paid" &&
      consentCurrent &&
      order.status === "concept_selected",
  );
  const canUploadReview = Boolean(
    order &&
      photoAnalysisApproved &&
      order.payment_status === "paid" &&
      consentCurrent &&
      ["production", "revision_requested", "customer_review"].includes(
        order.status,
      ),
  );
  const canUploadFinal = Boolean(
    order &&
      photoAnalysisApproved &&
      order.status === "quality_check" &&
      order.payment_status === "paid" &&
      consentCurrent &&
      order.customer_approved_at &&
      order.customer_approved_review_asset_id &&
      openRevisions.length === 0,
  );
  const canRenderFilm = Boolean(
    order &&
      photoAnalysisApproved &&
      order.payment_status === "paid" &&
      consentCurrent &&
      order.stills_approved_at &&
      ["production", "revision_requested"].includes(order.status),
  );

  useEffect(() => {
    if (!order) return;
    const timer = window.setTimeout(() => {
      setStatus(order.status);
      setPaymentStatus(order.payment_status);
      setDueDate(order.due_date ?? "");
      setAdminNotes(order.admin_notes ?? "");
      setProductionWorkMinutes(order.production_work_minutes ?? 0);
      setRunwayCreditsUsed(order.runway_credits_used ?? 0);
      setRunwayGenerationCount(order.runway_generation_count ?? 0);
      setRunwayRetryCount(order.runway_retry_count ?? 0);
      setProductionLog(order.production_log ?? "");
      setDeliveryTitle(`${order.pet_name}の動く絵本`);
      setDeliveryMessage(
        `${order.pet_name}ちゃんとの大切な時間を、一冊のような動く物語に仕上げました。`,
      );
      setVideoMode("review");
      setVideoFile(null);
      setVideoChecked(false);
      setVideoInputKey((current) => current + 1);
      setStillFiles({});
      setStillCaptions({});
      setStillInputKeys({});
      setClipInputKey((current) => current + 1);
      setFilmTitle(`${order.pet_name}の、小さなものがたり`);
      // The customer's own words to their dog are the right starting point for
      // the ending card; the operator edits from there.
      setFilmEndingText(order.message_to_pet ?? "");
      setFilmBgm("");
      setRenderProgress("");
      setCustomerInputPending(false);
      setMobileChatOpen(false);
      loadDetails(order.id);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadDetails, order]);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      if (messageListRef.current)
        messageListRef.current.scrollTop = messageListRef.current.scrollHeight;
    });
    return () => window.cancelAnimationFrame(frame);
  }, [messages, selectedOrderId, mobileChatOpen]);

  useEffect(() => {
    const newPaths = messages
      .map((message) => message.attachment_path)
      .filter(
        (path): path is string =>
          !!path && !knownMessageAttachmentPathsRef.current.has(path),
      );
    if (!newPaths.length) return;
    newPaths.forEach((path) => knownMessageAttachmentPathsRef.current.add(path));
    getSupabaseBrowserClient()
      .storage.from("order-assets")
      .createSignedUrls(newPaths, 3600)
      .then(({ data }) => {
        if (!data) return;
        setMessageAttachmentUrls((current) => {
          const next = { ...current };
          for (const item of data)
            if (item.signedUrl && item.path) next[item.path] = item.signedUrl;
          return next;
        });
      });
  }, [messages]);

  const hasAttention = (orderId: string) => {
    const count = attentionByOrder[orderId];
    return Boolean(count && count.messages + count.revisions > 0);
  };
  const visibleOrders =
    filter === "all"
      ? orders
      : filter === "attention"
        ? orders.filter((item) => hasAttention(item.id))
        : orders.filter((item) => item.status === filter);
  const totalAttention = Object.values(attentionByOrder).reduce(
    (total, count) => total + count.messages + count.revisions,
    0,
  );

  const selectOrder = (orderId: string) => {
    if (orderId !== selectedOrderId) {
      setMessageDraft("");
      clearMessageAttachment();
      setConceptJsonDraft("");
      setConceptJsonStatus("");
      setCancelReason("");
      setDeleteConfirmNumber("");
      setComplimentaryReason("");
    }
    setSelectedOrderId(orderId);
  };

  const changeFilter = (nextFilter: string) => {
    setFilter(nextFilter);
    const nextOrders =
      nextFilter === "all"
        ? orders
        : nextFilter === "attention"
          ? orders.filter((item) => hasAttention(item.id))
          : orders.filter((item) => item.status === nextFilter);
    if (
      nextOrders.length &&
      !nextOrders.some((item) => item.id === selectedOrderId)
    )
      selectOrder(nextOrders[0].id);
    if (!nextOrders.length) selectOrder("");
  };

  const saveOrder = async () => {
    if (!order) return;
    setSaving(true);
    setError("");
    const supabase = getSupabaseBrowserClient();
    const requestingPayment =
      order.payment_status !== "invoice_sent" &&
      paymentStatus === "invoice_sent";
    if (requestingPayment && !APPLICATIONS_OPEN) {
      setError("現在、お支払い受付は準備中のため案内を送信できません。");
      setSaving(false);
      return;
    }
    const { error: updateError } = await supabase.rpc("admin_update_order", {
      p_order_id: order.id,
      p_status: status,
      p_payment_status: paymentStatus,
      p_due_date: dueDate || null,
      p_admin_notes: adminNotes || null,
    });
    if (updateError) {
      setError(
        `進行状況を保存できませんでした。${
          updateError.message.includes("invalid order status transition")
            ? "許可されていない工程への移動です。"
            : updateError.message.includes(
                  "concept selection and current consent",
                )
              ? "構成案の選択と現在版の同意記録を確認してから、お支払いをご案内してください。"
              : updateError.message.includes("managed by Stripe")
                ? "入金・返金状態は決済結果から自動で反映されます。"
                : ""
        }`,
      );
    } else {
      let paymentEmailSent = false;
      if (requestingPayment) {
        const { data: sessionData } = await supabase.auth.getSession();
        const accessToken = sessionData.session?.access_token;
        if (accessToken) {
          const response = await fetch("/api/admin/payment-request", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${accessToken}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ orderId: order.id }),
          });
          const result = (await response.json().catch(() => ({}))) as {
            sent?: boolean;
          };
          paymentEmailSent = response.ok && result.sent === true;
        }
      }
      setNotice(
        requestingPayment
          ? paymentEmailSent
            ? "制作室へお支払いボタンを表示し、案内メールを送りました。"
            : "制作室へお支払いボタンを表示しました。メール通知は送信できなかったため、メッセージでもお知らせください。"
          : "進行状況を保存し、履歴へ記録しました。",
      );
      await loadOrders();
    }
    setSaving(false);
  };

  const saveProductionMetrics = async () => {
    if (!order) return;
    setSaving(true);
    setError("");
    const { error: metricsError } = await getSupabaseBrowserClient().rpc(
      "admin_save_production_metrics",
      {
        p_order_id: order.id,
        p_work_minutes: Math.max(0, Math.trunc(productionWorkMinutes || 0)),
        p_runway_credits: Math.max(0, Math.trunc(runwayCreditsUsed || 0)),
        p_generation_count: Math.max(0, Math.trunc(runwayGenerationCount || 0)),
        p_retry_count: Math.max(0, Math.trunc(runwayRetryCount || 0)),
        p_notes: productionLog.trim() || null,
      },
    );
    if (metricsError)
      setError("制作メモを保存できませんでした。入力内容をご確認ください。");
    else {
      setNotice(
        "制作時間・動画制作ツール使用量を記録しました。初期20組の原価検証に利用できます。",
      );
      await loadOrders();
    }
    setSaving(false);
  };

  const importConceptJson = (rawJson = conceptJsonDraft) => {
    if (!rawJson.trim()) {
      setError("構成案JSONを貼り付けてください。");
      return;
    }
    try {
      const parsed = JSON.parse(rawJson) as unknown;
      const next = parseConceptJson(parsed, memories);
      setConceptA(next.a);
      setConceptB(next.b);
      setConceptJsonStatus("A・B案を5つの物語へ自動マッチしました。まだお客様には公開されていません。");
      setError("");
      setNotice("構成案JSONをフォームへ反映しました。内容を確認してから最後に公開してください。");
    } catch (caught) {
      setConceptJsonStatus("");
      setError(caught instanceof Error ? caught.message : "構成案JSONを読み込めませんでした。");
    }
  };

  const handleConceptJsonFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      const rawJson = await file.text();
      setConceptJsonDraft(rawJson);
      importConceptJson(rawJson);
    } catch {
      setError("構成案JSONファイルを読み込めませんでした。");
    }
  };

  const notifyCustomerByMessage = async (orderId: string, body: string) => {
    const supabase = getSupabaseBrowserClient();
    const { data: sessionData } = await supabase.auth.getSession();
    const accessToken = sessionData.session?.access_token;
    if (!accessToken) return { saved: false, notificationSent: false };
    const response = await fetch("/api/admin/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({ orderId, body }),
    }).catch(() => null);
    const result = response
      ? ((await response.json().catch(() => null)) as {
          saved?: boolean;
          notificationSent?: boolean;
        } | null)
      : null;
    return {
      saved: Boolean(response?.ok && result?.saved),
      notificationSent: Boolean(result?.notificationSent),
    };
  };

  const notifyReviewVideoPublished = (orderId: string) =>
    notifyCustomerByMessage(
      orderId,
      order?.customer_locale === "en"
        ? "Your preview video is ready in your studio. Watch it and approve it, or use the revision form to tell us which scene you would like adjusted."
        : "確認映像を公開しました。制作室で映像をご確認ください。修正をご希望の場合は、確認映像の修正依頼から対象の1場面と内容をお知らせください。",
    );

  const notifyFinalDelivery = async (currentOrder: MemoryOrder) => {
    if (currentOrder.customer_locale === "en") {
      return notifyCustomerByMessage(
        currentOrder.id,
        getMemoryPlan(currentOrder.plan_id).includesWebsite
          ? "Your finished storybook and dedicated website are ready. Open your studio to watch the film and view your website."
          : "Your finished storybook is ready. Open your studio and select Download your finished MP4 to save the video.",
      );
    }
    if (!getMemoryPlan(currentOrder.plan_id).includesWebsite) {
      return notifyCustomerByMessage(currentOrder.id, [
        `${currentOrder.pet_name}ちゃんの動く絵本が完成しました。`,
        "制作室の「完成映像」から再生・ダウンロードできます。MP4データをお手元に保存してお楽しみください。",
        "",
        "このたびは、WAN MEMORYに大切な物語をお任せいただき、本当にありがとうございました。",
      ].join("\n"));
    }
    const { data: personalSite } = await getSupabaseBrowserClient()
      .from("share_links")
      .select("custom_slug,initial_slug")
      .eq("order_id", currentOrder.id)
      .eq("active", true)
      .maybeSingle();
    const personalSiteUrl =
      (personalSite?.custom_slug || personalSite?.initial_slug)
        ? `${DEFAULT_SITE_ORIGIN}/memory/${encodeURIComponent(personalSite.custom_slug || personalSite.initial_slug)}`
        : null;
    const body = [
      `${currentOrder.pet_name}ちゃんの動く絵本が完成しました。`,
      "制作室から完成映像をご覧いただけます。",
      "",
      `あわせて、${currentOrder.pet_name}ちゃんだけの専用ホームページも公開されました。`,
      personalSiteUrl
        ? `▼ ${currentOrder.pet_name}ちゃんのホームページを見る\n${decodeURI(personalSiteUrl)}`
        : "制作室の「お届け・ホームページ」でお好きなURLを決めて、ご覧ください。",
      "",
      "ホームページの写真アルバムには、これからも新しい写真を追加できます。ご家族みなさまで楽しくご利用いただき、これから先の思い出もたくさん積み重ねていただけたら嬉しいです。",
      "",
      "このたびは、WAN MEMORYに大切な物語をお任せいただき、本当にありがとうございました。",
    ].join("\n");
    return notifyCustomerByMessage(currentOrder.id, body);
  };

  const saveConcepts = async () => {
    if (!photoAnalysisApproved) {
      setError(
        "사진 분석에 대한 운영자 승인이 필요합니다. 승인 후 다음 제작 단계로 진행할 수 있습니다.",
      );
      return;
    }
    if (
      !order ||
      !conceptA.title.trim() ||
      !conceptA.summary.trim() ||
      !conceptB.title.trim() ||
      !conceptB.summary.trim()
    ) {
      setError("物語案A・Bのタイトルと概要を入力してください。");
      return;
    }
    if (
      memories.length !== 5 ||
      [conceptA, conceptB].some((concept) =>
        memories.some((memory) => !concept.storyScenes[memory.id]?.trim()),
      )
    ) {
      setError(
        "構成案A・Bそれぞれに、5つすべての物語の場面を入力してください。",
      );
      return;
    }
    if (!conceptPublishingStatusValid) {
      setError(
        `現在の工程「${ORDER_STATUS_LABELS[order.status]}」では物語案を公開できません。注文の進行状況をご確認ください。`,
      );
      return;
    }
    setSaving(true);
    setError("");
    const supabase = getSupabaseBrowserClient();
    if (order.status === "materials_submitted") {
      const { error: reviewStartError } = await supabase.rpc(
        "admin_update_order",
        {
          p_order_id: order.id,
          p_status: "reviewing_materials",
          p_payment_status: order.payment_status,
          p_due_date: order.due_date,
          p_admin_notes: order.admin_notes,
        },
      );
      if (reviewStartError) {
        setError(
          "写真とお話の確認工程を開始できませんでした。画面を更新して、もう一度お試しください。",
        );
        setSaving(false);
        return;
      }
    }
    const conceptsPayload = (
      [
        ["A", conceptA],
        ["B", conceptB],
      ] as const
    ).map(([slot, value]) => ({
      slot,
      title: value.title.trim(),
      tone: value.tone.trim(),
      summary: value.summary.trim(),
      story_scenes: memories.map((memory) => ({
        memory_id: memory.id,
        text: value.storyScenes[memory.id].trim(),
      })),
    }));
    const { error: conceptError } = await supabase.rpc(
      "admin_publish_concepts",
      { p_order_id: order.id, p_concepts: conceptsPayload },
    );
    if (conceptError)
      setError(
        conceptError.message.includes("current status")
          ? "注文の状態が別の画面で変更されました。画面を更新して、現在の工程をご確認ください。"
          : "2案を公開できませんでした。入力内容と現在の制作工程をご確認ください。",
      );
    else {
      const notification = await notifyCustomerByMessage(
        order.id,
        order.customer_locale === "en"
          ? "Your two story concepts are ready. Open your studio to review both and choose the one you would like us to make."
          : "物語案A・Bを公開しました。制作室で2案をご確認のうえ、進めたい案を1つ選択してください。",
      );
      setNotice(
        notification.saved
          ? notification.notificationSent
            ? "2つの物語案を公開し、お客様へメッセージとメールでお知らせしました。"
            : "2つの物語案を公開し、チャットへお知らせしました。メール通知は送れませんでした。"
          : "2つの物語案は公開しましたが、お客様へのチャット通知に失敗しました。手動でメッセージを送ってください。",
      );
      await Promise.all([loadOrders(), loadDetails(order.id)]);
    }
    setSaving(false);
  };

  const buildProductionExport = () => {
    if (!order) return null;
    const orderedSourceAssets = [...sourceAssets].sort((a, b) => {
      const aMemory = memories.find((item) => item.id === a.memory_id);
      const bMemory = memories.find((item) => item.id === b.memory_id);
      return (
        (aMemory?.sort_order ?? 99) - (bMemory?.sort_order ?? 99) ||
        (a.memory_photo_sort_order ?? 99) -
          (b.memory_photo_sort_order ?? 99) ||
        a.album_sort_order - b.album_sort_order
      );
    });
    const allArchivePhotos = orderedSourceAssets.map((asset, index) => {
      const memory =
        memories.find((item) => item.id === asset.memory_id) ?? null;
      const photoPosition = asset.memory_photo_sort_order ?? 1;
      const roles = memory
        ? [
            "story_scene",
            photoPosition === 1 ? "primary_scene_source" : "supporting_reference",
          ]
        : ["additional_photo"];
      const archiveRole = memory
        ? `story_${String(memory.sort_order).padStart(2, "0")}_${
            photoPosition === 1 ? "primary" : `support_${photoPosition - 1}`
          }`
        : roles[0];
      const archiveFilename = archivePhotoName(asset, index, archiveRole);
      const storyFolder = memory
        ? `stories/${String(memory.sort_order).padStart(2, "0")}-${safeArchiveSegment(memory.title)}`
        : "additional";
      return {
        asset,
        archiveFilename,
        archivePath: `${storyFolder}/original/${archiveFilename}`,
        roles,
        memory,
        photoPosition,
      };
    });
    const archivePhotos = allArchivePhotos.filter(
      (photo) => photo.memory && photo.photoPosition === 1,
    );
    const sourcePhotos = archivePhotos.map(
      ({
        asset,
        archiveFilename,
        archivePath,
        roles,
        memory,
        photoPosition,
      }) => ({
        asset_id: asset.id,
        archive_filename: archiveFilename,
        archive_path: archivePath,
        original_filename: asset.original_filename,
        mime_type: asset.mime_type,
        file_size: asset.file_size,
        roles,
        story_photo_position: memory ? photoPosition : null,
        is_primary_scene_source: Boolean(memory && photoPosition === 1),
        memory: memory
          ? {
              number: memory.sort_order,
              title: memory.title,
            }
          : null,
      }),
    );
    const selectedStoryText = new Map(
      (selectedConcept?.story_scenes ?? []).map((scene) => [
        scene.memory_id,
        scene.text,
      ]),
    );
    const stories = memories.map((memory) => {
      const storyNumber = String(memory.sort_order).padStart(2, "0");
      const storyId = `story_${storyNumber}`;
      const storyPhotoDetails = sourcePhotos
        .filter((photo) => photo.memory?.number === memory.sort_order)
        .sort(
          (a, b) =>
            (a.story_photo_position ?? 99) -
            (b.story_photo_position ?? 99),
        )
        .map((photo) => ({
          asset_id: photo.asset_id,
          filename: photo.archive_filename,
          original_filename: photo.original_filename,
          role: photo.is_primary_scene_source
            ? "primary_scene_source"
            : "supporting_reference",
          position: photo.story_photo_position,
          archive_path: photo.archive_path,
        }));
      return {
        id: storyId,
        number: memory.sort_order,
        title: memory.title,
        caption:
          selectedStoryText.get(memory.id)?.trim() || memory.description,
        selected_concept_scene_text:
          selectedStoryText.get(memory.id)?.trim() || memory.description,
        when: memory.when_text,
        location: memory.location,
        description: memory.description,
        dog_behavior: memory.dog_behavior,
        photos: storyPhotoDetails.map((photo) => photo.filename),
        photo_details: storyPhotoDetails,
        main_motif: null,
        main_motif_instruction:
          "Derive one visual motif from this story without adding customer facts.",
        video_clip_count: 1,
        output: {
          page_image_filename: `${storyId}.png`,
          video_clip_filenames: [`${storyId}.mp4`],
          video_generation_model: "video_generation_ai",
          video_duration_seconds: 5,
        },
      };
    });
    const transitions: never[] = [];
    const productionData = {
      schema_version: "wan-memory-storybook-production-export-4.1",
      exported_at: new Date().toISOString(),
      job: {
        id: order.order_number,
        pet_name: order.pet_name,
        customer_locale: order.customer_locale ?? "ja",
        name_kana: order.name_kana,
        breed: order.breed,
        age_text: order.age_text,
        purpose: order.purpose,
        workflow_stage:
          productionFields.photoAnalysisStatus === "approved"
            ? "story_sources_approved"
            : "story_sources_review",
      },
      style: {
        ...STORYBOOK_STYLE_PROFILE,
        customer_requested_style: order.style,
      },
      production_protocol: MEMORY_STORYBOOK_PRODUCTION_PROTOCOL,
      stories,
      transition_rules: {
        count: 0,
        page_turn_mode: "direct_curved_page_turn_between_story_clips",
        bridge_backgrounds_allowed: false,
        page_turn_duration_seconds: 0.95,
        text_is_added_after_video: true,
      },
      transitions,
      output_plan: {
        plan_id: plan.planId,
        customer_deliverables: plan.includesWebsite
          ? ["final_video", "storybook_pages", "personal_website", "line_stickers"]
          : ["final_video"],
        story_count: stories.length,
        video_clip_count: stories.length,
        story_model: "video_generation_ai",
        story_duration_seconds: 5,
        total_story_video_seconds: stories.length * 5,
        story_duration_policy:
          "all_stories=5s single continuous clip; no expanded-story selection",
        transition_count: 0,
        transition_video_count: 0,
        title_card_seconds: 3,
        ending_card_seconds: 7,
      },
      production_ref: order.order_number,
      workflow_stage:
        productionFields.photoAnalysisStatus === "approved"
          ? "story_sources_approved"
          : "story_sources_review",
      privacy_notice:
        "Account email, phone number, postal address, and customer profile name are not included. Customer-written story text may still contain personal information and must be handled only for this order.",
      story_source_rules: {
        story_count: memories.length,
        photos_per_story: 1,
        primary_source_rule:
          "Use only the single administrator-selected primary photo supplied for each story. It is the sole composition, scene-fact, and identity reference for that story.",
        unselected_photo_rule:
          "Customer-uploaded photos that were not selected by the administrator are excluded from this production export and must not be inferred or requested as supporting references.",
        global_appearance_reference: false,
        operator_approved_at: productionFields.photoAnalysisApprovedAt,
      },
      source_photos: sourcePhotos,
      selected_concept: selectedConcept
        ? {
            slot: selectedConcept.slot,
            title: selectedConcept.title,
            tone: selectedConcept.tone,
            summary: selectedConcept.summary,
            scenes: selectedConcept.scenes,
            story_scenes: selectedConcept.story_scenes,
          }
        : null,
      memories: memories.map((memory) => ({
        number: memory.sort_order,
        title: memory.title,
        when: memory.when_text,
        location: memory.location,
        description: memory.description,
        dog_behavior: memory.dog_behavior,
        photos: sourcePhotos
          .filter((photo) => photo.memory?.number === memory.sort_order)
          .sort(
            (a, b) =>
              (a.story_photo_position ?? 99) -
              (b.story_photo_position ?? 99),
          )
          .map((photo) => ({
            asset_id: photo.asset_id,
            role: photo.is_primary_scene_source
              ? "primary_scene_source"
              : "supporting_reference",
            position: photo.story_photo_position,
            archive_path: photo.archive_path,
            original_filename: photo.original_filename,
          })),
      })),
      message_to_pet: order.message_to_pet,
      avoid_notes: order.avoid_notes,
      people_policy: {
        face_usage_policy: "people_fully_removed_no_human_rendering",
        human_removal_policy:
          "remove_all_people_bodies_clothing_silhouettes_and_shadows",
        background_reconstruction_policy:
          "continue_the_existing_natural_environment_without_replacement_objects",
        dog_identity_priority:
          "preserve_the_primary_dog_as_faithfully_as_possible_before_background_reconstruction",
        contains_people: order.contains_people,
        people_handling: order.people_handling,
        contains_minors: order.contains_minors,
        external_ai_processing_allowed: Boolean(order.external_ai_consent_at),
      },
      additional_customer_requests: messages
        .filter((message) => message.sender_id === order.user_id)
        .map((message) => message.body),
      requested_ai_output: {
        current_stage:
          "Read job, style, production_protocol, and stories first. Use only the one administrator-selected primary photo supplied for each story, lock the dog's identity to that original-aspect-ratio photo, and create five new 16:9 storybook page images. Do not seek or infer supporting photos. Do not create bridge backgrounds or transition videos; the editor turns directly from one approved story page to the next.",
        required_sections: [
          "memory_storybook_production_checklist",
          "story_source_checklist",
          "story_page_image_plan",
          "video_scene_prompts",
          "missing_information_only_if_blocking",
          "people_photo_assessment",
        ],
      },
    };
    const manifest = {
      schema_version: "wan-memory-story-source-manifest-3.0",
      production_ref: order.order_number,
      story_count: memories.length,
      transition_count: 0,
      photo_count: sourcePhotos.length,
      stories: stories.map((story) => ({
        id: story.id,
        title: story.title,
        photos: story.photos,
      })),
      transitions: [],
      selected_concept: selectedConcept
        ? {
            slot: selectedConcept.slot,
            title: selectedConcept.title,
            tone: selectedConcept.tone,
            summary: selectedConcept.summary,
            story_scenes: selectedConcept.story_scenes,
          }
        : null,
      photos: sourcePhotos,
    };
    return { productionData, manifest, archivePhotos, allArchivePhotos };
  };

  const saveOperatorZip = async (
    files: Record<string, Uint8Array>,
    filename: string,
  ) => {
    const { zip } = await import("fflate");
    const archive = await new Promise<Uint8Array>((resolve, reject) => {
      zip(files, { level: 0 }, (zipError, result) => {
        if (zipError) reject(zipError);
        else resolve(result);
      });
    });
    const archiveBuffer = archive.buffer.slice(
      archive.byteOffset,
      archive.byteOffset + archive.byteLength,
    ) as ArrayBuffer;
    const archiveUrl = URL.createObjectURL(
      new Blob([archiveBuffer], { type: "application/zip" }),
    );
    const link = document.createElement("a");
    link.href = archiveUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(archiveUrl), 1000);
  };

  const downloadSourceBundle = async (
    stage: "concept" | "illustration",
  ) => {
    const exportData = buildProductionExport();
    if (!order || !exportData || sourceAssets.length === 0) return;
    if (exportData.archivePhotos.length !== memories.length) {
      setError(
        "各物語の基準写真を1枚ずつ選んでから、制作データをダウンロードしてください。",
      );
      return;
    }
    const ready = stage === "concept" ? conceptExportReady : illustrationExportReady;
    if (!ready) {
      setError(
        stage === "concept"
          ? "写真確認を完了し、お客様が物語案を選ぶ前の工程でダウンロードしてください。"
          : "お客様の物語案選択とお支払いを確認してからダウンロードしてください。",
      );
      return;
    }
    setExportingBundle(true);
    setExportProgress(
      `選択した基準写真を準備しています（0/${exportData.archivePhotos.length}）`,
    );
    setError("");
    try {
      const [{ strToU8 }, supabase] = await Promise.all([
        import("fflate"),
        Promise.resolve(getSupabaseBrowserClient()),
      ]);
      const suffix = stage === "concept" ? "01-concept-proposal" : "02-storybook-images";
      const root = `${safeArchiveSegment(order.order_number)}-${suffix}`;
      const basePrompt = stage === "concept" ? CONCEPT_PROPOSAL_PROMPT : STORYBOOK_IMAGE_PROMPT;
      const prompt = order.customer_locale === "en"
        ? `${basePrompt}\n\nOutput language for this order: English. Write all customer-facing story titles, concepts, summaries and captions in natural English. This overrides Japanese-language output instructions above. Keep the requested JSON keys and format.`
        : basePrompt;
      const startHere =
        stage === "concept"
          ? [
              "STEP 1 · A/B物語案を作るデータです。",
              "1. order.jsonとstoriesフォルダを確認します。",
              "2. 各storyフォルダには、管理者が選んだ基準写真が1枚だけ入っています。未選択写真は構成案に使用しません。",
              "3. このZIPと02_PROMPT_CONCEPT_PROPOSAL.txtをAIへ添付します。",
              "4. 返されたA/B案のタイトル・トーン・概要・5場面を管理画面へ入力します。",
              "5. この段階では画像や動画生成プロンプトを作りません。",
            ].join("\n")
          : [
              "STEP 2 · 顧客確認用の絵本ページを作るデータです。",
              "1. order.jsonのselected_conceptを確認します。",
              "2. 各storyフォルダには、管理者が選んだ基準写真が1枚だけ入っています。未選択写真は制作に使用しません。",
              "3. AIへorder.json、style_reference.png（画風基準画像・別途用意）、対象のstoryフォルダを添付し、01から05まで順番に制作します。",
              "4. 02_PROMPT_STORYBOOK_IMAGES.txtをそのまま依頼文として使います。",
              "5. 完成した5枚を管理画面へアップロードし、顧客確認へ公開します。",
              "6. この段階では動画生成プロンプトを作りません。",
            ].join("\n");
      const orderJson =
        stage === "concept"
          ? {
              schema_version: "wan-memory-concept-proposal-input-1.0",
              exported_at: new Date().toISOString(),
              job: exportData.productionData.job,
              style: exportData.productionData.style,
              stories: exportData.productionData.stories,
              memories: exportData.productionData.memories,
              source_photos: exportData.productionData.source_photos,
              people_policy: exportData.productionData.people_policy,
              additional_customer_requests:
                exportData.productionData.additional_customer_requests,
              requested_output: "concept_a_and_b_for_admin_form",
            }
          : exportData.productionData;
      const files: Record<string, Uint8Array> = {
        [`${root}/01_START_HERE.txt`]: strToU8(startHere),
        [`${root}/02_PROMPT_${stage === "concept" ? "CONCEPT_PROPOSAL" : "STORYBOOK_IMAGES"}.txt`]:
          strToU8(prompt),
        [`${root}/order.json`]: strToU8(
          JSON.stringify(orderJson, null, 2),
        ),
        [`${root}/photo-manifest.json`]: strToU8(
          JSON.stringify(exportData.manifest, null, 2),
        ),
      };
      for (let index = 0; index < exportData.archivePhotos.length; index += 1) {
        const item = exportData.archivePhotos[index];
        setExportProgress(
          `選択した基準写真を準備しています（${index + 1}/${exportData.archivePhotos.length}）`,
        );
        const { data, error: downloadError } = await supabase.storage
          .from("order-assets")
          .download(item.asset.storage_path);
        if (downloadError || !data)
          throw new Error(`${item.asset.original_filename} download failed`, {
            cause: downloadError,
          });
        files[`${root}/${item.archivePath}`] = new Uint8Array(
          await data.arrayBuffer(),
        );
      }
      setExportProgress("ZIPファイルを作成しています…");
      await saveOperatorZip(files, `${root}.zip`);
      setNotice(
        stage === "concept"
          ? "A/B物語案作成用のJSON・写真・依頼文をまとめました。"
          : "絵本ページ画像制作用の選択案・JSON・写真・依頼文をまとめました。",
      );
    } catch (bundleError) {
      console.error(bundleError);
      setError(
        "元写真の取得を完了できませんでした。通信状態を確認して、もう一度お試しください。",
      );
    } finally {
      setExportProgress("");
      setExportingBundle(false);
    }
  };

  const downloadCharacterBundle = async () => {
    if (!plan.includesWebsite) return;
    const exportData = buildProductionExport();
    if (!order || !exportData || sourceAssets.length === 0) {
      setError("キャラクター制作には、注文情報と元写真が1枚以上必要です。");
      return;
    }
    setExportingBundle(true);
    setExportProgress(`キャラクター用写真を準備しています（0/${sourceAssets.length}）`);
    setError("");
    try {
      const [{ strToU8 }, supabase] = await Promise.all([
        import("fflate"),
        Promise.resolve(getSupabaseBrowserClient()),
      ]);
      const root = `${safeArchiveSegment(order.order_number)}-website-character`;
      const characterJson = {
        schema_version: "wan-memory-website-character-input-1.3",
        exported_at: new Date().toISOString(),
        job: {
          id: order.order_number,
          pet_name: order.pet_name,
          breed: order.breed,
          age_text: order.age_text,
          personality: order.personality,
        },
        website_character_style: {
          reference_file: "website-character-style-reference.png",
          reference_role: "style_and_pose_layout_only_not_dog_identity",
          preserve_customer_identity_over_style_reference: true,
          do_not_copy_reference_background_or_edge_fragments: true,
          medium: "luminous Japanese picture-book watercolor",
          proportions: "natural dog proportions; readable at small website size",
          background: "transparent RGBA",
          accessory_policy: {
            preserve_visible_collar_necklace_and_pendant: true,
            exclude_harness_from_all_frames: true,
            exclude_leash_handle_and_leash_clip_from_all_frames: true,
          },
          layout: { columns: 4, rows: 3, frame_count: 12 },
          frame_safety: {
            transparent_gutter_percent: 8,
            keep_all_opaque_pixels_inside_safe_area: true,
            forbid_cross_cell_bleed: true,
            forbid_colored_edge_halo: true,
            forbid_fake_transparency_pattern: true,
          },
        },
        character_identity: {
          selected_appearance_description: productionFields.selectedAppearanceDescription,
          owner_locked_traits: productionFields.ownerLockedTraits,
          preferred_identity_photo_ids: productionFields.selectedAppearancePhotoIds,
          primary_face_photo_id: productionFields.primaryFacePhotoId,
          primary_body_photo_id: productionFields.primaryBodyPhotoId,
          side_tail_photo_id: productionFields.sideTailPhotoId,
        },
        reference_photos: exportData.allArchivePhotos.map((photo) => ({
          asset_id: photo.asset.id,
          filename: photo.archiveFilename,
          archive_path: `reference-photos/${photo.archiveFilename}`,
          roles: photo.roles,
        })),
        requested_output: {
          asset_type: "website_character_sprite",
          filename: "website-character-sprite.png",
          customer_review_required: false,
          admin_only: true,
          apply_to_private_website_automatically: true,
          required_checks: [
            "style_reference_without_identity_transfer",
            "isolated_frame_preview",
            "black_background",
            "white_background",
            "magenta_background",
            "transparent_edge",
            "cross_cell_bleed",
          ],
        },
      };
      const characterStyleResponse = await fetch("/operator-assets/website-character-style-reference.png");
      if (!characterStyleResponse.ok) throw new Error("Character style reference could not be loaded");
      const characterStyleBytes = new Uint8Array(await characterStyleResponse.arrayBuffer());
      const files: Record<string, Uint8Array> = {
        [`${root}/website-character-style-reference.png`]: characterStyleBytes,
        [`${root}/01_START_HERE.txt`]: strToU8([
          "OPTIONAL · いつでも作れるホームページキャラクターです。",
          "1. order.json、reference-photos、website-character-style-reference.pngをAIへ添付します。見本は画風・ポーズ用で、愛犬の外見はお客様の写真を基準にします。",
          "2. 02_PROMPT_WEBSITE_CHARACTER.txtをそのまま依頼文として使います。",
          "3. 返された4×3の透明PNGスプライトを管理画面へ登録します。",
          "4. 顧客確認には出さず、専用ホームページへ自動で反映されます。",
        ].join("\n")),
        [`${root}/02_PROMPT_WEBSITE_CHARACTER.txt`]: strToU8(WEBSITE_CHARACTER_PROMPT),
        [`${root}/order.json`]: strToU8(JSON.stringify(characterJson, null, 2)),
      };
      for (let index = 0; index < exportData.allArchivePhotos.length; index += 1) {
        const item = exportData.allArchivePhotos[index];
        setExportProgress(`キャラクター用写真を準備しています（${index + 1}/${sourceAssets.length}）`);
        const { data, error: downloadError } = await supabase.storage
          .from("order-assets")
          .download(item.asset.storage_path);
        if (downloadError || !data) throw downloadError ?? new Error("download failed");
        files[`${root}/reference-photos/${item.archiveFilename}`] = new Uint8Array(await data.arrayBuffer());
      }
      setExportProgress("キャラクター制作ZIPを作成しています…");
      await saveOperatorZip(files, `${root}.zip`);
      setNotice("ホームページキャラクター用のJSON・写真・専用プロンプトをまとめました。");
    } catch (bundleError) {
      console.error(bundleError);
      setError("キャラクター制作データを準備できませんでした。もう一度お試しください。");
    } finally {
      setExportProgress("");
      setExportingBundle(false);
    }
  };

  const uploadCharacterSprite = async () => {
    if (!plan.includesWebsite || !order || !characterSpriteFile) return;
    if (!["image/png", "image/webp"].includes(characterSpriteFile.type)) {
      setError("キャラクター画像は透明PNGまたはWebPを選択してください。");
      return;
    }
    setSaving(true);
    setError("");
    const supabase = getSupabaseBrowserClient();
    const extension = characterSpriteFile.type === "image/webp" ? "webp" : "png";
    const path = `admin/${order.id}/character/website-character-${crypto.randomUUID()}.${extension}`;
    const { error: uploadError } = await supabase.storage
      .from("order-assets")
      .upload(path, characterSpriteFile, { contentType: characterSpriteFile.type, upsert: false });
    if (uploadError) {
      setError("キャラクタースプライトをアップロードできませんでした。");
      setSaving(false);
      return;
    }
    const { data, error: registerError } = await supabase.rpc("admin_register_character_sprite", {
      p_order_id: order.id,
      p_storage_path: path,
      p_original_filename: characterSpriteFile.name,
      p_mime_type: characterSpriteFile.type,
      p_file_size: characterSpriteFile.size,
    });
    if (registerError || !data) {
      await supabase.storage.from("order-assets").remove([path]);
      setError("キャラクタースプライトを登録できませんでした。");
      setSaving(false);
      return;
    }
    const replacedPath = (data as { replaced_storage_path?: string | null }).replaced_storage_path;
    if (replacedPath) await supabase.storage.from("order-assets").remove([replacedPath]);
    setCharacterSpriteFile(null);
    setCharacterSpriteInputKey((current) => current + 1);
    setNotice("キャラクターを登録しました。顧客確認を行わず、専用ホームページへ自動反映されます。");
    await loadDetails(order.id);
    setSaving(false);
  };

  const deleteCharacterSprite = async () => {
    if (!plan.includesWebsite || !characterSprite || !order || !window.confirm("登録中のホームページキャラクターを削除しますか？")) return;
    setSaving(true);
    const supabase = getSupabaseBrowserClient();
    const { data: storagePath, error: deleteError } = await supabase.rpc("admin_delete_character_sprite", { p_asset_id: characterSprite.id });
    if (deleteError) setError("キャラクターを削除できませんでした。");
    else {
      if (storagePath) await supabase.storage.from("order-assets").remove([storagePath as string]);
      setNotice("ホームページキャラクターを削除しました。");
      await loadDetails(order.id);
    }
    setSaving(false);
  };

  const downloadLineStickerBundle = async () => {
    if (!plan.includesLineStickers) return;
    if (!order || !characterSprite) {
      setError("先に完成したホームページキャラクターを登録してください。");
      return;
    }
    setExportingBundle(true);
    setExportProgress("登録済みキャラクターを準備しています…");
    setError("");
    try {
      const [{ strToU8 }, supabase] = await Promise.all([
        import("fflate"),
        Promise.resolve(getSupabaseBrowserClient()),
      ]);
      const { data, error: downloadError } = await supabase.storage
        .from("order-assets")
        .download(characterSprite.storage_path);
      if (downloadError || !data) throw downloadError ?? new Error("download failed");
      const root = `${safeArchiveSegment(order.order_number)}-line-stickers`;
      const manifest = {
        schema_version: "wan-memory-line-sticker-input-3.0",
        exported_at: new Date().toISOString(),
        order_number: order.order_number,
        pet_name: order.pet_name,
        source_asset: "website-character-sprite.png",
        included_benefit: {
          customer_price_jpy: 0,
          reference_value_jpy: 1480,
          customer_revision_available: false,
        },
        phrases: [
          "おはようわん",
          "ありがとうわん",
          "おつかれわん",
          "了解わん！",
          "ごめんわん",
          "おやすみわん",
          "だいすきわん",
          "またねわん",
        ],
        phrase_style: {
          suffix: "わん",
          lettering: "bold rounded Japanese with white inner and light-sky-blue outer outline",
          preview_layout: "4_columns_x_2_rows",
          pose_policy: "one approved 4x2 preview, then exact extraction without redrawing",
          style_reference: "line-sticker-style-reference.png",
        },
        line_creator_market: {
          sticker_count: 8,
          sticker_max_pixels: "370x320",
          main_pixels: "240x240",
          tab_pixels: "96x74",
          transparent_png: true,
        },
        consent: {
          status: lineStickerDelivery?.consented_at ? "accepted" : "awaiting_consent",
          version: lineStickerDelivery?.consent_version ?? null,
          accepted_at: lineStickerDelivery?.consented_at ?? null,
          sales_revenue_owner: "WAN MEMORY",
        },
      };
      const styleReferenceResponse = await fetch(
        "/operator-assets/line-sticker-style-reference.png",
      );
      if (!styleReferenceResponse.ok) {
        throw new Error("LINE sticker style reference could not be loaded");
      }
      const styleReferenceBytes = new Uint8Array(
        await styleReferenceResponse.arrayBuffer(),
      );
      const files: Record<string, Uint8Array> = {
        [`${root}/01_START_HERE.txt`]: strToU8([
          "現在プランに無料で含めているLINEスタンプ8種類の制作データです。",
          lineStickerDelivery?.consented_at
            ? "顧客同意：取得済み。"
            : "顧客同意：未取得。事前制作は可能ですが、完成データの登録・LINEへの申請・販売は同意取得後に行ってください。",
          "1. website-character-sprite.pngを注文キャラクターの基準画像として使います。",
          "2. line-sticker-style-reference.pngを文字・アクション・輪郭・余白の見本として使います。",
          "3. 02_PROMPT_LINE_STICKERS.txtをそのまま依頼文として使います。",
          "4. 4×2のpreview.pngを作り、承認した同じ絵から登録用PNGを切り出します。個別に描き直しません。",
          "5. preview.pngとLINE登録用ZIPを管理画面へ保存します。",
          "6. 顧客への修正確認は行いません。",
        ].join("\n")),
        [`${root}/02_PROMPT_LINE_STICKERS.txt`]: strToU8(LINE_STICKER_PROMPT),
        [`${root}/line-sticker-style-reference.png`]: styleReferenceBytes,
        [`${root}/manifest.json`]: strToU8(JSON.stringify(manifest, null, 2)),
        [`${root}/website-character-sprite.png`]: new Uint8Array(
          await data.arrayBuffer(),
        ),
      };
      setExportProgress("LINEスタンプ制作ZIPを作成しています…");
      await saveOperatorZip(files, `${root}.zip`);
      setNotice("登録済みキャラクターとLINEスタンプ制作プロンプトをまとめました。");
    } catch (bundleError) {
      console.error(bundleError);
      setError("LINEスタンプ制作データを準備できませんでした。");
    } finally {
      setExportProgress("");
      setExportingBundle(false);
    }
  };

  const uploadLineStickerDelivery = async () => {
    if (!plan.includesLineStickers || !order || !lineStickerPreviewFile) return;
    if (!lineStickerDelivery?.consented_at) {
      setError("お客様のLINEスタンプ制作・販売への同意が必要です。");
      return;
    }
    if (!["image/png", "image/webp", "image/jpeg"].includes(lineStickerPreviewFile.type)) {
      setError("プレビューはPNG、WebP、JPEGを選択してください。");
      return;
    }
    if (lineStickerPackageFile && !lineStickerPackageFile.name.toLowerCase().endsWith(".zip")) {
      setError("登録用データはZIPファイルを選択してください。");
      return;
    }
    setSaving(true);
    setError("");
    const supabase = getSupabaseBrowserClient();
    const previewExtension = lineStickerPreviewFile.type === "image/webp"
      ? "webp"
      : lineStickerPreviewFile.type === "image/jpeg"
        ? "jpg"
        : "png";
    const previewPath = `${order.user_id}/${order.id}/line-stickers/preview/preview-${crypto.randomUUID()}.${previewExtension}`;
    const packagePath = lineStickerPackageFile
      ? `admin/${order.id}/line-stickers/package/line-stickers-${crypto.randomUUID()}.zip`
      : null;
    const uploadedPaths: string[] = [];
    try {
      const { error: previewUploadError } = await supabase.storage
        .from("order-assets")
        .upload(previewPath, lineStickerPreviewFile, {
          contentType: lineStickerPreviewFile.type,
          upsert: false,
        });
      if (previewUploadError) throw previewUploadError;
      uploadedPaths.push(previewPath);

      if (lineStickerPackageFile && packagePath) {
        const { error: packageUploadError } = await supabase.storage
          .from("order-assets")
          .upload(packagePath, lineStickerPackageFile, {
            contentType: "application/zip",
            upsert: false,
          });
        if (packageUploadError) throw packageUploadError;
        uploadedPaths.push(packagePath);
      }

      const { data, error: registerError } = await supabase.rpc(
        "admin_register_line_sticker_delivery",
        {
          p_order_id: order.id,
          p_preview_storage_path: previewPath,
          p_preview_original_filename: lineStickerPreviewFile.name,
          p_preview_mime_type: lineStickerPreviewFile.type,
          p_preview_file_size: lineStickerPreviewFile.size,
          p_package_storage_path: packagePath,
          p_package_original_filename: lineStickerPackageFile?.name ?? null,
          p_package_mime_type: lineStickerPackageFile ? "application/zip" : null,
          p_package_file_size: lineStickerPackageFile?.size ?? null,
        },
      );
      if (registerError || !data) throw registerError ?? new Error("register failed");
      const result = data as {
        replaced_preview_storage_path?: string | null;
        replaced_package_storage_path?: string | null;
      };
      const replacedPaths = [
        result.replaced_preview_storage_path,
        result.replaced_package_storage_path,
      ].filter((path): path is string => Boolean(path));
      if (replacedPaths.length) {
        await supabase.storage.from("order-assets").remove(replacedPaths);
      }
      setLineStickerPreviewFile(null);
      setLineStickerPackageFile(null);
      setLineStickerInputKey((current) => current + 1);
      setNotice("LINEスタンプの完成データを保存し、お客様の制作室へ表示しました。");
      await loadDetails(order.id);
    } catch (uploadError) {
      console.error(uploadError);
      if (uploadedPaths.length) {
        await supabase.storage.from("order-assets").remove(uploadedPaths);
      }
      setError("LINEスタンプの完成データを保存できませんでした。");
    } finally {
      setSaving(false);
    }
  };

  const updateLineStickerStatus = async () => {
    if (!plan.includesLineStickers || !order || !lineStickerPreview || saving) return;
    const storeUrl = lineStickerStatus === "on_sale" ? lineStickerStoreUrl.trim() : null;
    if (lineStickerStatus === "on_sale" && (!storeUrl || !/^https:\/\/(store\.line\.me|line\.me)\//.test(storeUrl))) {
      setError("販売中にする場合は、有効なLINE STORE URLを入力してください。");
      return;
    }
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const supabase = getSupabaseBrowserClient();
      const { error: updateError } = await supabase.rpc("admin_update_line_sticker_status", {
        p_order_id: order.id,
        p_status: lineStickerStatus,
        p_store_url: storeUrl,
      });
      if (updateError) throw new Error("LINEスタンプの状態を更新できませんでした。");
      if (lineStickerStatus === "on_sale") {
        const body = `${order.pet_name}ちゃんのLINEスタンプがLINEの審査を通過し、ご購入いただけるようになりました！\n\nスタンプの販売価格は基本価格に設定しています。ご購入時にはLINE STOREに表示される料金がかかりますので、価格をご確認のうえお求めください。\n\nこちらからご覧いただけます。\n${storeUrl}`;
        // Check the saved conversation, so repeated saves do not resend this announcement.
        const { data: existing, error: lookupError } = await supabase.from("messages").select("id").eq("order_id", order.id).eq("body", body).limit(1);
        if (lookupError) throw new Error("販売状態は保存しましたが、案内の送信確認に失敗しました。もう一度保存してください。");
        if (!existing?.length) {
          const result = await notifyCustomerByMessage(order.id, body);
          if (!result.saved) throw new Error("販売状態は保存しましたが、案内メッセージを送信できませんでした。もう一度保存してください。");
          setNotice(result.notificationSent ? "販売状態を保存し、お客様へ購入案内を送信しました。" : "販売状態と購入案内メッセージを保存しました。新着メールは送信できませんでした。");
        } else {
          setNotice("販売状態を保存しました。この購入案内は送信済みです。");
        }
      } else {
        setNotice("LINEスタンプの公開状態を更新しました。");
      }
      await loadDetails(order.id);
    } catch (error) {
      setError(error instanceof Error ? error.message : "LINEスタンプの状態を更新できませんでした。");
    } finally {
      setSaving(false);
    }
  };

  const downloadRunwayBundle = async () => {
    const exportData = buildProductionExport();
    if (!order || !exportData || !runwayExportReady) {
      setError(
        "5枚の絵本ページをお客様が承認するとダウンロードできます。",
      );
      return;
    }
    setExportingBundle(true);
    setExportProgress(`承認画像を準備しています（0/${sceneStills.length}）`);
    setError("");
    try {
      const [{ strToU8 }, supabase] = await Promise.all([
        import("fflate"),
        Promise.resolve(getSupabaseBrowserClient()),
      ]);
      const root = `${safeArchiveSegment(order.order_number)}-03-video-prompts`;
      const runwayData = {
        schema_version: "wan-memory-video-prompt-input-4.2",
        exported_at: new Date().toISOString(),
        job: exportData.productionData.job,
        style: exportData.productionData.style,
        production_protocol: exportData.productionData.production_protocol,
        selected_concept: exportData.productionData.selected_concept,
        stories: exportData.productionData.stories,
        transition_rules: exportData.productionData.transition_rules,
        transitions: exportData.productionData.transitions,
        output_plan: {
          story_count: 5,
          video_clip_count: 5,
          story_model: "video_generation_ai",
          story_duration_seconds: 5,
          total_story_video_seconds: 25,
          story_duration_policy:
            "all_stories=5s single continuous clip; no expanded-story selection",
          transition_video_count: 0,
          transition_page_count: 0,
          final_editing:
            "Use one continuous clip per story. Do not split stories into takes. Use a direct curved page turn only between different stories. Do not create or insert bridge backgrounds or bridge videos.",
        },
        approved_at: order.stills_approved_at,
      };
      const files: Record<string, Uint8Array> = {
        [`${root}/01_START_HERE.txt`]: strToU8(
          [
            "STEP 3 · 顧客承認後の動画制作データです。",
            "1. order.jsonとapproved-pagesの5枚をAIへ添付します。",
            "2. 02_PROMPT_VIDEO.txtをそのまま依頼文として使います。",
            "3. AIがStory用の動画生成プロンプトを合計5本作ります。5物語すべて各5秒です。メインエピソードの選択、接続背景、接続映像はありません。",
            "4. 各物語を複数takeに分けず、1本の5秒動画の中で setup → action → response/settle の流れを作ります。5場面で同じ動きやカメラ演出を繰り返しません。",
            "5. 動画生成AIでStory 5本を、すべて5秒で制作します。",
            "6. 完成した5本を管理画面の各物語1本スロットへ登録します。物語間のページめくりは自動編集されます。",
          ].join("\n"),
        ),
        [`${root}/02_PROMPT_VIDEO.txt`]: strToU8(RUNWAY_PROMPT_REQUEST),
        [`${root}/order.json`]: strToU8(
          JSON.stringify(runwayData, null, 2),
        ),
      };
      for (let index = 0; index < sceneStills.length; index += 1) {
        const asset = sceneStills[index];
        setExportProgress(
          `承認画像を準備しています（${index + 1}/${sceneStills.length}）`,
        );
        const { data, error: downloadError } = await supabase.storage
          .from("order-assets")
          .download(asset.storage_path);
        if (downloadError || !data) throw downloadError ?? new Error("download failed");
        const filename = archivePhotoName(asset, index, "approved_story_page");
        files[`${root}/approved-pages/${filename}`] = new Uint8Array(
          await data.arrayBuffer(),
        );
      }
      setExportProgress("ZIPファイルを作成しています…");
      await saveOperatorZip(files, `${root}.zip`);
      setNotice("顧客承認済み画像・動画生成AI用の依頼文・制作JSONをまとめました。");
    } catch (bundleError) {
      console.error(bundleError);
      setError("承認画像の取得を完了できませんでした。もう一度お試しください。");
    } finally {
      setExportProgress("");
      setExportingBundle(false);
    }
  };

  const changePhotoAnalysisStatus = async (nextStatus: PhotoAnalysisStatus) => {
    if (!order) return false;
    if (
      nextStatus === "approved" &&
      !window.confirm(
        "物語と写真を承認しますか？ 写真変更の許可中であれば、承認と同時に変更権限も閉じます。",
      )
    )
      return false;
    setSaving(true);
    setError("");
    const { error: statusError } = await getSupabaseBrowserClient().rpc(
      "admin_set_photo_analysis_status",
      {
        p_order_id: order.id,
        p_status: nextStatus,
      },
    );
    if (statusError) {
      setError(
        "写真確認の状態を変更できませんでした。現在の状態と入力内容をご確認ください。",
      );
      setSaving(false);
      return false;
    } else {
      setNotice(
        nextStatus === "approved"
          ? "物語ごとの基準写真を承認しました。次の制作工程へ進めます。"
          : "制作素材の確認状態を更新し、操作履歴へ記録しました。",
      );
      await loadOrders();
    }
    setSaving(false);
    return true;
  };

  const setSourcePhotoChangeOpen = async (open: boolean) => {
    if (!order || saving) return;
    if (
      open &&
      !window.confirm(
        "このお客様の写真・文章変更を許可しますか？ 決済・制作状況にかかわらず写真の追加・削除と物語文の修正ができ、変更後はSTORY SOURCE REVIEWの再承認が必要になります。",
      )
    )
      return;
    setSaving(true);
    setError("");
    const { error: permissionError } = await getSupabaseBrowserClient().rpc(
      "admin_set_source_photo_change_open",
      {
        p_order_id: order.id,
        p_open: open,
      },
    );
    if (permissionError) {
      setError("写真変更の許可状態を更新できませんでした。");
    } else {
      const notification = open
        ? await notifyCustomerByMessage(
            order.id,
            order.customer_locale === "en"
              ? "You can now update your photos and captions from your studio. We’ll review your changes before continuing."
              : "写真と物語文の変更を受け付けられる状態にしました。現在の決済・制作状況にかかわらず、制作室から写真の追加・削除と文章の修正ができます。変更後は担当者が内容を再確認します。",
          )
        : null;
      setNotice(
        open
          ? notification?.saved
            ? notification.notificationSent
              ? "写真変更を許可し、お客様へチャットとメールでお知らせしました。"
              : "写真変更を許可し、チャットでお知らせしました。メール通知は送れませんでした。"
            : "写真変更を許可しましたが、お客様への通知に失敗しました。チャットから手動でお知らせしてください。"
          : "お客様の写真変更許可を終了しました。",
      );
      await Promise.all([loadOrders(), loadDetails(order.id)]);
    }
    setSaving(false);
  };

  const makeAdminStoryPhotoPrimary = async (
    memory: OrderMemory,
    asset: OrderAsset,
  ) => {
    if (!order || !canManageStorySources || saving) return;
    setSaving(true);
    setError("");
    const { error: primaryError } = await getSupabaseBrowserClient().rpc(
      "admin_set_memory_primary_photo",
      {
        p_order_id: order.id,
        p_memory_id: memory.id,
        p_asset_id: asset.id,
      },
    );
    if (primaryError) {
      setError(
        "基準写真を変更できませんでした。写真確認の承認状態をご確認ください。",
      );
    } else {
      setNotice(`「${memory.title}」の基準写真を変更しました。`);
      await Promise.all([loadOrders(), loadDetails(order.id)]);
    }
    setSaving(false);
  };

  // The status only moves to needs_customer_input when the message is actually
  // sent, so the customer never sees "追加確認が必要" before the explanation.
  const prepareCustomerInputMessage = () => {
    if (!order) return;
    setMessageDraft((current) =>
      current.trim()
        ? current
        : [
            "お写真とお申し込み内容を確認しました。",
            "制作を進める前に、追加で確認させていただきたいことがあります。",
            "",
            "【確認したい内容】",
            "",
          ].join("\n"),
    );
    setCustomerInputPending(true);
    setMobileChatOpen(true);
    setError("");
    window.requestAnimationFrame(() => {
      messageComposerRef.current?.focus();
    });
  };

  const cancelCustomerInputRequest = () => {
    setCustomerInputPending(false);
    setNotice(
      "追加確認の連絡を取りやめました。写真確認の状態は変わっていません。",
    );
  };

  const selectVideo = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    if (file && videoMode === "final" && !plan.includesWebsite && file.type !== "video/mp4") {
      event.target.value = "";
      setVideoFile(null);
      setError("動画プランの完成映像はMP4ファイルを選択してください。");
      return;
    }
    setVideoFile(file);
    setVideoChecked(false);
    setError("");
  };

  const clearVideo = () => {
    setVideoFile(null);
    setVideoChecked(false);
    setVideoInputKey((current) => current + 1);
  };

  const uploadVideo = async () => {
    if (!videoFile || !order || !videoChecked) return;
    if (videoMode === "final" && !plan.includesWebsite && videoFile.type !== "video/mp4") {
      setError("動画プランの完成映像はMP4ファイルを選択してください。");
      return;
    }
    if (
      (videoMode === "review" && !canUploadReview) ||
      (videoMode === "final" && !canUploadFinal)
    ) {
      setError(
        videoMode === "review"
          ? "確認映像は、映像制作または修正対応の工程で公開できます。"
          : "最終納品の前に、進行状況を『最終確認をしています』へ変更してください。",
      );
      return;
    }
    setSaving(true);
    setError("");
    const supabase = getSupabaseBrowserClient();
    const category = videoMode === "review" ? "review_video" : "final_video";
    const folder = videoMode === "review" ? "review" : "delivery";
    const path = `${order.user_id}/${order.id}/${folder}/${category}-${crypto.randomUUID()}.${safeExtension(videoFile)}`;
    const mimeType = videoFile.type || "video/mp4";
    const { error: uploadError } = await supabase.storage
      .from("order-assets")
      .upload(path, videoFile, { contentType: mimeType, upsert: false });
    if (uploadError) {
      setError("映像をアップロードできませんでした。");
      setSaving(false);
      return;
    }

    const { data: assetId, error: assetError } = await supabase.rpc(
      "admin_register_video_asset",
      {
        p_order_id: order.id,
        p_category: category,
        p_storage_path: path,
        p_original_filename: videoFile.name,
        p_mime_type: mimeType,
        p_file_size: videoFile.size,
      },
    );
    if (assetError || !assetId) {
      await supabase.storage.from("order-assets").remove([path]);
      setError(
        "映像情報を登録できませんでした。現在の制作工程をご確認ください。",
      );
      setSaving(false);
      return;
    }

    if (videoMode === "final") {
      const { error: deliveryError } = await supabase.rpc(
        "admin_deliver_order",
        {
          p_order_id: order.id,
          p_asset_id: assetId,
          p_title: deliveryTitle.trim() || `${order.pet_name}の動く絵本`,
          p_customer_message: deliveryMessage.trim() || null,
        },
      );
      if (deliveryError) {
        clearVideo();
        await loadDetails(order.id);
        setError(
          "映像は登録済みですが、納品処理だけ完了できませんでした。下の「登録済み映像で納品を再試行」から再利用できます。",
        );
        setSaving(false);
        return;
      }
      const notification = await notifyFinalDelivery(order);
      const deliveredItems = plan.includesWebsite ? "完成映像と専用サイト" : "完成映像";
      setNotice(
        notification.saved
          ? notification.notificationSent
            ? `${deliveredItems}を納品し、お客様へ案内メッセージと通知メールを送りました。`
            : `${deliveredItems}を納品し、案内メッセージを送りました。通知メールは送れませんでした。`
          : `${deliveredItems}を納品しましたが、案内メッセージを送れませんでした。チャットから手動でお知らせしてください。`,
      );
    } else {
      const notification = await notifyReviewVideoPublished(order.id);
      setNotice(
        notification.saved
          ? notification.notificationSent
            ? "完成前の確認映像を公開し、お客様へチャットとメールでお知らせしました。"
            : "完成前の確認映像を公開し、チャットでお知らせしました。メール通知は送れませんでした。"
          : "完成前の確認映像を公開しましたが、お客様への通知に失敗しました。チャットから手動でお知らせしてください。",
      );
    }
    clearVideo();
    await Promise.all([loadOrders(), loadDetails(order.id)]);
    setSaving(false);
  };

  const retryDelivery = async (asset: OrderAsset) => {
    if (!order || !canUploadFinal) return;
    if (!plan.includesWebsite && asset.mime_type !== "video/mp4") {
      setError("動画プランの最終納品にはMP4映像を登録してください。");
      return;
    }
    if (
      !window.confirm(
        `${order.pet_name}ちゃんへ「${asset.original_filename}」を最終納品しますか？`,
      )
    )
      return;
    setSaving(true);
    setError("");
    const { error: deliveryError } = await getSupabaseBrowserClient().rpc(
      "admin_deliver_order",
      {
        p_order_id: order.id,
        p_asset_id: asset.id,
        p_title: deliveryTitle.trim() || `${order.pet_name}の動く絵本`,
        p_customer_message: deliveryMessage.trim() || null,
      },
    );
    if (deliveryError)
      setError(
        "登録済み映像での納品を完了できませんでした。入金・顧客承認・未対応修正をご確認ください。",
      );
    else {
      const notification = await notifyFinalDelivery(order);
      setNotice(
        notification.saved
          ? notification.notificationSent
            ? "登録済みの完成映像で納品し、お客様へ案内メッセージと通知メールを送りました。"
            : "登録済みの完成映像で納品し、案内メッセージを送りました。通知メールは送れませんでした。"
          : "登録済みの完成映像で納品しましたが、案内メッセージを送れませんでした。チャットから手動でお知らせしてください。",
      );
      await Promise.all([loadOrders(), loadDetails(order.id)]);
    }
    setSaving(false);
  };

  const uploadSceneStill = async (
    memory: OrderMemory,
    sceneSortOrder: number,
  ) => {
    const stillFile = stillFiles[memory.id];
    if (!order || !stillFile || !canPrepareStills) return;
    const title = memory.title.trim();
    const caption = (stillCaptions[memory.id] ?? "").trim();
    if (!caption) {
      setError("この場面に表示する物語の文章を入力してください。");
      return;
    }
    try {
      const { width, height } = await readImageDimensions(stillFile);
      const ratio = width / height;
      if (Math.abs(ratio - 16 / 9) > 0.025) {
        setError(
          `絵本ページは16:9の画像を選んでください。選択中の画像は${width}×${height}pxです。`,
        );
        return;
      }
    } catch {
      setError("画像サイズを確認できませんでした。JPG・PNG・WebPを選び直してください。");
      return;
    }
    setSaving(true);
    setError("");
    const supabase = getSupabaseBrowserClient();
    const extension =
      stillFile.name
        .split(".")
        .pop()
        ?.toLowerCase()
        .replace(/[^a-z0-9]/g, "") || "jpg";
    const path = `${order.user_id}/${order.id}/stills/scene_still-${crypto.randomUUID()}.${extension}`;
    const mimeType = stillFile.type || "image/jpeg";
    const { error: uploadError } = await supabase.storage
      .from("order-assets")
      .upload(path, stillFile, { contentType: mimeType, upsert: false });
    if (uploadError) {
      setError("絵本ページをアップロードできませんでした。");
      setSaving(false);
      return;
    }
    const { data: stillAssetId, error: registerError } = await supabase.rpc(
      "admin_register_scene_still",
      {
        p_order_id: order.id,
        p_storage_path: path,
        p_original_filename: stillFile.name,
        p_mime_type: mimeType,
        p_file_size: stillFile.size,
        p_scene_title: title,
        p_scene_sort_order: sceneSortOrder,
      },
    );
    if (registerError || !stillAssetId) {
      await supabase.storage.from("order-assets").remove([path]);
      setError(
        "絵本ページを登録できませんでした。入金・同意・現在の工程をご確認ください。",
      );
      setSaving(false);
      return;
    }
    const { error: captionError } = await supabase.rpc(
      "admin_update_scene_caption",
      {
        p_asset_id: stillAssetId as string,
        p_story_caption: caption,
      },
    );
    if (captionError) {
      await supabase.rpc("admin_delete_scene_still", {
        p_asset_id: stillAssetId as string,
      });
      await supabase.storage.from("order-assets").remove([path]);
      setError("物語の文章を保存できませんでした。もう一度お試しください。");
      setSaving(false);
      return;
    }
    setStillFiles((current) => ({ ...current, [memory.id]: null }));
    setStillCaptions((current) => ({ ...current, [memory.id]: "" }));
    setStillInputKeys((current) => ({
      ...current,
      [memory.id]: (current[memory.id] ?? 0) + 1,
    }));
    setNotice(
      "絵本ページと文章を追加しました。公開ボタンを押すまでお客様には表示されません。",
    );
    await loadDetails(order.id);
    setSaving(false);
  };

  const saveSceneCaption = async (asset: OrderAsset) => {
    if (!canPrepareStills) return;
    const caption = (captionDrafts[asset.id] ?? "").trim();
    if (!caption) {
      setError("物語の文章を入力してください。");
      return;
    }
    setSaving(true);
    setError("");
    const { error: captionError } = await getSupabaseBrowserClient().rpc(
      "admin_update_scene_caption",
      { p_asset_id: asset.id, p_story_caption: caption },
    );
    if (captionError) setError("物語の文章を保存できませんでした。");
    else {
      setNotice("物語の文章を保存しました。");
      await loadDetails(asset.order_id);
    }
    setSaving(false);
  };

  const grantComplimentary = async () => {
    if (!order || !complimentaryReason.trim()) return;
    if (
      !window.confirm(
        `${order.order_number} を無料で進行しますか？\n請求は行われず、金額は0円として記録されます。`,
      )
    )
      return;
    setSaving(true);
    setError("");
    const { error: compError } = await getSupabaseBrowserClient().rpc(
      "admin_grant_complimentary_order",
      { p_order_id: order.id, p_reason: complimentaryReason.trim() },
    );
    if (compError) {
      setError(
        compError.message.includes("only unpaid orders")
          ? "すでに入金・返金の記録がある注文は無料にできません。"
          : compError.message.includes("wait until the customer submits")
            ? "お客様がお申し込みを送信してから設定してください。"
            : compError.message.includes("cancelled orders")
              ? "キャンセル済みの注文は無料にできません。"
              : "無料進行に設定できませんでした。",
      );
    } else {
      setComplimentaryReason("");
      setNotice("この注文を無料進行に設定しました。制作へ進めます。");
      await loadOrders();
      await loadDetails(order.id);
    }
    setSaving(false);
  };

  const cancelOrder = async () => {
    if (!order || !cancelReason.trim()) return;
    if (
      !window.confirm(
        `${order.order_number} をキャンセルしますか？\nこの操作は取り消せません。`,
      )
    )
      return;
    setSaving(true);
    setError("");
    const { error: cancelError } = await getSupabaseBrowserClient().rpc(
      "admin_cancel_order",
      { p_order_id: order.id, p_reason: cancelReason.trim() },
    );
    if (cancelError) {
      setError(
        cancelError.message.includes("already cancelled")
          ? "この注文はすでにキャンセル済みです。"
          : cancelError.message.includes("no longer be cancelled")
            ? "納品済みの注文はキャンセルできません。"
            : "キャンセルできませんでした。",
      );
    } else {
      setCancelReason("");
      setNotice("注文をキャンセルしました。");
      await loadOrders();
      await loadDetails(order.id);
    }
    setSaving(false);
  };

  // Storage objects are removed after the rows, never before: a leftover file can
  // be cleaned up later, a row deleted against a failed purge cannot be restored.
  const removeStoragePaths = async (paths: unknown) => {
    // A `returns setof text` RPC comes back as a bare string array, but tolerate
    // the single-column-object shape too rather than silently skipping cleanup.
    const list = (Array.isArray(paths) ? paths : [])
      .map((row) => {
        if (typeof row === "string") return row;
        const value = Object.values(row ?? {}).find(
          (candidate) => typeof candidate === "string",
        );
        return typeof value === "string" ? value : "";
      })
      .filter(Boolean);
    if (list.length)
      await getSupabaseBrowserClient()
        .storage.from("order-assets")
        .remove(list);
    return list.length;
  };

  const purgeOrderFiles = async () => {
    if (!order) return;
    if (
      !window.confirm(
        `${order.order_number} のお客様の写真・映像をすべて削除しますか？\nこの操作は取り消せません。`,
      )
    )
      return;
    setSaving(true);
    setError("");
    const { data, error: purgeError } = await getSupabaseBrowserClient().rpc(
      "admin_purge_order_files",
      { p_order_id: order.id },
    );
    if (purgeError) {
      setError(
        purgeError.message.includes("cancel the order before")
          ? "先に注文をキャンセルしてください。"
          : "写真・映像を削除できませんでした。",
      );
    } else {
      const removed = await removeStoragePaths(data);
      setNotice(`お客様の写真・映像を${removed}件削除しました。`);
      await loadDetails(order.id);
    }
    setSaving(false);
  };

  const deleteOrder = async () => {
    if (!order || deleteConfirmNumber.trim() !== order.order_number) return;
    if (
      !window.confirm(
        `${order.order_number} を完全に削除しますか？\n写真・メッセージ・履歴もすべて消え、取り消せません。`,
      )
    )
      return;
    setSaving(true);
    setError("");
    const { data, error: deleteError } = await getSupabaseBrowserClient().rpc(
      "admin_delete_order",
      {
        p_order_id: order.id,
        p_reason: cancelReason.trim() || "顧客都合によるキャンセル",
      },
    );
    if (deleteError) {
      setError(
        deleteError.message.includes("payment history")
          ? "決済履歴がある注文は削除できません。写真・映像の削除をご利用ください。"
          : deleteError.message.includes("cancel the order before")
            ? "先に注文をキャンセルしてください。"
            : "注文を削除できませんでした。",
      );
      setSaving(false);
      return;
    }
    await removeStoragePaths(data);
    setDeleteConfirmNumber("");
    setCancelReason("");
    setNotice(`${order.order_number} を完全に削除しました。`);
    selectOrder("");
    await loadOrders();
    setSaving(false);
  };

  const deleteSceneStill = async (asset: OrderAsset) => {
    if (!order || !canPrepareStills) return;
    if (
      !window.confirm(
        `「${asset.scene_title ?? asset.original_filename}」を削除しますか？`,
      )
    )
      return;
    setSaving(true);
    setError("");
    const supabase = getSupabaseBrowserClient();
    const { data: storagePath, error: deleteError } = await supabase.rpc(
      "admin_delete_scene_still",
      { p_asset_id: asset.id },
    );
    if (deleteError) {
      setError("絵本ページを削除できませんでした。");
    } else {
      if (storagePath)
        await supabase.storage
          .from("order-assets")
          .remove([storagePath as string]);
      setNotice("絵本ページを削除しました。");
      await loadDetails(order.id);
    }
    setSaving(false);
  };

  const publishSceneStills = async () => {
    if (!order || !canPrepareStills || sceneStills.length === 0) return;
    setSaving(true);
    setError("");
    const supabase = getSupabaseBrowserClient();
    const { error: publishError } = await supabase.rpc(
      "admin_publish_scene_stills",
      { p_order_id: order.id },
    );
    if (publishError) {
      setError(
        "絵本ページを公開できませんでした。すべてのページに物語文があるか、入金・同意・現在の工程をご確認ください。",
      );
      setSaving(false);
      return;
    }
    const { data: sessionData } = await supabase.auth.getSession();
    const response = await fetch("/api/admin/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${sessionData.session?.access_token ?? ""}`,
      },
      body: JSON.stringify({
        orderId: order.id,
        body: "絵本ページと物語の文章を公開しました。制作室で全ページをご確認のうえ、この内容で動画制作へ進めてよいかお知らせください。",
      }),
    }).catch(() => null);
    const result = response
      ? ((await response.json().catch(() => null)) as {
          saved?: boolean;
          notificationSent?: boolean;
        } | null)
      : null;
    setNotice(
      result?.notificationSent
        ? "絵本ページをお客様へ公開し、メールでお知らせしました。"
        : "絵本ページを公開しました。メール通知は送れなかったため、必要ならメッセージでお知らせください。",
    );
    await Promise.all([loadOrders(), loadDetails(order.id)]);
    setSaving(false);
  };

  const beginStillsRevision = async () => {
    if (!order || order.status !== "stills_review" || !order.stills_change_open)
      return;
    setSaving(true);
    setError("");
    const { error: revisionError } = await getSupabaseBrowserClient().rpc(
      "admin_begin_stills_revision",
      { p_order_id: order.id },
    );
    if (revisionError)
      setError(
        "絵本ページの調整を開始できませんでした。現在の工程をご確認ください。",
      );
    else {
      setNotice(
        "絵本ページの調整を開始しました。差し替え後に、もう一度公開してください。",
      );
      await Promise.all([loadOrders(), loadDetails(order.id)]);
    }
    setSaving(false);
  };

  const uploadRenderClip = async (
    still: OrderAsset,
    file: File,
  ) => {
    if (!order || !canRenderFilm) return;
    setSaving(true);
    setError("");
    const supabase = getSupabaseBrowserClient();
    const extension =
      file.name
        .split(".")
        .pop()
        ?.toLowerCase()
        .replace(/[^a-z0-9]/g, "") || "mp4";
    // Operator namespace, never the customer's uid folder — see the note at the
    // top of supabase/migrations/202607280001_render_clips.sql.
    const path = `admin/${order.id}/clips/render_clip-${still.scene_sort_order + 1}-${crypto.randomUUID()}.${extension}`;
    const mimeType = file.type || "video/mp4";
    const { error: uploadError } = await supabase.storage
      .from("order-assets")
      .upload(path, file, { contentType: mimeType, upsert: false });
    if (uploadError) {
      setError("クリップをアップロードできませんでした。");
      setSaving(false);
      return;
    }
    const { error: registerError } = await supabase.rpc(
      "admin_register_story_render_clip",
      {
        p_order_id: order.id,
        p_storage_path: path,
        p_original_filename: file.name,
        p_mime_type: mimeType,
        p_file_size: file.size,
        p_still_asset_id: still.id,
        p_render_take: 1,
      },
    );
    if (registerError) {
      await supabase.storage.from("order-assets").remove([path]);
      setError(
        "クリップを登録できませんでした。お客様が承認した絵本ページかどうかご確認ください。",
      );
      setSaving(false);
      return;
    }
    setClipInputKey((current) => current + 1);
    setNotice(
      `「${still.scene_title ?? "場面"}」の動画を追加しました。`,
    );
    await loadDetails(order.id);
    setSaving(false);
  };

  const deleteRenderClip = async (asset: OrderAsset) => {
    if (!order || !canRenderFilm) return;
    if (
      !window.confirm(
        `「${asset.scene_title ?? asset.original_filename}」のクリップを削除しますか？`,
      )
    )
      return;
    setSaving(true);
    setError("");
    const supabase = getSupabaseBrowserClient();
    const { data: storagePath, error: deleteError } = await supabase.rpc(
      "admin_delete_render_clip",
      { p_asset_id: asset.id },
    );
    if (deleteError) {
      setError("クリップを削除できませんでした。");
    } else {
      if (storagePath)
        await supabase.storage
          .from("order-assets")
          .remove([storagePath as string]);
      setNotice("クリップを削除しました。");
      await loadDetails(order.id);
    }
    setSaving(false);
  };

  const startRender = async () => {
    if (!order || !canRenderFilm || rendering) return;
    if (!allRenderClipsReady) {
      setError(
        "5つの5秒物語クリップをすべて登録してください。",
      );
      return;
    }
    if (!filmTitle.trim()) {
      setError("映像のタイトルを入力してください。");
      return;
    }
    if (!filmEndingText.trim()) {
      setError("エンディングの文章を入力してください。");
      return;
    }

    if (requiredRenderSlots.some(({ still }) => {
      const caption = (filmCaptions[still.id] ?? still.story_caption ?? "").trim();
      return !caption || caption.length > 500 || caption.split(/\r?\n/).length > 2;
    })) {
      setError("各場面の字幕を1〜2行で入力してください（最大500文字）。");
      return;
    }
    setRendering(true);
    setError("");
    setRenderProgress("編集を準備しています…");
    const supabase = getSupabaseBrowserClient();
    const { data: sessionData } = await supabase.auth.getSession();
    const items = requiredRenderSlots.map(({ still, take }, index) => {
      const storyClip = clipByStillAndTake.get(`${still.id}:${take}`)!;
      return {
        clipAssetId: storyClip.id,
        role:
          index === 0
            ? ("intro" as const)
            : index === requiredRenderSlots.length - 1
              ? ("ending" as const)
              : ("memory" as const),
      };
    });

    try {
      const response = await fetch("/api/admin/render", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sessionData.session?.access_token ?? ""}`,
        },
        body: JSON.stringify({
          orderId: order.id,
          items,
          zooms: Object.fromEntries(items.map(item => [item.clipAssetId, clipZooms[item.clipAssetId] ?? DEFAULT_ZOOM])),
          captions: Object.fromEntries(requiredRenderSlots.map(({ still }) => [still.id, filmCaptions[still.id] ?? still.story_caption ?? ""])),
          title: filmTitle.trim(),
          kicker: filmKicker.trim(),
          endingText: filmEndingText.trim(),
          endingMark: filmEndingMark.trim(),
          bgmFile: filmBgm || null,
          letterboxPct: filmLetterbox ? filmLetterboxPct : 0,
          filmLook,
        }),
      });

      if (!response.ok || !response.body) {
        const detail = (await response.json().catch(() => null)) as {
          message?: string;
        } | null;
        setError(detail?.message ?? "編集を開始できませんでした。");
        setRenderProgress("");
        setRendering(false);
        return;
      }

      // The route streams newline-delimited JSON so the operator sees real
      // progress instead of a frozen button for several minutes.
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let failed = false;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          const event = JSON.parse(line) as RenderProgressEvent;
          if (event.type === "progress") setRenderProgress(event.message);
          else if (event.type === "done") {
            setRenderProgress("");
            setNotice(
              `編集が完了しました（約${Math.round(event.durationSeconds)}秒 · ${(event.fileSize / 1024 / 1024).toFixed(1)} MB）。内容を確認してから公開してください。`,
            );
          } else if (event.type === "error") {
            failed = true;
            setError(event.message);
            setRenderProgress("");
          }
        }
      }
      if (!failed) await loadDetails(order.id);
    } catch {
      setError("編集中に接続が切れました。もう一度お試しください。");
      setRenderProgress("");
    }
    setRendering(false);
  };

  const promoteAssembledFilm = async (asset: OrderAsset) => {
    if (!order || !canUploadReview) return;
    if (
      !window.confirm(
        `${order.pet_name}ちゃんの確認映像としてお客様に公開します。よろしいですか？`,
      )
    )
      return;
    setSaving(true);
    setError("");
    const supabase = getSupabaseBrowserClient();
    const previousPath = asset.storage_path;
    const newPath = `${order.user_id}/${order.id}/review/review_video-${crypto.randomUUID()}.mp4`;
    // Must physically leave the admin namespace before the customer can read it.
    const { error: moveError } = await supabase.storage
      .from("order-assets")
      .move(previousPath, newPath);
    if (moveError) {
      setError("映像を公開用の場所へ移動できませんでした。");
      setSaving(false);
      return;
    }
    const { error: promoteError } = await supabase.rpc(
      "admin_promote_assembled_film",
      {
        p_asset_id: asset.id,
        p_storage_path: newPath,
      },
    );
    if (promoteError) {
      await supabase.storage.from("order-assets").move(newPath, previousPath);
      setError(
        "確認映像として公開できませんでした。入金・同意・現在の工程をご確認ください。",
      );
      setSaving(false);
      return;
    }
    const notification = await notifyReviewVideoPublished(order.id);
    setNotice(
      notification.saved
        ? notification.notificationSent
          ? "確認映像を公開し、お客様へチャットとメールでお知らせしました。"
          : "確認映像を公開し、チャットでお知らせしました。メール通知は送れませんでした。"
        : "確認映像を公開しましたが、お客様への通知に失敗しました。チャットから手動でお知らせしてください。",
    );
    await Promise.all([loadOrders(), loadDetails(order.id)]);
    setSaving(false);
  };

  const resolveMessage = async (messageId: string) => {
    if (!order) return;
    setSaving(true);
    const { error: resolveError } = await getSupabaseBrowserClient().rpc(
      "admin_resolve_message",
      { p_message_id: messageId },
    );
    if (resolveError) setError("メッセージを対応済みにできませんでした。");
    else {
      setNotice("メッセージを対応済みにしました。");
      await Promise.all([loadOrders(), loadDetails(order.id)]);
    }
    setSaving(false);
  };

  const resolveRevision = async (revisionId: string) => {
    if (!order) return;
    setSaving(true);
    const { error: resolveError } = await getSupabaseBrowserClient().rpc(
      "admin_resolve_revision",
      { p_revision_id: revisionId },
    );
    if (resolveError)
      setError(
        resolveError.message.includes("revised review video")
          ? "先に修正版を『完成前の確認映像』として公開してください。"
          : "修正依頼を対応済みにできませんでした。",
      );
    else {
      setNotice("修正依頼を対応済みにし、履歴へ記録しました。");
      await Promise.all([loadOrders(), loadDetails(order.id)]);
    }
    setSaving(false);
  };

  const clearMessageAttachment = () => {
    if (messageAttachmentPreviewUrl) URL.revokeObjectURL(messageAttachmentPreviewUrl);
    setMessageAttachmentFile(null);
    setMessageAttachmentPreviewUrl(null);
    setMessageAttachmentError("");
  };

  const pickMessageAttachment = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setMessageAttachmentError("");
    if (!file.type.startsWith("image/")) {
      setMessageAttachmentError("写真（JPEG・PNG・WebP・HEIC）を選んでください。");
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      setMessageAttachmentError("写真1枚の上限は20MBです。");
      return;
    }
    if (messageAttachmentPreviewUrl) URL.revokeObjectURL(messageAttachmentPreviewUrl);
    setMessageAttachmentFile(file);
    setMessageAttachmentPreviewUrl(URL.createObjectURL(file));
  };

  const sendMessage = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!order) return;
    const body = messageDraft.trim();
    if (!body && !messageAttachmentFile) return;
    setSaving(true);
    setError("");
    const supabase = getSupabaseBrowserClient();
    let attachment: { path: string; mimeType: string; size: number } | null = null;
    if (messageAttachmentFile) {
      try {
        attachment = await uploadMessageAttachment(
          supabase,
          order.user_id,
          order.id,
          messageAttachmentFile,
        );
      } catch (uploadFailure) {
        setError(
          uploadFailure instanceof Error
            ? uploadFailure.message
            : "写真を送信できませんでした。",
        );
        setSaving(false);
        return;
      }
    }
    const { data: sessionData } = await supabase.auth.getSession();
    const response = await fetch("/api/admin/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${sessionData.session?.access_token ?? ""}`,
      },
      body: JSON.stringify({
        orderId: order.id,
        body,
        attachmentPath: attachment?.path,
        attachmentMimeType: attachment?.mimeType,
        attachmentSize: attachment?.size,
      }),
    });
    const result = (await response.json().catch(() => null)) as {
      saved?: boolean;
      notificationSent?: boolean;
      error?: string;
      notificationReason?: string | null;
    } | null;
    if (!response.ok || !result?.saved) {
      setError(
        result?.error === "server_not_configured"
          ? "メッセージ機能の接続設定を確認できませんでした。VercelのSupabase環境変数をご確認ください。"
          : "メッセージを送信できませんでした。時間をおいてもう一度お試しください。",
      );
    } else {
      setMessageDraft("");
      clearMessageAttachment();
      const notifyNote = result.notificationSent
        ? "お客様へメッセージを送り、メールでお知らせしました。"
        : "メッセージは保存しましたが、メール通知を送れませんでした。Resendの設定・送信履歴をご確認ください。";
      if (customerInputPending) {
        const { error: statusError } = await supabase.rpc(
          "admin_set_photo_analysis_status",
          {
            p_order_id: order.id,
            p_status: "needs_customer_input",
          },
        );
        if (statusError) {
          setError(
            "メッセージは送信しましたが、写真確認の状態を「お客様へ追加確認が必要」へ変更できませんでした。現在の状態をご確認ください。",
          );
        } else {
          setNotice(
            `${notifyNote}あわせて写真確認の状態を「お客様へ追加確認が必要」へ変更しました。`,
          );
        }
        setCustomerInputPending(false);
        await loadOrders();
      } else {
        setNotice(notifyNote);
      }
      await loadDetails(order.id);
    }
    setSaving(false);
  };

  if (authLoading || loading)
    return <div className="wizard-loading">運営画面を準備しています…</div>;
  if (!user || profile?.role !== "admin")
    return (
      <main className="admin-denied">
        <p className="eyebrow">ADMIN ONLY</p>
        <h1>管理者権限が必要です。</h1>
        <p>管理者として登録されたアカウントでログインしてください。</p>
        <Link className="button button-primary" href="/studio">
          制作室へ戻る
        </Link>
      </main>
    );

  return (
    <main className="admin-page">
      <header className="admin-header">
        <Link className="brand" href="/">
          <span className="brand-mark">WM</span>
          <span className="brand-type">
            WAN MEMORY<small>PRODUCTION ADMIN</small>
          </span>
        </Link>
        <nav>
          <Link href="/studio">顧客制作室</Link>
          <span>{profile.full_name || profile.email}</span>
          <button
            type="button"
            onClick={async () => {
              await signOut();
              router.push("/");
            }}
          >
            ログアウト
          </button>
        </nav>
      </header>
      <div className="admin-shell">
        <aside className="admin-sidebar">
          <p className="eyebrow">ORDERS</p>
          <h1>制作管理</h1>
          {totalAttention > 0 && (
            <button
              type="button"
              className="admin-sidebar-total"
              onClick={() => changeFilter("attention")}
            >
              <strong>{totalAttention}件</strong>
              <span>対応が必要な連絡・修正</span>
            </button>
          )}
          <select
            aria-label="注文の状態で絞り込む"
            value={filter}
            onChange={(event) => changeFilter(event.target.value)}
          >
            <option value="all">すべての注文</option>
            <option value="attention">未対応あり（{totalAttention}件）</option>
            {statusOptions.map(([value, label]) => (
              <option value={value} key={value}>
                {label}
              </option>
            ))}
          </select>
          <label className="admin-mobile-order-picker">
            <span>対応する注文</span>
            <select
              value={selectedOrderId}
              onChange={(event) => selectOrder(event.target.value)}
            >
              {visibleOrders.map((item) => {
                const attention = attentionByOrder[item.id];
                const count =
                  (attention?.messages ?? 0) + (attention?.revisions ?? 0);
                return (
                  <option value={item.id} key={item.id}>
                    {count ? `● ${count}件 · ` : ""}
                    {item.pet_name} · {getMemoryPlan(item.plan_id).name} · {ORDER_STATUS_LABELS[item.status]}
                  </option>
                );
              })}
            </select>
          </label>
          <div className="admin-order-list">
            {visibleOrders.map((item) => {
              const attention = attentionByOrder[item.id];
              const count =
                (attention?.messages ?? 0) + (attention?.revisions ?? 0);
              return (
                <button
                  type="button"
                  className={item.id === selectedOrderId ? "active" : ""}
                  onClick={() => selectOrder(item.id)}
                  key={item.id}
                >
                  <span>
                    {ORDER_STATUS_LABELS[item.status]}
                    {count > 0 && (
                      <b className="admin-order-alert">未対応 {count}</b>
                    )}
                  </span>
                  <strong>{item.pet_name}</strong>
                  <small>
                    {getMemoryPlan(item.plan_id).name}<br />
                    {item.order_number} · ¥
                    {new Intl.NumberFormat("ja-JP").format(item.quoted_price)}
                    （税込）
                  </small>
                </button>
              );
            })}
          </div>
        </aside>
        <section className="admin-main">
          {notice && (
            <p className="studio-alert" role="status">
              {notice}
              <button type="button" onClick={() => setNotice("")}>
                ×
              </button>
            </p>
          )}
          {error && (
            <p className="studio-alert error" role="alert">
              {error}
              <button type="button" onClick={() => setError("")}>
                ×
              </button>
            </p>
          )}

          <details className="admin-security" id="admin-security">
            <summary>
              <span className="eyebrow">ACCOUNT SECURITY</span>
              <strong>アカウントの保護と操作ログ</strong>
              <span
                className={
                  mfaFactors.length
                    ? "admin-security-badge on"
                    : "admin-security-badge"
                }
              >
                {mfaFactors.length ? "二段階認証 有効" : "二段階認証 未設定"}
              </span>
            </summary>

            <div className="admin-security-body">
              <AdminPushCenter />
              <section>
                <h4>二段階認証（TOTP）</h4>
                {mfaFactors.length > 0 ? (
                  <>
                    <p className="admin-operation-note">
                      この管理アカウントは認証アプリで保護されています。
                    </p>
                    <ul className="admin-security-factors">
                      {mfaFactors.map((factor) => (
                        <li key={factor.id}>
                          <span>
                            {factor.friendly_name || "認証アプリ"}（
                            {factor.status === "verified" ? "有効" : "未確認"}）
                          </span>
                          <button
                            className="button button-outline"
                            type="button"
                            disabled={saving}
                            onClick={() => removeMfaFactor(factor.id)}
                          >
                            解除する
                          </button>
                        </li>
                      ))}
                    </ul>
                  </>
                ) : mfaEnrollment ? (
                  <>
                    <p className="admin-operation-note strong">
                      認証アプリ（Google Authenticator など）でこの QR
                      コードを読み取り、表示された 6
                      桁のコードを入力してください。
                    </p>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      className="admin-security-qr"
                      src={mfaEnrollment.qr}
                      alt="二段階認証の QR コード"
                    />
                    <p className="admin-security-secret">
                      QR を読み取れない場合の設定キー：
                      <code>{mfaEnrollment.secret}</code>
                    </p>
                    <div className="admin-form-grid">
                      <label>
                        <span>認証コード</span>
                        <input
                          value={mfaCode}
                          onChange={(event) =>
                            setMfaCode(
                              event.target.value.replace(/\D/g, "").slice(0, 6),
                            )
                          }
                          inputMode="numeric"
                          placeholder="000000"
                          maxLength={6}
                        />
                      </label>
                    </div>
                    <div className="admin-still-actions">
                      <button
                        className="button button-primary"
                        type="button"
                        disabled={saving || mfaCode.length !== 6}
                        onClick={confirmMfaEnrollment}
                      >
                        登録を完了する →
                      </button>
                      <button
                        className="button button-outline"
                        type="button"
                        disabled={saving}
                        onClick={() => {
                          setMfaEnrollment(null);
                          setMfaCode("");
                        }}
                      >
                        やめる
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <p className="admin-operation-note warning">
                      二段階認証が未設定です。管理画面はお客様の個人情報を扱うため、有効化を強くおすすめします。
                    </p>
                    <div className="admin-still-actions">
                      <button
                        className="button button-primary"
                        type="button"
                        disabled={saving}
                        onClick={startMfaEnrollment}
                      >
                        二段階認証を設定する →
                      </button>
                    </div>
                  </>
                )}
              </section>

              <section>
                <h4>操作ログ（直近100件）</h4>
                {securityEvents.length === 0 ? (
                  <p className="admin-empty-copy">
                    記録された操作はまだありません。
                  </p>
                ) : (
                  <div className="admin-security-log">
                    {securityEvents.map((event) => (
                      <article key={event.id}>
                        <span>
                          {SECURITY_EVENT_LABELS[event.event_type] ??
                            event.event_type}
                        </span>
                        <small>{formatDateTime(event.created_at)}</small>
                      </article>
                    ))}
                  </div>
                )}
                <p className="admin-operation-note">
                  ログイン成功・失敗、アカウントロック、権限変更を記録しています。10
                  回連続で失敗したアカウントは 30 分間ロックされます。
                </p>
              </section>
            </div>
          </details>

          {!order ? (
            <div className="admin-empty">
              <h2>注文はまだありません。</h2>
              <p>新しい相談が入るとこちらに表示されます。</p>
            </div>
          ) : (
            <>
              <div className="admin-title">
                <div>
                  <p className="eyebrow">{order.order_number}</p>
                  <h2>{order.pet_name}ちゃんの動く絵本</h2>
                  <span>
                    {customer?.full_name || customer?.email || order.user_id}
                  </span>
                  <p>{plan.name} · ¥{formatYen(order.quoted_price)}（税込）{order.customer_locale === "en" && " · 顧客対応：英語"}</p>
                </div>
                <div className="admin-title-actions">
                  {plan.includesWebsite && order.status === "delivered" && (
                    <Link
                      className="button button-primary"
                      href={`/studio?order=${order.id}&preview=1&manage=website`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      ホームページを管理
                    </Link>
                  )}
                  <Link
                    className="button button-outline"
                    href={`/studio?order=${order.id}&preview=1`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    顧客画面を閲覧
                  </Link>
                </div>
              </div>

              <div className="admin-workspace">
                <div className="admin-content">
                  <section
                    className="admin-card admin-photo-analysis"
                    id="admin-photo-analysis"
                  >
                    <div className="card-head">
                      <div>
                        <p className="eyebrow">STORY SOURCE REVIEW</p>
                        <h3>物語ごとの制作素材チェック</h3>
                      </div>
                      <span
                        className={`photo-analysis-status ${productionFields.photoAnalysisStatus}`}
                      >
                        {photoAnalysisStatusLabel(
                          productionFields.photoAnalysisStatus,
                        )}
                      </span>
                    </div>
                    <div className="admin-reference-photo-grid">
                      {memories.map((memory) => {
                        const storyPhotos = sourceAssets
                          .filter((asset) => asset.memory_id === memory.id)
                          .sort(
                            (a, b) =>
                              (a.memory_photo_sort_order ?? 99) -
                              (b.memory_photo_sort_order ?? 99),
                          );
                        return (
                          <article key={memory.id}>
                            <strong>
                              STORY {String(memory.sort_order).padStart(2, "0")}
                            </strong>
                            {storyPhotos.length > 0 ? (
                              <div
                                className="admin-reference-photo-list"
                                aria-label={`${memory.title}に登録された写真 ${storyPhotos.length}枚`}
                              >
                                {storyPhotos.map((photo, index) => (
                                  <div
                                    className="admin-reference-photo-choice"
                                    key={photo.id}
                                  >
                                    {assetUrls[photo.id] ? (
                                      <a
                                        href={assetUrls[photo.id]}
                                        target="_blank"
                                        rel="noreferrer"
                                        title={photo.original_filename}
                                      >
                                        <span
                                          className="admin-photo-thumb"
                                          role="img"
                                          aria-label={`${memory.title}の写真${index + 1}`}
                                          style={{
                                            backgroundImage: `url(${assetUrls[photo.id]})`,
                                          }}
                                        />
                                        <em>
                                          {photo.memory_photo_sort_order === 1
                                            ? "選択中"
                                            : `写真${index + 1}`}
                                        </em>
                                      </a>
                                    ) : (
                                      <span className="admin-reference-photo-loading">
                                        読み込み中
                                      </span>
                                    )}
                                    {canManageStorySources &&
                                      photo.memory_photo_sort_order !== 1 && (
                                        <button
                                          type="button"
                                          disabled={saving}
                                          onClick={() =>
                                            void makeAdminStoryPhotoPrimary(
                                              memory,
                                              photo,
                                            )
                                          }
                                        >
                                          基準写真に選ぶ
                                        </button>
                                      )}
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <span className="admin-reference-empty">
                                基準写真なし
                              </span>
                            )}
                            <small>
                              {memory.title} · 登録写真{storyPhotos.length}枚
                            </small>
                          </article>
                        );
                      })}
                    </div>
                    <dl className="admin-story">
                      <div>
                        <dt>制作単位</dt>
                        <dd>{memories.length}物語 · 各1クリップ（5秒）</dd>
                      </div>
                      <div>
                        <dt>写真の使い方</dt>
                        <dd>担当者が全写真を確認し、各物語の基準写真を選択</dd>
                      </div>
                      <div>
                        <dt>映像としての再構成の確認</dt>
                        <dd>
                          {productionFields.aiReconstructionAcknowledged
                            ? "確認済み"
                            : "未確認"}
                        </dd>
                      </div>
                      <div>
                        <dt>承認日時</dt>
                        <dd>
                          {formatDateTime(
                            productionFields.photoAnalysisApprovedAt,
                          )}
                        </dd>
                      </div>
                      <div>
                        <dt>承認した運営者</dt>
                        <dd>
                          {productionFields.photoAnalysisApprovedBy
                            ? productionFields.photoAnalysisApprovedBy ===
                              user.id
                              ? profile?.email || user.id
                              : productionFields.photoAnalysisApprovedBy
                            : "—"}
                        </dd>
                      </div>
                    </dl>
                    <div className="admin-photo-analysis-actions">
                      <button
                        className={
                          order.source_photo_change_open
                            ? "button button-outline"
                            : "button button-primary"
                        }
                        type="button"
                        disabled={saving}
                        onClick={() =>
                          void setSourcePhotoChangeOpen(
                            !order.source_photo_change_open,
                          )
                        }
                      >
                        {order.source_photo_change_open
                          ? "写真・文章変更の許可を終了する"
                          : "このお客様の写真・文章変更を許可する"}
                      </button>
                      {order.source_photo_change_open && (
                        <aside className="admin-operation-note warning">
                          <strong>写真・文章変更を許可中です。</strong>
                          <span>
                            お客様は決済・制作状況にかかわらず写真と物語文を変更できます。変更後は再承認するまで次の制作工程が停止します。
                          </span>
                        </aside>
                      )}
                      {productionFields.photoAnalysisStatus ===
                        "pending_operator_review" && (
                        <>
                          <button
                            className="button button-primary"
                            type="button"
                            disabled={saving || customerInputPending}
                            onClick={() =>
                              changePhotoAnalysisStatus("approved")
                            }
                          >
                            物語と写真を承認する →
                          </button>
                          <button
                            className="button button-outline"
                            type="button"
                            disabled={saving || customerInputPending}
                            onClick={prepareCustomerInputMessage}
                          >
                            お客様への確認が必要・連絡する
                          </button>
                        </>
                      )}
                      {productionFields.photoAnalysisStatus ===
                        "needs_customer_input" && (
                        <button
                          className="button button-outline"
                          type="button"
                          disabled={saving}
                          onClick={() =>
                            changePhotoAnalysisStatus("pending_operator_review")
                          }
                        >
                          追加内容を確認待ちに戻す
                        </button>
                      )}
                      {productionFields.photoAnalysisStatus === "approved" && (
                        <aside className="admin-operation-note strong">
                          <strong>制作素材は確定されています。</strong>
                          <span>
                            通常は写真を変更できません。必要な場合は上のボタンから、このお客様だけ変更を許可できます。
                          </span>
                        </aside>
                      )}
                    </div>
                    {customerInputPending && (
                      <aside className="admin-operation-note strong">
                        <strong>まだ状態は変更していません。</strong>
                        <span>
                          右の「お客様との連絡」で確認したい内容を書き、メッセージを送信すると、そのタイミングで写真確認の状態を「お客様へ追加確認が必要」へ変更します。
                        </span>
                      </aside>
                    )}
                    {!photoAnalysisApproved && (
                      <aside className="admin-operation-note warning">
                        <strong>次の制作工程は停止中です。</strong>
                        <span>
                          すべての物語に基準写真があることを確認し、承認すると次の制作工程へ進めます。
                        </span>
                      </aside>
                    )}
                  </section>

                  <aside
                    className="admin-attention-summary"
                    aria-label="未対応項目"
                  >
                    <div>
                      <strong>{sourceAssets.length}</strong>
                      <span>お預かり写真</span>
                    </div>
                    <div className={openMessages.length ? "needs-action" : ""}>
                      <strong>{openMessages.length}</strong>
                      <span>未対応メッセージ</span>
                    </div>
                    <div className={openRevisions.length ? "needs-action" : ""}>
                      <strong>{openRevisions.length}</strong>
                      <span>未対応の修正</span>
                    </div>
                    <div>
                      <strong>
                        {order.revision_used}/{order.revision_limit}
                      </strong>
                      <span>使用済み映像修正場面</span>
                    </div>
                  </aside>

                  <nav className="admin-mobile-sections" aria-label="管理項目">
                    <a href="#admin-progress">進行</a>
                    <a href="#admin-story">内容</a>
                    <a href="#admin-photos">写真</a>
                    <a href="#admin-concepts">2案</a>
                    <a href="#admin-stills">場面</a>
                    <a href="#admin-render">編集</a>
                    <a href="#admin-revisions">修正</a>
                    <a href="#admin-video">映像</a>
                    <a href="#admin-message" onClick={(event) => {
                      if (window.matchMedia("(max-width: 1320px)").matches) {
                        event.preventDefault();
                        setMobileChatOpen(true);
                      }
                    }}>連絡</a>
                    <a href="#admin-danger">取消</a>
                  </nav>

                  <section className="admin-card" id="admin-progress">
                    <div className="card-head">
                      <div>
                        <p className="eyebrow">PRODUCTION STATUS</p>
                        <h3>進行状況・入金・納期</h3>
                      </div>
                      <span>許可された次の工程だけを表示</span>
                    </div>
                    {order.payment_status === "pending" &&
                      !["delivered", "cancelled"].includes(order.status) && (
                        <aside className="admin-operation-note warning">
                          <strong>お支払いはまだご案内していません。</strong>
                          <span>
                            お客様が構成案を選び、現在版の同意記録が揃ったら、入金状態を「お支払いをご案内」にして保存してください。
                          </span>
                        </aside>
                      )}
                    {order.payment_status === "invoice_sent" && (
                      <aside className="admin-operation-note strong">
                        <strong>カード決済待ちです。</strong>
                        <span>
                          お客様の制作室に決済ボタンが表示されています。入金完了は自動で反映されます。
                        </span>
                      </aside>
                    )}
                    {order.payment_status === "paid" && (
                      <aside className="admin-operation-note strong">
                        <strong>お支払いを確認しました。</strong>
                        <span>
                          管理画面から手動変更せず、制作工程へ進めてください。
                        </span>
                      </aside>
                    )}
                    {order.payment_status === "refunded" && (
                      <aside className="admin-operation-note warning">
                        <strong>返金済みです。</strong>
                        <span>返金状態は自動で反映されています。</span>
                      </aside>
                    )}
                    {!consentCurrent &&
                      !["delivered", "cancelled"].includes(order.status) && (
                        <aside className="admin-operation-note warning">
                          <strong>現在版の同意記録が揃っていません。</strong>
                          <span>
                            お客様が制作室で利用規約・写真使用権限（人物の了解を含む）・外部制作サービスでの処理を確認するまで制作を開始できません。
                          </span>
                        </aside>
                      )}
                    {order.customer_approved_at && (
                      <aside className="admin-operation-note strong">
                        <strong>お客様が確認映像を確定済みです。</strong>
                        <span>
                          {formatDateTime(order.customer_approved_at)} ·
                          承認した確認映像ID{" "}
                          {order.customer_approved_review_asset_id}
                        </span>
                      </aside>
                    )}
                    <div className="admin-form-grid">
                      <label>
                        <span>現在の状態</span>
                        <select
                          value={status}
                          onChange={(event) =>
                            setStatus(event.target.value as OrderStatus)
                          }
                        >
                          {selectableStatuses.map(([value, label]) => (
                            <option value={value} key={value}>
                              {label}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label>
                        <span>入金状態</span>
                        <select
                          value={paymentStatus}
                          disabled={
                            order.payment_status === "paid" ||
                            order.payment_status === "refunded"
                          }
                          onChange={(event) =>
                            setPaymentStatus(
                              event.target
                                .value as MemoryOrder["payment_status"],
                            )
                          }
                        >
                          <option value="pending">ご案内前</option>
                          <option
                            value="invoice_sent"
                            disabled={
                              (!APPLICATIONS_OPEN || !canRequestPayment) &&
                              order.payment_status !== "invoice_sent"
                            }
                          >
                            お支払いをご案内
                          </option>
                          {order.payment_status === "paid" && (
                            <option value="paid">入金確認済み</option>
                          )}
                          {order.payment_status === "refunded" && (
                            <option value="refunded">返金済み</option>
                          )}
                        </select>
                        <small>
                          {!APPLICATIONS_OPEN
                            ? "現在、お支払い受付は準備中です。"
                            : order.payment_status === "pending" &&
                                !canRequestPayment
                              ? "構成案の選択と現在版の同意記録が揃うとご案内できます。"
                              : "入金・返金は決済結果から自動反映されます。"}
                        </small>
                      </label>
                      <label>
                        <span>予定完成日</span>
                        <input
                          type="date"
                          value={dueDate}
                          onChange={(event) => setDueDate(event.target.value)}
                        />
                      </label>
                      <label className="wide">
                        <span>運営メモ（顧客には非表示）</span>
                        <textarea
                          rows={3}
                          value={adminNotes}
                          onChange={(event) =>
                            setAdminNotes(event.target.value)
                          }
                        />
                      </label>
                    </div>
                    <button
                      className="button button-primary"
                      type="button"
                      disabled={
                        saving ||
                        (!APPLICATIONS_OPEN &&
                          paymentStatus === "invoice_sent" &&
                          order.payment_status !== "invoice_sent") ||
                        (paymentStatus === "invoice_sent" &&
                          !canRequestPayment &&
                          order.payment_status !== "invoice_sent")
                      }
                      onClick={saveOrder}
                    >
                      {saving
                        ? "保存中…"
                        : !APPLICATIONS_OPEN &&
                            paymentStatus === "invoice_sent" &&
                            order.payment_status !== "invoice_sent"
                          ? "お支払い受付は準備中"
                          : paymentStatus === "invoice_sent" &&
                              order.payment_status !== "invoice_sent"
                            ? "お支払い案内を送る →"
                            : "進行状況を保存"}
                    </button>

                    {order.campaign_id === "complimentary" ? (
                      <aside className="admin-operation-note strong">
                        <strong>無料進行の注文です。</strong>
                        <span>
                          請求は行われません。金額は0円として記録され、通常どおり制作工程へ進められます。
                        </span>
                      </aside>
                    ) : (
                      ["pending", "invoice_sent"].includes(
                        order.payment_status,
                      ) &&
                      !["awaiting_materials", "cancelled"].includes(
                        order.status,
                      ) && (
                        <details className="admin-complimentary">
                          <summary>
                            知人・関係者として無料で進行する（決済なし）
                          </summary>
                          <p>
                            Stripeを経由せず、この注文を入金済みとして扱います。金額は0円で記録され、キャンペーン枠も消費しません。理由は記録に残ります。
                          </p>
                          <label>
                            <span>無料にする理由</span>
                            <textarea
                              rows={2}
                              value={complimentaryReason}
                              maxLength={500}
                              onChange={(event) =>
                                setComplimentaryReason(event.target.value)
                              }
                              placeholder="例：知人への無償提供"
                            />
                          </label>
                          <button
                            className="button button-outline"
                            type="button"
                            disabled={saving || !complimentaryReason.trim()}
                            onClick={grantComplimentary}
                          >
                            無料で進行する
                          </button>
                        </details>
                      )
                    )}
                  </section>

                  <section className="admin-card" id="admin-story">
                    <div className="card-head">
                      <div>
                        <p className="eyebrow">PRODUCTION DOWNLOADS</p>
                        <h3>工程別のAI制作データ</h3>
                      </div>
                    </div>
                    <p className="admin-export-intro">
                      STEP 1〜3は注文の進行に合わせて有効になります。
                      {plan.includesWebsite && "ホームページキャラクターは、元写真があればどの工程でも制作・登録できます。"}
                    </p>
                    <div className="admin-stage-downloads">
                      <article className={conceptExportReady ? "ready" : "locked"}>
                        <header><span>STEP 1</span><strong>A/B物語案を作る</strong></header>
                        <p>写真確認後、顧客が案を選ぶ前に使用します。</p>
                        <small>内容：顧客エピソード、原本写真、フォーム形式の構成案プロンプト</small>
                        <button
                          className="button button-primary"
                          type="button"
                          disabled={saving || exportingBundle || !conceptExportReady}
                          onClick={() => void downloadSourceBundle("concept")}
                        >
                          {exportingBundle && conceptExportReady ? "準備中…" : "① 構成案作成データをダウンロード"}
                        </button>
                        {!conceptExportReady && <em>写真承認後・案選択前に有効</em>}
                      </article>
                      <article className={illustrationExportReady ? "ready" : "locked"}>
                        <header><span>STEP 2</span><strong>絵本ページを作る</strong></header>
                        <p>顧客のA/B案選択と決済完了後に使用します。</p>
                        <small>内容：選択案、5場面、原本写真、画像制作専用プロンプト</small>
                        <button
                          className="button button-primary"
                          type="button"
                          disabled={saving || exportingBundle || !illustrationExportReady}
                          onClick={() => void downloadSourceBundle("illustration")}
                        >
                          {exportingBundle && illustrationExportReady ? "準備中…" : "② 絵本画像制作データをダウンロード"}
                        </button>
                        {!illustrationExportReady && <em>案選択・決済完了後に有効</em>}
                      </article>
                      <article className={runwayExportReady ? "ready" : "locked"}>
                        <header><span>STEP 3</span><strong>動画制作へ進む</strong></header>
                        <p>5枚の絵本ページを顧客が承認した後に使用します。</p>
                        <small>内容：承認画像5枚、各5秒の動画生成AI用プロンプト5本</small>
                        <button
                          className="button button-primary"
                          type="button"
                          disabled={saving || exportingBundle || !runwayExportReady}
                          onClick={() => void downloadRunwayBundle()}
                        >
                          {exportingBundle && runwayExportReady ? "準備中…" : "③ 動画制作データをダウンロード"}
                        </button>
                        {!runwayExportReady && (
                          <em>
                            5枚の絵本ページを顧客が承認すると有効
                          </em>
                        )}
                      </article>
                      {plan.includesWebsite && <article className={sourceAssets.length > 0 ? "ready anytime" : "locked anytime"}>
                        <header><span>OPTIONAL / ANYTIME</span><strong>ホームページキャラクター</strong></header>
                        <p>顧客確認に出さない、専用サイト用の歩くキャラクターを作ります。</p>
                        <small>内容：注文JSON、元写真、4×3透明スプライト専用プロンプト</small>
                        <button
                          className="button button-primary"
                          type="button"
                          disabled={saving || exportingBundle || sourceAssets.length === 0}
                          onClick={() => void downloadCharacterBundle()}
                        >
                          {exportingBundle && sourceAssets.length > 0 ? "準備中…" : "キャラクター制作データをダウンロード"}
                        </button>
                        {sourceAssets.length === 0 && <em>元写真の登録後に利用できます</em>}
                      </article>}
                    </div>
                    {plan.includesWebsite && <div className="admin-character-register">
                      <div>
                        <strong>完成したキャラクターを登録</strong>
                        <p>4列×3行・12フレームの透明PNG / WebP。顧客画面の承認対象には追加されません。</p>
                      </div>
                      {characterSprite && assetUrls[characterSprite.id] && (
                        <figure>
                          {/* eslint-disable-next-line @next/next/no-img-element -- Signed private storage URL is operator-only and expires. */}
                          <img src={assetUrls[characterSprite.id]} alt={`${order.pet_name}の登録済みホームページキャラクター`} />
                          <figcaption>登録済み · ホームページへ自動反映</figcaption>
                        </figure>
                      )}
                      <label className="admin-character-file">
                        <span>{characterSprite ? "新しいスプライトに差し替える" : "スプライトを選択"}</span>
                        <input
                          key={characterSpriteInputKey}
                          type="file"
                          accept="image/png,image/webp"
                          onChange={(event) => setCharacterSpriteFile(event.target.files?.[0] ?? null)}
                        />
                      </label>
                      <div className="admin-character-actions">
                        <button className="button button-primary" type="button" disabled={saving || !characterSpriteFile} onClick={() => void uploadCharacterSprite()}>
                          {saving ? "登録中…" : characterSprite ? "差し替えて反映" : "登録して反映"}
                        </button>
                        {characterSprite && <button className="button button-outline" type="button" disabled={saving} onClick={() => void deleteCharacterSprite()}>登録を解除</button>}
                      </div>
                    </div>}
                    {plan.includesLineStickers && <div className="admin-line-sticker-register">
                      <div className="admin-line-sticker-head">
                        <div>
                          <span className="admin-free-benefit">FREE BENEFIT · 通常¥1,480相当</span>
                          <strong>LINEスタンプ 8種類</strong>
                          <p>
                            登録済みキャラクターから固定8文言を制作し、プレビューとLINE登録用ZIPを保存します。顧客の修正工程はありません。
                          </p>
                        </div>
                        <span className={`admin-line-consent ${lineStickerDelivery?.consented_at ? "accepted" : "waiting"}`}>
                          {lineStickerDelivery?.consented_at
                            ? "顧客同意済み"
                            : "顧客同意待ち"}
                        </span>
                      </div>
                      <button
                        className="button button-primary"
                        type="button"
                        disabled={
                          saving ||
                          exportingBundle ||
                          !characterSprite
                        }
                        onClick={() => void downloadLineStickerBundle()}
                      >
                        {exportingBundle && characterSprite
                          ? "準備中…"
                          : "LINEスタンプ制作データをダウンロード"}
                      </button>
                      {!characterSprite && (
                        <em>先にホームページキャラクターを登録してください</em>
                      )}
                      {characterSprite && !lineStickerDelivery?.consented_at && (
                        <em>同意前でも事前制作用にダウンロードできます。完成データの登録・LINEへの申請・販売は同意取得後に行ってください。</em>
                      )}

                      {lineStickerPreview && assetUrls[lineStickerPreview.id] && (
                        <figure>
                          {/* eslint-disable-next-line @next/next/no-img-element -- Short-lived signed operator preview URL. */}
                          <img
                            src={assetUrls[lineStickerPreview.id]}
                            alt={`${order.pet_name}のLINEスタンプ8種類`}
                          />
                          <figcaption>
                            保存済みプレビュー · {lineStickerDelivery?.status ?? "ready"}
                          </figcaption>
                        </figure>
                      )}

                      <div className="admin-line-sticker-files">
                        <label>
                          <span>{lineStickerPreview ? "プレビューを差し替える" : "8種類のプレビュー"}</span>
                          <input
                            key={`preview-${lineStickerInputKey}`}
                            type="file"
                            accept="image/png,image/webp,image/jpeg"
                            onChange={(event) =>
                              setLineStickerPreviewFile(
                                event.target.files?.[0] ?? null,
                              )
                            }
                          />
                        </label>
                        <label>
                          <span>{lineStickerPackage ? "登録用ZIPを差し替える（任意）" : "LINE登録用ZIP（任意）"}</span>
                          <input
                            key={`package-${lineStickerInputKey}`}
                            type="file"
                            accept=".zip,application/zip,application/x-zip-compressed"
                            onChange={(event) =>
                              setLineStickerPackageFile(
                                event.target.files?.[0] ?? null,
                              )
                            }
                          />
                        </label>
                      </div>
                      <button
                        className="button button-primary"
                        type="button"
                        disabled={
                          saving ||
                          !lineStickerPreviewFile ||
                          !lineStickerDelivery?.consented_at
                        }
                        onClick={() => void uploadLineStickerDelivery()}
                      >
                        {saving ? "保存中…" : "完成データを保存して顧客画面へ表示"}
                      </button>

                      {lineStickerPreview && (
                        <div className="admin-line-sticker-publish">
                          <label>
                            <span>公開状態</span>
                            <select
                              value={lineStickerStatus}
                              disabled={saving}
                              onChange={(event) =>
                                setLineStickerStatus(
                                  event.target.value as LineStickerStatus,
                                )
                              }
                            >
                              <option value="ready">完成・登録準備中</option>
                              <option value="submitted">LINE審査中</option>
                              <option value="on_sale">LINE STOREで販売中</option>
                              <option value="stopped">公開停止</option>
                            </select>
                          </label>
                          <label>
                            <span>LINE STORE URL</span>
                            <input
                              type="url"
                              value={lineStickerStatus === "on_sale" ? lineStickerStoreUrl : ""}
                              disabled={saving || lineStickerStatus !== "on_sale"}
                              placeholder="https://store.line.me/stickershop/product/..."
                              onChange={(event) =>
                                setLineStickerStoreUrl(event.target.value)
                              }
                            />
                          </label>
                          <p className="admin-operation-note">
                            {lineStickerStatus === "on_sale"
                              ? "保存すると、審査完了・購入可能・基本価格での販売について、購入URL付きでお客様へメッセージを送信します。LINE側の販売価格を確認してから保存してください。"
                              : "「LINE STOREで販売中」を選ぶと購入URLを入力できます。"}
                          </p>
                          <div>
                            {lineStickerPackage && assetUrls[lineStickerPackage.id] && (
                              <a
                                className="button button-outline"
                                href={assetUrls[lineStickerPackage.id]}
                                download
                              >
                                保存済みZIPを確認
                              </a>
                            )}
                            <button
                              className="button button-outline"
                              type="button"
                              disabled={saving}
                              onClick={() => void updateLineStickerStatus()}
                            >
                              公開状態を保存
                            </button>
                          </div>
                        </div>
                      )}
                    </div>}
                    {exportProgress && (
                      <p className="admin-export-progress" role="status">
                        <span aria-hidden="true" />
                        {exportProgress}
                      </p>
                    )}
                    <dl className="admin-story">
                      <div>
                        <dt>映像の目的</dt>
                        <dd>{order.purpose}</dd>
                      </div>
                      <div>
                        <dt>犬種・年齢</dt>
                        <dd>
                          {order.breed} · {order.age_text || "未入力"}
                        </dd>
                      </div>
                      <div>
                        <dt>性格</dt>
                        <dd>{order.personality.join("、") || "未入力"}</dd>
                      </div>
                      <div>
                          <dt>物語の数</dt>
                        <dd>
                          {memories.length
                            ? `${memories.length}件`
                            : "旧形式の受付"}
                        </dd>
                      </div>
                      {memories.length === 0 && (
                        <>
                          <div>
                            <dt>はじめて会った日</dt>
                            <dd>{order.first_meeting || "未入力"}</dd>
                          </div>
                          <div>
                            <dt>いちばんの思い出</dt>
                            <dd>{order.favorite_memory || "未入力"}</dd>
                          </div>
                        </>
                      )}
                      <div>
                        <dt>伝えたい言葉</dt>
                        <dd>{order.message_to_pet || "未入力"}</dd>
                      </div>
                      {order.avoid_notes && (
                        <div>
                          <dt>入れたくないこと（旧形式）</dt>
                          <dd>{order.avoid_notes}</dd>
                        </div>
                      )}
                      <div>
                        <dt>人物写真の取り扱い</dt>
                        <dd>
                          {order.contains_people === null
                            ? "固定ポリシー：人物は描かず、愛犬だけの自然な場面へ再構成"
                            : `旧形式の記録：${order.contains_people ? "人物あり" : "人物なし"} · ${peopleHandlingLabel(order.people_handling)} · 未成年者${order.contains_minors ? "あり" : "なし"}`}
                        </dd>
                      </div>
                      <div>
                        <dt>規約・Privacy同意</dt>
                        <dd>
                          {order.consented_at
                            ? `${formatDateTime(order.consented_at)} · 規約 ${order.terms_version} / Privacy ${order.privacy_version}`
                            : "同意記録なし"}
                        </dd>
                      </div>
                      <div>
                        <dt>写真使用権限・人物の了解</dt>
                        <dd>
                          {order.photo_rights_consented_at
                            ? `${formatDateTime(order.photo_rights_consented_at)} · ${order.photo_rights_consent_version}`
                            : "同意記録なし"}
                        </dd>
                      </div>
                      <div>
                        <dt>外部AI処理同意</dt>
                        <dd>
                          {order.external_ai_consent_at
                            ? `${formatDateTime(order.external_ai_consent_at)} · Notice ${order.ai_notice_version}`
                            : "同意記録なし"}
                        </dd>
                      </div>
                    </dl>
                    {memories.length > 0 && (
                      <div className="admin-memory-list">
                        {memories.map((memory) => {
                          const memoryPhotos = sourceAssets
                            .filter((asset) => asset.memory_id === memory.id)
                            .sort(
                              (a, b) =>
                                (a.memory_photo_sort_order ?? 99) -
                                (b.memory_photo_sort_order ?? 99),
                            );
                          return (
                            <article key={memory.id}>
                              <header>
                                <span>
                                  MEMORY{" "}
                                  {String(memory.sort_order).padStart(2, "0")}
                                </span>
                                <strong>{memory.title}</strong>
                                <small>{memoryPhotos.length}枚</small>
                              </header>
                              <dl>
                                <div>
                                  <dt>時期</dt>
                                  <dd>{memory.when_text || "指定なし"}</dd>
                                </div>
                                <div>
                                  <dt>場所</dt>
                                  <dd>{memory.location || "指定なし"}</dd>
                                </div>
                                <div>
                                  <dt>詳しい内容</dt>
                                  <dd>{memory.description}</dd>
                                </div>
                                {memory.dog_behavior && (
                                  <div>
                                    <dt>表情・動き（旧形式）</dt>
                                    <dd>{memory.dog_behavior}</dd>
                                  </div>
                                )}
                              </dl>
                              <div className="admin-memory-photos">
                                {memoryPhotos.map((asset) => (
                                  <article
                                    className={
                                      asset.memory_photo_sort_order === 1
                                        ? "primary"
                                        : ""
                                    }
                                    key={asset.id}
                                  >
                                    <a
                                      href={assetUrls[asset.id]}
                                      target="_blank"
                                      rel="noreferrer"
                                    >
                                      {assetUrls[asset.id] ? (
                                        <span
                                          className="admin-photo-thumb"
                                          role="img"
                                          aria-label={`${memory.title}の写真`}
                                          style={{
                                            backgroundImage: `url(${assetUrls[asset.id]})`,
                                          }}
                                        />
                                      ) : (
                                        <span>読み込み中</span>
                                      )}
                                      <small>
                                        {asset.memory_photo_sort_order === 1
                                          ? "基準写真"
                                          : `候補写真 ${(asset.memory_photo_sort_order ?? 2) - 1}`} · {asset.original_filename}
                                      </small>
                                    </a>
                                    {canManageStorySources &&
                                      asset.memory_photo_sort_order !== 1 && (
                                        <button
                                          type="button"
                                          disabled={saving}
                                          onClick={() =>
                                            void makeAdminStoryPhotoPrimary(
                                              memory,
                                              asset,
                                            )
                                          }
                                        >
                                          基準写真に変更
                                        </button>
                                      )}
                                  </article>
                                ))}
                              </div>
                              <p className="admin-memory-check">
                                制作とダウンロードには「基準写真」の1枚だけを使用します。ほかの写真は基準写真を選ぶための候補で、制作AIには渡しません。
                              </p>
                            </article>
                          );
                        })}
                      </div>
                    )}
                  </section>

                  <section className="admin-card" id="admin-photos">
                    <div className="card-head">
                      <div>
                        <p className="eyebrow">CUSTOMER PHOTOS</p>
                        <h3>写真一覧</h3>
                      </div>
                      <span>{sourceAssets.length}枚</span>
                    </div>
                    {sourceAssets.length ? (
                      <>
                        <div className="admin-photo-grid">
                          {sourceAssets.map((asset) => (
                            <a
                              href={assetUrls[asset.id]}
                              target="_blank"
                              rel="noreferrer"
                              aria-label={`${asset.original_filename}を大きく表示`}
                              key={asset.id}
                            >
                              {assetUrls[asset.id] ? (
                                <span
                                  className="admin-photo-thumb"
                                  role="img"
                                  aria-label={`${order.pet_name}ちゃんの提出写真`}
                                  style={{
                                    backgroundImage: `url(${assetUrls[asset.id]})`,
                                  }}
                                />
                              ) : (
                                <span>読み込み中</span>
                              )}
                              <small>
                                {asset.original_filename}
                                {asset.memory_id
                                  ? " · 思い出に紐付け済み"
                                  : " · 追加写真"}
                              </small>
                            </a>
                          ))}
                        </div>
                        <p className="admin-operation-note">
                          すべての写真は物語に紐づいています。追加をお願いするのは、その物語の制作に本当に必要な情報が足りない場合だけです。
                        </p>
                      </>
                    ) : (
                      <p className="admin-empty-copy">
                        写真はまだ登録されていません。各物語に最低1枚の場面写真が必要です。
                      </p>
                    )}
                  </section>

                  <section className="admin-card" id="admin-concepts">
                    <div className="card-head">
                      <div>
                        <p className="eyebrow">STORY DIRECTION DELIVERY</p>
                        <h3>物語案2案</h3>
                      </div>
                      <span>{concepts.length}/2 保存済み</span>
                    </div>
                    {order.selected_concept_slot ? (
                      <aside className="admin-operation-note strong">
                        <strong>
                          お客様が構成案 {order.selected_concept_slot}
                          を選択しました。
                        </strong>
                        <span>
                          {concepts.find(
                            (concept) =>
                              concept.slot === order.selected_concept_slot,
                          )?.title ?? ""}
                        </span>
                      </aside>
                    ) : (
                      concepts.length === 2 && (
                        <aside className="admin-operation-note">
                          まだお客様の選択待ちです。選択されるとここに表示されます。
                        </aside>
                      )
                    )}
                    {conceptDeliveryPublished && !order.selected_concept_slot && (
                      <aside className="admin-operation-note strong">
                        <strong>公開済み・お客様の選択待ちです。</strong>
                        <span>
                          二重通知を防ぐため、公開ボタンを停止しています。修正して再公開する場合は、先に進行状況を「写真とお話を確認しています」へ戻してください。
                        </span>
                      </aside>
                    )}
                    {order.status === "materials_submitted" &&
                      photoAnalysisApproved && (
                        <aside className="admin-operation-note strong">
                          <strong>公開時に確認工程を自動で開始します。</strong>
                          <span>
                            物語案を公開すると、進行状況を「写真とお話を確認しています」から「物語案2案をご確認ください」へ順番に記録します。
                          </span>
                        </aside>
                      )}
                    {!conceptPublishingStatusValid && !conceptDeliveryPublished && (
                      <aside className="admin-operation-note warning">
                        <strong>現在の工程では公開できません。</strong>
                        <span>
                          進行状況「{ORDER_STATUS_LABELS[order.status]}
                          」を確認してください。制作開始後に内容を変更する場合は、先に適切な工程へ戻す必要があります。
                        </span>
                      </aside>
                    )}
                    <div className="admin-concept-json-import">
                      <div className="admin-concept-json-import-head">
                        <div>
                          <strong>AI에서 받은 구성안 JSON 불러오기</strong>
                          <small>
                            JSON을 붙여넣거나 파일을 선택하면 A·B안의 제목·톤·개요·5개 장면이 아래 폼에 자동으로 연결됩니다.
                          </small>
                        </div>
                        <label className="button button-secondary admin-concept-json-file">
                          JSON 파일 선택
                          <input type="file" accept="application/json,.json" onChange={handleConceptJsonFile} />
                        </label>
                      </div>
                      <textarea
                        rows={6}
                        value={conceptJsonDraft}
                        onChange={(event) => {
                          setConceptJsonDraft(event.target.value);
                          setConceptJsonStatus("");
                        }}
                        placeholder={'{"concept_a":{"title":"...","tone":"...","summary":"...","story_scenes":[...]},"concept_b":{...}}'}
                      />
                      <div className="admin-concept-json-actions">
                        <button className="button button-secondary" type="button" onClick={() => importConceptJson()} disabled={!conceptJsonDraft.trim() || saving}>
                          JSONを自動マッチする
                        </button>
                        {conceptJsonStatus && <span className="admin-operation-note strong">{conceptJsonStatus}</span>}
                      </div>
                    </div>
                    <div className="admin-concepts">
                      {(
                        [
                          ["A", conceptA, setConceptA],
                          ["B", conceptB, setConceptB],
                        ] as const
                      ).map(([slot, value, setter]) => (
                        <div
                          className={
                            order.selected_concept_slot === slot
                              ? "selected"
                              : ""
                          }
                          key={slot}
                        >
                          <strong>
                            構成案 {slot}
                            {order.selected_concept_slot === slot && (
                              <span className="admin-concept-selected-badge">
                                お客様が選択
                              </span>
                            )}
                          </strong>
                          <label>
                            <span>タイトル</span>
                            <input
                              value={value.title}
                              onChange={(event) =>
                                setter({ ...value, title: event.target.value })
                              }
                              placeholder={`${order.pet_name}と歩いた季節`}
                            />
                          </label>
                          <label>
                            <span>トーン</span>
                            <input
                              value={value.tone}
                              onChange={(event) =>
                                setter({ ...value, tone: event.target.value })
                              }
                              placeholder="やわらかな水彩とガッシュ、静かな春の余韻"
                            />
                          </label>
                          <label>
                            <span>概要</span>
                            <textarea
                              rows={4}
                              value={value.summary}
                              onChange={(event) =>
                                setter({
                                  ...value,
                                  summary: event.target.value,
                                })
                              }
                            />
                          </label>
                          <label>
                            <span>5つの物語の場面</span>
                            <small>
                              すべて入力すると公開できます。顧客が送った物語と必ず1対1で紐づきます。
                            </small>
                          </label>
                          <div className="admin-concept-story-scenes">
                            {memories.map((memory) => (
                              <label key={`${slot}-${memory.id}`}>
                                <span>
                                  MEMORY{" "}
                                  {String(memory.sort_order).padStart(2, "0")} ·{" "}
                                  {memory.title}
                                </span>
                                <textarea
                                  rows={3}
                                  value={value.storyScenes[memory.id] ?? ""}
                                  onChange={(event) =>
                                    setter({
                                      ...value,
                                      storyScenes: {
                                        ...value.storyScenes,
                                        [memory.id]: event.target.value,
                                      },
                                    })
                                  }
                                  placeholder="この物語をどのような絵本場面としてつなぐか入力"
                                />
                              </label>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                    <button
                      className="button button-primary"
                      type="button"
                      disabled={
                        saving ||
                        !photoAnalysisApproved ||
                        !conceptPublishingStatusValid
                      }
                      onClick={saveConcepts}
                    >
                      {conceptDeliveryPublished
                        ? "公開済み・お客様の選択待ち"
                        : "物語案2案を顧客へ公開する →"}
                    </button>
                  </section>

                  <section className="admin-card" id="admin-stills">
                    <div className="card-head">
                      <div>
                        <p className="eyebrow">STORYBOOK PAGES</p>
                        <h3>絵本ページと文章の確認依頼</h3>
                      </div>
                      <span>
                        {sceneStills.length}枚 · 確認版{" "}
                        {order.stills_review_version} · 調整{" "}
                        {order.stills_revision_used}/
                        {order.stills_revision_limit}場面
                      </span>
                    </div>
                    <aside className="admin-operation-note strong">
                      <strong>
                        動画化の前に、絵本ページと物語の文章をお客様へ確認してもらいます。
                      </strong>
                      <span>
                        各ページには短い物語文が必要です。この文章はお客様の確認画面に表示され、承認後は自動編集で映像の字幕になります。
                      </span>
                    </aside>
                    <ol className="admin-stills-flow" aria-label="絵本ページの確認フロー">
                      <li><strong>1</strong><span>管理者が画像と物語文を追加</span></li>
                      <li><strong>2</strong><span>「公開する」で顧客へ通知</span></li>
                      <li><strong>3</strong><span>顧客が承認または調整依頼</span></li>
                    </ol>
                    {order.status === "stills_review" &&
                    order.stills_change_open ? (
                      <aside className="admin-operation-note warning">
                        <strong>
                          お客様から絵本ページの調整依頼があります。
                        </strong>
                        <span>
                          先に調整作業を開始し、差し替え後に改めて公開してください。再公開するまでお客様は承認できません。
                        </span>
                        <button
                          className="button button-primary"
                          type="button"
                          disabled={saving}
                          onClick={beginStillsRevision}
                        >
                          調整を開始する →
                        </button>
                      </aside>
                    ) : order.status === "stills_review" ? (
                      <aside className="admin-operation-note strong">
                        <strong>お客様の確認待ちです。</strong>
                        <span>
                          公開済みの絵本ページと文章は、確認中に差し替えできません。
                        </span>
                      </aside>
                    ) : (
                      !canPrepareStills && (
                        <aside className="admin-operation-note warning">
                          <strong>絵本ページを管理できません。</strong>
                          <span>
                            {!photoAnalysisApproved
                              ? "先に物語ごとの制作素材を承認してください。"
                              : order.payment_status !== "paid"
                                ? "先に入金確認を保存してください。"
                                : !consentCurrent
                                  ? "お客様が制作室へログインし、画面上部の「現在の同意内容を確認する」から3項目を記録する必要があります。"
                                  : "物語案の選択後に管理できます。"}
                          </span>
                        </aside>
                      )
                    )}
                    {order.stills_approved_at && (
                      <aside className="admin-operation-note strong">
                        <strong>
                          お客様が絵本ページと文章を確定済みです。
                        </strong>
                        <span>
                          {formatDateTime(order.stills_approved_at)} · 確認版{" "}
                          {order.stills_approved_version ??
                            order.stills_review_version}{" "}
                          を承認済みです。映像制作へ進めてください。
                        </span>
                      </aside>
                    )}
                    {sceneStills.length > 0 && (
                      <div className="admin-photo-grid">
                        {sceneStills.map((asset) => (
                          <div className="admin-still-item" key={asset.id}>
                            {assetUrls[asset.id] ? (
                              <a
                                href={assetUrls[asset.id]}
                                target="_blank"
                                rel="noreferrer"
                              >
                                <span
                                  className="admin-photo-thumb"
                                  role="img"
                                  aria-label={
                                    asset.scene_title ?? asset.original_filename
                                  }
                                  style={{
                                    backgroundImage: `url(${assetUrls[asset.id]})`,
                                  }}
                                />
                              </a>
                            ) : (
                              <span>読み込み中</span>
                            )}
                            <small>
                              {String(asset.scene_sort_order + 1).padStart(
                                2,
                                "0",
                              )}{" "}
                              · {asset.scene_title ?? asset.original_filename}
                            </small>
                            {canPrepareStills ? (
                              <label className="admin-scene-caption-editor">
                                <span>このページの物語文</span>
                                <textarea
                                  rows={3}
                                  maxLength={120}
                                  value={captionDrafts[asset.id] ?? ""}
                                  onChange={(event) =>
                                    setCaptionDrafts((current) => ({
                                      ...current,
                                      [asset.id]: event.target.value,
                                    }))
                                  }
                                />
                                <button
                                  className="button button-outline"
                                  type="button"
                                  disabled={
                                    saving ||
                                    !(captionDrafts[asset.id] ?? "").trim() ||
                                    (captionDrafts[asset.id] ?? "").trim() ===
                                      (asset.story_caption ?? "")
                                  }
                                  onClick={() => saveSceneCaption(asset)}
                                >
                                  文章を保存
                                </button>
                              </label>
                            ) : (
                              <p className="admin-scene-caption">
                                {asset.story_caption ?? "物語文なし"}
                              </p>
                            )}
                            {canPrepareStills && (
                              <button
                                className="button button-outline"
                                type="button"
                                disabled={saving}
                                onClick={() => deleteSceneStill(asset)}
                              >
                                削除
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                    {canPrepareStills && (
                      <div className="admin-still-upload-grid">
                        {memories.map((memory, index) => {
                          const registeredStill = sceneStills.find(
                            (asset) => asset.scene_sort_order === index,
                          );
                          const selectedFile = stillFiles[memory.id];
                          const caption = stillCaptions[memory.id] ?? "";
                          return (
                            <article
                              className={`admin-still-upload-card${
                                registeredStill ? " complete" : ""
                              }`}
                              key={memory.id}
                            >
                              <header>
                                <span>
                                  PAGE {String(index + 1).padStart(2, "0")}
                                </span>
                                <strong>{memory.title}</strong>
                                <small>
                                  {registeredStill ? "登録済み" : "未登録"}
                                </small>
                              </header>
                              {registeredStill ? (
                                <div className="admin-still-upload-complete">
                                  <p>
                                    画像と物語文を登録済みです。差し替える場合は、上の登録済みページを削除してください。
                                  </p>
                                  <span>
                                    {registeredStill.story_caption ??
                                      "物語文が未入力です。上の欄で保存してください。"}
                                  </span>
                                </div>
                              ) : (
                                <>
                                  <label>
                                    <span>画像ファイル（JPG / PNG / WebP）</span>
                                    <input
                                      key={stillInputKeys[memory.id] ?? 0}
                                      type="file"
                                      accept="image/jpeg,image/png,image/webp"
                                      disabled={saving}
                                      onChange={(event) =>
                                        setStillFiles((current) => ({
                                          ...current,
                                          [memory.id]:
                                            event.target.files?.[0] ?? null,
                                        }))
                                      }
                                    />
                                  </label>
                                  <label>
                                    <span>
                                      このページの物語文{" "}
                                      <small>お客様確認・映像字幕用</small>
                                    </span>
                                    <textarea
                                      rows={3}
                                      value={caption}
                                      maxLength={120}
                                      onChange={(event) =>
                                        setStillCaptions((current) => ({
                                          ...current,
                                          [memory.id]: event.target.value,
                                        }))
                                      }
                                      placeholder="画像制作時に返された日本語の一文を貼り付けてください。"
                                    />
                                  </label>
                                  <button
                                    className="button button-outline"
                                    type="button"
                                    disabled={
                                      saving ||
                                      !selectedFile ||
                                      !caption.trim()
                                    }
                                    onClick={() =>
                                      uploadSceneStill(memory, index)
                                    }
                                  >
                                    {saving
                                      ? "追加中…"
                                      : `ページ${index + 1}を追加`}
                                  </button>
                                </>
                              )}
                            </article>
                          );
                        })}
                      </div>
                    )}
                    {canPrepareStills && (
                      <div className="admin-still-actions">
                        <button
                          className="button button-primary"
                          type="button"
                          disabled={saving || !allSceneCaptionsReady}
                          onClick={publishSceneStills}
                        >
                          絵本ページと文章を公開する →
                        </button>
                      </div>
                    )}
                    <p className="admin-operation-note">
                      お客様の調整依頼は再公開するまで承認を止めます。公開後にメッセージを「対応済み」にし、確認版ごとに承認記録を残します。
                    </p>
                  </section>

                  <section className="admin-card" id="admin-render">
                    <div className="card-head">
                      <div>
                        <p className="eyebrow">STORYBOOK ASSEMBLY</p>
                        <h3>映像の自動編集</h3>
                        <p className="admin-operation-note">
                          映像全体が見えるよう比率を保って配置し、下のアイボリー色の余白に字幕を表示します。字幕は最大2行です。変更済みの配置は、再編集した映像から反映されます。
                        </p>
                      </div>
                      <span>
                        {assemblyClipCount}/5本
                        {` · 完成約${estimatedSeconds}秒`}
                      </span>
                    </div>

                    {!renderAvailable && (
                      <aside className="admin-operation-note warning">
                        <strong>この環境では編集を実行できません。</strong>
                        <span>
                          映像の編集はローカルの制作環境でのみ動作します。ターミナルで{" "}
                          <code>npm run dev:operator</code> を実行し、localhost
                          の管理画面から操作してください。
                        </span>
                      </aside>
                    )}

                    {renderAvailable && (
                      <aside className="admin-operation-note strong">
                        <strong>
                          5つの物語へ、合計5本のクリップを追加します。
                        </strong>
                        <span>
                          5物語すべて各5秒の1本で完結し、物語の間だけページをめくります。
                        </span>
                      </aside>
                    )}

                    {renderAvailable && !canRenderFilm && (
                      <aside className="admin-operation-note warning">
                        <strong>まだ編集を開始できません。</strong>
                        <span>
                          {!photoAnalysisApproved
                            ? "先に物語ごとの制作素材を承認してください。"
                            : order.payment_status !== "paid"
                              ? "先に入金確認を保存してください。"
                              : !consentCurrent
                                ? "お客様が制作室へログインし、画面上部の「現在の同意内容を確認する」から3項目を記録する必要があります。"
                                : !order.stills_approved_at
                                  ? "お客様が絵本ページと文章を承認するまで編集できません。"
                                  : "進行状況を「約40秒の映像を制作しています」へ進めてください。"}
                        </span>
                      </aside>
                    )}

                    {renderAvailable && sceneStills.length > 0 && (
                      <>
                        <p className="admin-render-section-label">
                          STORY · 動画生成AI（全5本 · 各5秒）
                        </p>
                        <div className="admin-render-clips">
                          {sceneStills.map((still) => {
                            const takes: Array<1> = [1];
                            return (
                              <article
                                key={still.id}
                                className="admin-render-clip"
                              >
                              {assetUrls[still.id] ? (
                                <span
                                  className="admin-photo-thumb"
                                  role="img"
                                  aria-label={still.scene_title ?? "絵本ページ"}
                                  style={{
                                    backgroundImage: `url(${assetUrls[still.id]})`,
                                  }}
                                />
                              ) : (
                                <span className="admin-photo-thumb">
                                  読み込み中
                                </span>
                              )}
                              <div>
                                <strong>
                                  {String(still.scene_sort_order + 1).padStart(
                                    2,
                                    "0",
                                  )}{" "}
                                  · {still.scene_title ?? "場面"}
                                </strong>
                                <label className="admin-scene-caption-editor">
                                  <span>映像の字幕 · Enterで改行（最大2行）</span>
                                  <textarea
                                    rows={3}
                                    maxLength={500}
                                    disabled={rendering}
                                    value={filmCaptions[still.id] ?? still.story_caption ?? ""}
                                    onChange={(event) => {
                                      const next = { ...filmCaptions, [still.id]: event.target.value };
                                      setFilmCaptions(next);
                                      try { localStorage.setItem(`wm-film-captions:${order.id}`, JSON.stringify(next)); } catch { /* Keep the in-memory draft. */ }
                                    }}
                                  />
                                </label>
                                <small>この入力内容で映像を制作します。下書きはこのブラウザに保存されます。改行なしの場合は自動で折り返します。</small>
                                <div aria-label="字幕の改行プレビュー" style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", textAlign: "center", background: "#f4f0e8", padding: "12px", fontSize: "12px" }}>
                                  {filmCaptions[still.id] ?? still.story_caption}
                                </div>
                                <small>改行位置の確認用です。映像の文字幅を超える場合は、文章を短くしてください。</small>
                                <div className="admin-story-takes">
                                  {takes.map((take) => {
                                    const clip = clipByStillAndTake.get(
                                      `${still.id}:${take}`,
                                    );
                                    return (
                                      <section
                                        key={`${still.id}-take-${take}`}
                                        className={clip ? "ready" : ""}
                                      >
                                        <span>
                                          動画生成AI · 5秒で完結
                                        </span>
                                        {clip ? (
                                          <>
                                            {assetUrls[clip.id] && (
                                              <ClipZoomEditor key={clip.id} src={assetUrls[clip.id]} value={clipZooms[clip.id] ?? DEFAULT_ZOOM} disabled={rendering}
                                                onChange={value => {
                                                  setClipZooms(current => ({ ...current, [clip.id]: value }));
                                                  try { localStorage.setItem(`wm-clip-zoom:${clip.id}`, JSON.stringify(value)); } catch { /* Keep draft in memory. */ }
                                                }} />
                                            )}
                                            <button
                                              className="button button-outline"
                                              type="button"
                                              disabled={
                                                saving ||
                                                rendering ||
                                                !canRenderFilm
                                              }
                                              onClick={() =>
                                                deleteRenderClip(clip)
                                              }
                                            >
                                              このクリップを削除
                                            </button>
                                          </>
                                        ) : (
                                          <label
                                            className={
                                              saving ||
                                              rendering ||
                                              !canRenderFilm
                                                ? "admin-render-upload disabled"
                                                : "admin-render-upload"
                                            }
                                          >
                                            <input
                                              key={`${clipInputKey}-${take}`}
                                              type="file"
                                              accept="video/mp4,video/quicktime,video/webm"
                                              disabled={
                                                saving ||
                                                rendering ||
                                                !canRenderFilm
                                              }
                                              onChange={(event) => {
                                                const file =
                                                  event.target.files?.[0];
                                                if (file)
                                                  uploadRenderClip(still, file);
                                              }}
                                            />
                                            <span>
                                              動画を選ぶ
                                            </span>
                                          </label>
                                        )}
                                      </section>
                                    );
                                  })}
                                </div>
                              </div>
                              </article>
                            );
                          })}
                        </div>
                      </>
                    )}

                    {renderAvailable && sceneStills.length === 0 && (
                      <p className="admin-empty-copy">
                        先に絵本ページと文章を登録し、お客様の承認を受けてください。
                      </p>
                    )}

                    {renderAvailable && canRenderFilm && (
                      <>
                        <div className="admin-form-grid">
                          <label>
                            <span>映像のタイトル</span>
                            <input
                              value={filmTitle}
                              onChange={(event) =>
                                setFilmTitle(event.target.value)
                              }
                              maxLength={80}
                              disabled={rendering}
                            />
                          </label>
                          <label>
                            <span>小見出し</span>
                            <input
                              value={filmKicker}
                              onChange={(event) =>
                                setFilmKicker(event.target.value)
                              }
                              maxLength={40}
                              disabled={rendering}
                            />
                          </label>
                          <label className="wide">
                            <span>
                              エンディングの文章{" "}
                              <small>改行がそのまま行になります</small>
                            </span>
                            <textarea
                              rows={4}
                              value={filmEndingText}
                              onChange={(event) =>
                                setFilmEndingText(event.target.value)
                              }
                              maxLength={600}
                              disabled={rendering}
                            />
                          </label>
                          <label>
                            <span>エンディングの署名</span>
                            <input
                              value={filmEndingMark}
                              onChange={(event) =>
                                setFilmEndingMark(event.target.value)
                              }
                              maxLength={40}
                              disabled={rendering}
                            />
                          </label>
                          <label>
                            <span>BGM</span>
                            <select
                              value={filmBgm}
                              onChange={(event) =>
                                setFilmBgm(event.target.value)
                              }
                              disabled={rendering}
                            >
                              <option value="">BGMなし</option>
                              {bgmTracks.map((track) => (
                                <option key={track} value={track}>
                                  {track}
                                </option>
                              ))}
                            </select>
                          </label>
                        </div>
                        <aside className="admin-operation-note">
                          上で編集した字幕と改行を、新しく制作する映像に反映します。各クリップのプレビューと以前の完成映像は変更されません。動く絵本の色と紙の質感を保つため、シネマ調の黒帯・粒子加工は使用しません。
                        </aside>
                        <div className="admin-still-actions">
                          <button
                            className="button button-primary"
                            type="button"
                            disabled={
                              saving || rendering || !allRenderClipsReady
                            }
                            onClick={startRender}
                          >
                            {rendering ? "編集中…" : "編集を開始する →"}
                          </button>
                        </div>
                        {assemblyClipCount > 0 && !allRenderClipsReady && (
                          <p className="admin-operation-note">
                            5つの5秒物語クリップがすべて揃うと編集を開始できます。
                          </p>
                        )}
                        {renderProgress && (
                          <p className="admin-export-progress" role="status">
                            {renderProgress}
                          </p>
                        )}
                        {rendering && (
                          <p className="admin-operation-note">
                            編集中はこのタブを閉じないでください。数分かかります。
                          </p>
                        )}
                      </>
                    )}

                    {assembledFilms.length > 0 && (
                      <div className="admin-video-history">
                        <strong>編集された映像</strong>
                        {assembledFilms.map((asset, index) => (
                          <div className="admin-render-result" key={asset.id}>
                            <strong>{index === 0 ? "最新の編集結果" : "以前の編集結果"}</strong>
                            {assetUrls[asset.id] ? (
                              <video
                                src={assetUrls[asset.id]}
                                controls
                                preload="metadata"
                              />
                            ) : (
                              <span>読み込み中</span>
                            )}
                            <div>
                              <small>
                                {new Date(asset.created_at).toLocaleString("ja-JP", { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" })} ·{" "}
                                {(asset.file_size / 1024 / 1024).toFixed(1)} MB
                              </small>
                              <button
                                className="button button-primary"
                                type="button"
                                disabled={
                                  saving || rendering || !canUploadReview
                                }
                                onClick={() => promoteAssembledFilm(asset)}
                              >
                                確認映像として公開する →
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    <p className="admin-operation-note">
                      編集された映像はお客様には表示されません。内容を確認したうえで「確認映像として公開する」を押すと、お客様の制作室に表示され、チャットと登録メールでお知らせします。進行状況は「完成前の映像をご確認ください」へ進みます。
                    </p>
                  </section>

                  <section className="admin-card" id="admin-revisions">
                    <div className="card-head">
                      <div>
                        <p className="eyebrow">REVISION REQUESTS</p>
                        <h3>修正依頼</h3>
                      </div>
                      <span>
                        {order.revision_used}/{order.revision_limit}場面使用
                      </span>
                    </div>
                    {revisions.length ? (
                      <div className="admin-work-list">
                        {revisions.map((revision) => (
                          <article key={revision.id}>
                            <div>
                              <span
                                className={
                                  revision.status === "open"
                                    ? "work-status open"
                                    : "work-status"
                                }
                              >
                                {revision.status === "open"
                                  ? "対応が必要"
                                  : "対応済み"}
                              </span>
                              <small>{formatDate(revision.created_at)}</small>
                            </div>
                            <strong>
                              {revision.category} · {revision.scene_count ?? 1}
                              場面
                            </strong>
                            {(revision.memory_ids?.length ?? 0) > 0 && (
                              <small>
                                {(revision.memory_ids ?? [])
                                  .map(
                                    (memoryId) =>
                                      memories.find(
                                        (memory) => memory.id === memoryId,
                                      )?.title,
                                  )
                                  .filter(Boolean)
                                  .join(" / ")}
                              </small>
                            )}
                            <p>{revision.body}</p>
                            {revision.status === "open" && (
                              <button
                                className="button button-outline"
                                type="button"
                                disabled={saving}
                                onClick={() => resolveRevision(revision.id)}
                              >
                                対応完了にする
                              </button>
                            )}
                          </article>
                        ))}
                      </div>
                    ) : (
                      <p className="admin-empty-copy">
                        修正依頼はまだありません。
                      </p>
                    )}
                    <p className="admin-operation-note">
                      修正版を「完成前の確認映像」として公開してから、該当依頼を対応完了にしてください。上限はDBでも
                      映像は合計{order.revision_limit}場面に制限されています。
                    </p>
                  </section>

                  <section className="admin-card" id="admin-metrics">
                    <div className="card-head">
                      <div>
                        <p className="eyebrow">FIRST 20 METRICS</p>
                        <h3>制作コストの記録</h3>
                      </div>
                      <span>運営者のみ</span>
                    </div>
                    <p className="admin-operation-note">
                      最初の20組は、実制作にかかった時間と動画制作ツール使用量を残します。次の料金・制作枠を判断するための内部メモで、お客様には表示されません。
                    </p>
                    <div className="admin-form-grid">
                      <label>
                        <span>制作時間（分）</span>
                        <input
                          type="number"
                          min="0"
                          value={productionWorkMinutes}
                          onChange={(event) =>
                            setProductionWorkMinutes(Number(event.target.value))
                          }
                        />
                      </label>
                      <label>
                        <span>動画制作ツール使用クレジット</span>
                        <input
                          type="number"
                          min="0"
                          value={runwayCreditsUsed}
                          onChange={(event) =>
                            setRunwayCreditsUsed(Number(event.target.value))
                          }
                        />
                      </label>
                      <label>
                        <span>生成回数</span>
                        <input
                          type="number"
                          min="0"
                          value={runwayGenerationCount}
                          onChange={(event) =>
                            setRunwayGenerationCount(Number(event.target.value))
                          }
                        />
                      </label>
                      <label>
                        <span>再生成回数</span>
                        <input
                          type="number"
                          min="0"
                          value={runwayRetryCount}
                          onChange={(event) =>
                            setRunwayRetryCount(Number(event.target.value))
                          }
                        />
                      </label>
                      <label className="wide">
                        <span>制作メモ（任意）</span>
                        <textarea
                          rows={3}
                          maxLength={3000}
                          value={productionLog}
                          onChange={(event) =>
                            setProductionLog(event.target.value)
                          }
                          placeholder="例：外見テストを2回作成。リードの形を修正して3回目を採用。"
                        />
                      </label>
                    </div>
                    <button
                      className="button button-outline"
                      type="button"
                      disabled={saving}
                      onClick={saveProductionMetrics}
                    >
                      制作記録を保存
                    </button>
                  </section>

                  <section className="admin-card" id="admin-video">
                    <div className="card-head">
                      <div>
                        <p className="eyebrow">VIDEO WORKFLOW</p>
                        <h3>
                          {videoMode === "review"
                            ? "完成前の確認映像"
                            : "完成映像の最終納品"}
                        </h3>
                      </div>
                      <span>{videoMode === "final" && !plan.includesWebsite ? "MP4" : "MP4 / MOV / WebM"}</span>
                    </div>
                    <div className="admin-video-tabs">
                      <button
                        type="button"
                        className={videoMode === "review" ? "active" : ""}
                        onClick={() => {
                          setVideoMode("review");
                          clearVideo();
                        }}
                      >
                        1. 顧客確認用
                      </button>
                      <button
                        type="button"
                        className={videoMode === "final" ? "active" : ""}
                        onClick={() => {
                          setVideoMode("final");
                          clearVideo();
                        }}
                      >
                        2. 最終納品
                      </button>
                    </div>
                    {videoMode === "review" ? (
                      <>
                        <aside className="admin-operation-note strong">
                          <strong>
                            このアップロードでは納品済みになりません。
                          </strong>
                          <span>
                            お客様の制作室に確認映像を表示し、チャットと登録メールでお知らせします。状態は「完成前の映像をご確認ください」へ進みます。
                          </span>
                        </aside>
                        {!canUploadReview && (
                          <aside className="admin-operation-note warning">
                            <strong>確認映像を公開できません。</strong>
                            <span>
                              {order.payment_status !== "paid"
                                ? "先に入金確認を保存してください。"
                                : !consentCurrent
                                  ? "お客様が制作室へログインし、画面上部の「現在の同意内容を確認する」から3項目を記録する必要があります。"
                                  : "物語案の選択後、進行状況を「動く絵本を制作しています」へ進めてください。"}
                            </span>
                          </aside>
                        )}
                      </>
                    ) : (
                      <>
                        <div className="admin-form-grid">
                          <label>
                            <span>完成映像のタイトル</span>
                            <input
                              value={deliveryTitle}
                              onChange={(event) =>
                                setDeliveryTitle(event.target.value)
                              }
                            />
                          </label>
                          <label className="wide">
                            <span>{plan.includesWebsite ? "専用ホームページに表示するメッセージ" : "完成映像に添える納品メッセージ"}</span>
                            <textarea
                              rows={3}
                              value={deliveryMessage}
                              onChange={(event) =>
                                setDeliveryMessage(event.target.value)
                              }
                            />
                          </label>
                        </div>
                        {!canUploadFinal && (
                          <aside className="admin-operation-note warning">
                            <strong>まだ最終納品できません。</strong>
                            <span>
                              {order.status === "delivered"
                                ? plan.includesWebsite
                                  ? "この注文はすでに最終納品済みです。現在の完成映像はお客様の制作室と専用ホームページで確認できます。"
                                  : "この注文はすでに最終納品済みです。現在の完成映像はお客様の制作室で確認できます。"
                                : order.payment_status !== "paid"
                                ? "入金確認が必要です。"
                                : !consentCurrent
                                  ? "お客様が制作室へログインし、画面上部の「現在の同意内容を確認する」から3項目を記録する必要があります。"
                                  : openRevisions.length
                                    ? "未対応の修正依頼をすべて解決してください。"
                                    : !order.customer_approved_at
                                      ? "お客様が確認映像の「この映像で確定する」を押すまでお待ちください。"
                                      : "お客様が承認した映像と制作工程を確認してください。"}
                            </span>
                          </aside>
                        )}
                      </>
                    )}
                    <label
                      className={
                        saving ||
                        (videoMode === "review"
                          ? !canUploadReview
                          : !canUploadFinal)
                          ? "admin-video-upload disabled"
                          : "admin-video-upload"
                      }
                    >
                      <input
                        key={videoInputKey}
                        type="file"
                        accept={videoMode === "final" && !plan.includesWebsite ? "video/mp4" : "video/mp4,video/quicktime,video/webm"}
                        disabled={
                          saving ||
                          (videoMode === "review"
                            ? !canUploadReview
                            : !canUploadFinal)
                        }
                        onChange={selectVideo}
                      />
                      <strong>
                        {videoFile
                          ? "別の映像を選ぶ"
                          : videoMode === "review"
                            ? "確認映像を選ぶ"
                            : "完成映像を選ぶ"}
                      </strong>
                      <small>
                        選択しただけでは公開・納品されません。次の確認欄で確定します。
                      </small>
                    </label>
                    {videoFile && (
                      <div
                        className="admin-delivery-review"
                        role="group"
                        aria-label="映像アップロードの最終確認"
                      >
                        <p className="eyebrow">UPLOAD CHECK</p>
                        <h4>
                          {videoMode === "review"
                            ? "まだ顧客へ公開されていません"
                            : "まだ納品されていません"}
                        </h4>
                        <dl>
                          <div>
                            <dt>お客様</dt>
                            <dd>
                              {order.pet_name}ちゃん ·{" "}
                              {customer?.full_name ||
                                customer?.email ||
                                "登録ユーザー"}
                            </dd>
                          </div>
                          <div>
                            <dt>ファイル</dt>
                            <dd>{videoFile.name}</dd>
                          </div>
                          <div>
                            <dt>サイズ</dt>
                            <dd>
                              {(videoFile.size / 1024 / 1024).toFixed(1)} MB
                            </dd>
                          </div>
                          <div>
                            <dt>用途</dt>
                            <dd>
                              {videoMode === "review"
                                ? "完成前の顧客確認"
                                : "最終納品"}
                            </dd>
                          </div>
                        </dl>
                        <label className="admin-delivery-check">
                          <input
                            type="checkbox"
                            checked={videoChecked}
                            onChange={(event) =>
                              setVideoChecked(event.target.checked)
                            }
                          />
                          <span>お客様名・ファイル名・用途を確認しました</span>
                        </label>
                        <div>
                          <button
                            className="button button-outline"
                            type="button"
                            disabled={saving}
                            onClick={clearVideo}
                          >
                            選び直す
                          </button>
                          <button
                            className="button button-primary"
                            type="button"
                            disabled={
                              saving ||
                              !videoChecked ||
                              (videoMode === "review"
                                ? !canUploadReview
                                : !canUploadFinal)
                            }
                            onClick={uploadVideo}
                          >
                            {saving
                              ? "アップロード中…"
                              : videoMode === "review"
                                ? "確認映像として公開する →"
                                : plan.includesWebsite ? "確認した内容で納品する →" : "動画を納品する →"}
                          </button>
                        </div>
                      </div>
                    )}
                    {reviewVideos.length > 0 && (
                      <div className="admin-video-history">
                        <strong>公開済みの確認映像</strong>
                        {reviewVideos.map((asset) => (
                          <a
                            href={assetUrls[asset.id]}
                            target="_blank"
                            rel="noreferrer"
                            key={asset.id}
                          >
                            {asset.original_filename}
                            <small>{formatDate(asset.created_at)}</small>
                          </a>
                        ))}
                      </div>
                    )}
                    {videoMode === "final" && finalVideos.length > 0 && (
                      <div className="admin-video-history">
                        <strong>登録済みの完成映像</strong>
                        {finalVideos.map((asset) => (
                          <div className="admin-video-retry" key={asset.id}>
                            <a
                              href={assetUrls[asset.id]}
                              target="_blank"
                              rel="noreferrer"
                            >
                              {asset.original_filename}
                              <small>{formatDate(asset.created_at)}</small>
                            </a>
                            <button
                              className="button button-outline"
                              type="button"
                              disabled={saving || !canUploadFinal}
                              onClick={() => retryDelivery(asset)}
                            >
                              この映像で納品を再試行
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>

                  <section
                    className="admin-card admin-danger-card"
                    id="admin-danger"
                  >
                    <div className="card-head">
                      <div>
                        <p className="eyebrow">ORDER CANCELLATION</p>
                        <h3>キャンセル・データ削除</h3>
                      </div>
                      <span>取り消せない操作</span>
                    </div>

                    {order.status === "cancelled" ? (
                      <>
                        <aside className="admin-operation-note warning">
                          <strong>この注文はキャンセル済みです。</strong>
                          <span>
                            進行状況を元に戻すことはできません。お客様の写真・映像を消す場合は下の操作を使ってください。
                          </span>
                        </aside>

                        <div className="admin-danger-action">
                          <div>
                            <strong>お客様の写真・映像を削除する</strong>
                            <span>
                              お預かりした写真と映像をすべて消します。注文番号・金額・お支払い履歴は帳簿用に残ります。
                            </span>
                          </div>
                          <button
                            className="button button-outline"
                            type="button"
                            disabled={saving}
                            onClick={purgeOrderFiles}
                          >
                            写真・映像を削除する
                          </button>
                        </div>

                        <div className="admin-danger-action">
                          <div>
                            <strong>注文を完全に削除する</strong>
                            {order.payment_status === "pending" ? (
                              <span>
                                写真・メッセージ・履歴を含めてすべて消えます。確認のため注文番号
                                <code>{order.order_number}</code>
                                を入力してください。
                              </span>
                            ) : (
                              <span>
                                この注文にはお支払い履歴があるため、完全削除はできません。上の「写真・映像を削除する」をご利用ください。
                              </span>
                            )}
                          </div>
                          {order.payment_status === "pending" && (
                            <div className="admin-danger-confirm">
                              <input
                                value={deleteConfirmNumber}
                                onChange={(event) =>
                                  setDeleteConfirmNumber(event.target.value)
                                }
                                placeholder={order.order_number}
                                aria-label="確認用の注文番号"
                              />
                              <button
                                className="button button-danger"
                                type="button"
                                disabled={
                                  saving ||
                                  deleteConfirmNumber.trim() !==
                                    order.order_number
                                }
                                onClick={deleteOrder}
                              >
                                完全に削除する
                              </button>
                            </div>
                          )}
                        </div>
                      </>
                    ) : order.status === "delivered" ? (
                      <aside className="admin-operation-note warning">
                        <strong>納品済みの注文はキャンセルできません。</strong>
                        <span>
                          返金や取り消しが必要な場合は、決済側の対応とあわせてご検討ください。
                        </span>
                      </aside>
                    ) : (
                      <>
                        <aside className="admin-operation-note warning">
                          <strong>キャンセルすると元に戻せません。</strong>
                          <span>
                            制作は停止し、お客様の制作室でも進行できなくなります。写真などのデータはキャンセル後に別途削除できます。
                          </span>
                        </aside>
                        {order.payment_status === "paid" && (
                          <aside className="admin-operation-note warning">
                            <strong>お支払い済みの注文です。</strong>
                            <span>
                              返金はStripe側での対応が必要です。キャンセル操作では返金されません。
                            </span>
                          </aside>
                        )}
                        <label className="admin-danger-reason">
                          <span>キャンセル理由（記録に残ります）</span>
                          <textarea
                            rows={2}
                            value={cancelReason}
                            maxLength={500}
                            onChange={(event) =>
                              setCancelReason(event.target.value)
                            }
                            placeholder="例：お客様のご都合により取り消しのご依頼"
                          />
                        </label>
                        <button
                          className="button button-danger"
                          type="button"
                          disabled={saving || !cancelReason.trim()}
                          onClick={cancelOrder}
                        >
                          この注文をキャンセルする
                        </button>
                      </>
                    )}
                  </section>
                </div>
                <button type="button" ref={chatToggleRef}
                  className={chatStyles.toggle}
                  aria-expanded={mobileChatOpen} aria-controls="admin-message"
                  onClick={() => setMobileChatOpen(!mobileChatOpen)}>
                  {mobileChatOpen ? "閉じる ×" : "お客様とチャット"}
                  {!mobileChatOpen && openMessages.length > 0 && <span>{openMessages.length}件 未対応</span>}
                </button>
                <aside
                  ref={chatPanelRef}
                  className={`admin-card admin-chat-panel ${chatStyles.panel}${mobileChatOpen ? ` ${chatStyles.open}` : ""}`}
                  id="admin-message"
                  aria-label={`${order.pet_name}のご家族との連絡`}
                >
                  <div className="card-head">
                    <div>
                      <p className="eyebrow">MESSAGES</p>
                      <h3>お客様との連絡</h3>
                      <small className="admin-chat-customer">{order.pet_name}のご家族</small>
                    </div>
                    <span>{openMessages.length}件 未対応</span>
                    <button type="button" className={chatStyles.close} aria-label="チャットを閉じる"
                      onClick={() => { setMobileChatOpen(false); chatToggleRef.current?.focus(); }}>×</button>
                  </div>
                  <p className="admin-chat-guide">
                    ここから送った内容は制作室に保存され、お客様にはメールでも新着をお知らせします。
                  </p>
                  {customerInputPending && (
                    <aside className="admin-operation-note warning">
                      <strong>
                        送信すると「お客様へ追加確認が必要」へ変更します。
                      </strong>
                      <span>
                        確認したい内容を書いてから送信してください。まだ状態は変わっていません。
                        <button
                          type="button"
                          className="admin-inline-cancel"
                          onClick={cancelCustomerInputRequest}
                        >
                          この連絡を取りやめる
                        </button>
                      </span>
                    </aside>
                  )}
                  <div
                    className="admin-work-list admin-message-list"
                    ref={messageListRef}
                  >
                    {messages.length ? (
                      messages.map((message) => {
                        const fromCustomer =
                          message.sender_id === order.user_id;
                        return (
                          <article
                            className={fromCustomer ? "customer" : "admin"}
                            key={message.id}
                          >
                            <div>
                              <span
                                className={
                                  fromCustomer && message.status === "open"
                                    ? "work-status open"
                                    : "work-status"
                                }
                              >
                                {fromCustomer
                                  ? message.status === "open"
                                    ? "未対応"
                                    : "対応済み"
                                  : "運営から送信"}
                              </span>
                              <small>
                                {formatDateTime(message.created_at)}
                              </small>
                            </div>
                            {message.body && <p>{message.body}</p>}
                            {message.attachment_path &&
                              messageAttachmentUrls[message.attachment_path] && (
                                <a
                                  className="admin-message-attachment"
                                  href={messageAttachmentUrls[message.attachment_path]}
                                  target="_blank"
                                  rel="noreferrer"
                                >
                                  <img
                                    src={messageAttachmentUrls[message.attachment_path]}
                                    alt="添付写真"
                                  />
                                </a>
                              )}
                            {fromCustomer && message.status === "open" && (
                              <button
                                className="button button-outline"
                                type="button"
                                disabled={saving}
                                onClick={() => resolveMessage(message.id)}
                              >
                                対応済みにする
                              </button>
                            )}
                          </article>
                        );
                      })
                    ) : (
                      <p className="admin-empty-copy">
                        メッセージはまだありません。
                      </p>
                    )}
                  </div>
                  <form className="admin-message-form" onSubmit={sendMessage}>
                    {messageAttachmentPreviewUrl && (
                      <div className="admin-message-pending-attachment">
                        <img
                          src={messageAttachmentPreviewUrl}
                          alt="送信する写真のプレビュー"
                        />
                        <button
                          type="button"
                          aria-label="写真を取り消す"
                          onClick={clearMessageAttachment}
                        >
                          ×
                        </button>
                      </div>
                    )}
                    {messageAttachmentError && (
                      <p className="admin-message-attachment-error">
                        {messageAttachmentError}
                      </p>
                    )}
                    <label>
                      <span>お客様へのメッセージ</span>
                      <textarea
                        ref={messageComposerRef}
                        name="body"
                        rows={5}
                        enterKeyHint="enter"
                        maxLength={3000}
                        value={messageDraft}
                        onChange={(event) =>
                          setMessageDraft(event.target.value)
                        }
                        placeholder="追加写真のお願い、確認事項、進行状況など"
                      />
                      <small>
                        メール本文には内容を載せず、制作室に新着があることだけをお知らせします。
                      </small>
                    </label>
                    <input
                      ref={messageFileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
                      className="admin-message-file-input"
                      onChange={pickMessageAttachment}
                      aria-hidden="true"
                      tabIndex={-1}
                    />
                    <div className="admin-message-form-actions">
                      <button
                        type="button"
                        className="button button-outline"
                        disabled={saving}
                        onClick={() => messageFileInputRef.current?.click()}
                      >
                        写真を添付
                      </button>
                      <button
                        className="button button-primary"
                        type="submit"
                        disabled={
                          saving || (!messageDraft.trim() && !messageAttachmentFile)
                        }
                      >
                        {saving
                          ? "送信中…"
                          : customerInputPending
                            ? "送信して追加確認へ変更する →"
                            : "メッセージを送る"}
                      </button>
                    </div>
                  </form>
                </aside>
              </div>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
