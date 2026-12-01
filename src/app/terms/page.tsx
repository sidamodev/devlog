import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: '서비스 이용약관 | devlog',
  description: 'devlog 서비스 이용약관',
};

const EFFECTIVE_DATE = '2026년 11월 30일';
const CONTACT_EMAIL = 'sidamo.dev@gmail.com';

export default function TermsPage() {
  return (
    <article className="w-full pt-1 pb-6 sm:max-w-3xl sm:px-6 sm:pt-2 sm:pb-10">
      <header className="border-b border-border/70 pb-6">
        <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Legal</p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">서비스 이용약관</h1>
        <p className="mt-2 text-sm text-muted-foreground">시행일: {EFFECTIVE_DATE}</p>
      </header>

      <div className="mt-8 space-y-8 text-sm leading-7 text-foreground/90">
        <section className="space-y-2.5">
          <h2 className="text-base font-semibold tracking-tight text-foreground">제1조 (목적)</h2>
          <p>
            본 약관은 <strong>devlog</strong>(이하 &ldquo;서비스&rdquo;)가 제공하는 개발 블로그 작성·열람·검색 및
            커뮤니티 기능의 이용 조건과 이용자 및 서비스 운영자의 권리·의무·책임사항을 규정함을 목적으로 합니다.
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="text-base font-semibold tracking-tight text-foreground">제2조 (계정 및 로그인)</h2>
          <ul className="list-disc space-y-1.5 pl-5 text-foreground/85">
            <li>이용자는 Google 또는 GitHub 소셜 로그인을 통해 계정을 생성하고 서비스를 이용할 수 있습니다.</li>
            <li>게시글 작성 등 일부 기능을 이용하기 위해서는 고유한 공개 프로필 아이디(@username)를 설정해야 합니다.</li>
            <li>이용자는 자신의 소셜 계정 보안 및 접근 관리에 대한 책임을 집니다.</li>
          </ul>
        </section>

        <section className="space-y-2.5">
          <h2 className="text-base font-semibold tracking-tight text-foreground">
            제3조 (게시글 및 콘텐츠의 권리와 책임)
          </h2>
          <ul className="list-disc space-y-1.5 pl-5 text-foreground/85">
            <li>이용자가 서비스에 작성한 게시글 및 댓글 등 콘텐츠의 저작권은 작성자 본인에게 귀속됩니다.</li>
            <li>
              이용자는 서비스가 해당 콘텐츠를 웹 페이지에 게시·노출·검색 색인화하는 데 필요한 범위 내에서 무료로
              이용할 수 있도록 허락합니다.
            </li>
            <li>이용자는 언제든지 본인이 작성한 게시글 및 댓글을 수정하거나 삭제할 수 있습니다.</li>
            <li>
              타인의 저작권·초상권 등 권리를 침해하거나 법령에 위반되는 콘텐츠에 대한 책임은 작성자 본인에게 있습니다.
            </li>
          </ul>
        </section>

        <section className="space-y-2.5">
          <h2 className="text-base font-semibold tracking-tight text-foreground">제4조 (금지 행위)</h2>
          <p>이용자는 서비스 이용 시 다음 각 호의 행위를 해서는 안 됩니다.</p>
          <ul className="list-disc space-y-1.5 pl-5 text-foreground/85">
            <li>타인의 계정이나 정보를 도용하거나 허위 신원을 사칭하는 행위</li>
            <li>불법 정보, 스팸, 악성 스크립트·URL 등 서비스 보안과 이용자를 위협하는 콘텐츠를 게시하는 행위</li>
            <li>자동화된 수단으로 과도한 트래픽을 유발하거나 서비스의 정상적인 운영을 방해하는 행위</li>
            <li>타인의 지식재산권, 명예 또는 개인정보를 침해하는 행위</li>
          </ul>
          <p>
            위반 행위가 확인될 경우 서비스 운영자는 사전 통지 없이 해당 게시물을 삭제하거나 계정 이용을 제한할 수
            있습니다.
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="text-base font-semibold tracking-tight text-foreground">제5조 (서비스의 변경 및 중단)</h2>
          <p>
            서비스는 운영상·기술상 필요에 따라 기능의 전부 또는 일부를 변경하거나 일시 중단할 수 있으며, 시스템 점검이나
            불가피한 장애로 인한 일시적 중단에 대해 별도의 보상을 제공하지 않습니다.
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="text-base font-semibold tracking-tight text-foreground">제6조 (면책 조항)</h2>
          <p>
            서비스는 이용자가 게시한 기술 정보·코드·의견의 정확성이나 신뢰성에 대해 보증하지 않으며, 이용자 간 또는
            이용자와 제3자 사이에 발생한 분쟁에 개입하거나 책임을 지지 않습니다.
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="text-base font-semibold tracking-tight text-foreground">제7조 (약관의 변경 및 문의처)</h2>
          <p>
            본 약관은 관련 법령이나 서비스 정책 변경에 따라 수정될 수 있으며, 변경 시 시행일과 함께 본 페이지를 통해
            안내합니다. 서비스 및 약관에 관한 문의는 아래 이메일로 연락해 주세요.
          </p>
          <p>
            이메일:{' '}
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="font-medium text-foreground underline underline-offset-4 hover:text-foreground/75"
            >
              {CONTACT_EMAIL}
            </a>
          </p>
        </section>
      </div>

      <nav
        aria-label="약관 이동"
        className="mt-10 flex items-center gap-4 border-t border-border/70 pt-6 text-xs text-muted-foreground"
      >
        <Link href="/privacy" className="hover:text-foreground hover:underline underline-offset-4">
          개인정보처리방침 보기
        </Link>
        <span aria-hidden="true">·</span>
        <Link href="/" className="hover:text-foreground hover:underline underline-offset-4">
          홈으로 돌아가기
        </Link>
      </nav>
    </article>
  );
}
