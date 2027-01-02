import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { TopicLinks } from "@/components/TopicLinks";
import { absoluteUrl, SITE_DESCRIPTION } from "@/lib/site";
import { topicPath } from "@/lib/topics";

const questions = [
  {
    id: "start", question: "회원가입 없이 무료로 할 수 있나요?",
    answer: "네. 원하는 테스트를 누르면 브라우저에서 바로 시작해요. 앱 설치나 회원가입 없이 결과 확인과 공유까지 무료로 할 수 있어요.",
    link: "/terms", label: "이용약관",
  },
  {
    id: "choose", question: "친구와 같이 할 심리테스트는 뭐가 좋을까요?",
    answer: "‘내 마음의 편의점’에서 서로가 고를 야식을 먼저 맞혀 보세요. 각자 아홉 가지를 골라 받은 영수증을 비교하면 어떤 선택에서 취향이 갈렸는지 이야기하기 좋아요.",
    link: topicPath("personality"), label: "성격과 연애 유형 테스트 고르기",
  },
  {
    id: "results", question: "결과를 친구에게 어떻게 보내나요?",
    answer: "결과 화면에서 링크를 복사해 친구에게 보내세요. 테스트 소개에서 링크를 복사하면 친구가 처음부터 직접 해 볼 수 있어요.",
    link: "/privacy", label: "공유 정보 안내",
  },
];

export const metadata: Metadata = {
  title: "위블 이용 안내와 주제별 테스트",
  description: SITE_DESCRIPTION,
  alternates: { canonical: "/guide" },
};

export default function GuidePage() {
  const url = absoluteUrl("/guide");
  return (
    <article className="flex flex-col gap-5 py-4">
      <JsonLd data={{
        "@type": "FAQPage", "@id": url, url, inLanguage: "ko",
        mainEntity: questions.map(({ id, question, answer }) => ({
          "@type": "Question", "@id": url + "#" + id, name: question,
          acceptedAnswer: { "@type": "Answer", text: answer },
        })),
      }} />
      <h1 className="text-title-1">위블 이용 안내</h1>
      <p className="text-body text-ink-2">{SITE_DESCRIPTION}</p>
      <h2 className="text-title-3 md:text-title-2">주제별 테스트</h2>
      <TopicLinks />
      <h2 className="text-title-3 md:text-title-2">자주 묻는 질문</h2>
      <div className="divide-y divide-line rounded-xl bg-surface px-5 md:px-7">
        {questions.map(({ id, question, answer, link, label }) => (
          <details id={id} key={id} className="group scroll-mt-24 py-4 md:py-5">
            <summary className="flex cursor-pointer items-center justify-between gap-4 text-subtitle-s md:text-subtitle">
              {question}
              <span aria-hidden className="text-title-3 text-primary group-open:rotate-45">+</span>
            </summary>
            <p className="mt-3 max-w-3xl text-body-s text-ink-2 md:text-body">{answer}</p>
            <Link className="mt-3 inline-block text-label text-primary hover:underline" href={link}>{label} →</Link>
          </details>
        ))}
      </div>
    </article>
  );
}
