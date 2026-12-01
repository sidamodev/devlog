import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: '개인정보처리방침 | devlog',
  description: 'devlog 개인정보처리방침 및 Google 사용자 데이터 처리 안내',
};

const EFFECTIVE_DATE = '2026년 11월 30일';
const CONTACT_EMAIL = 'sidamo.dev@gmail.com';

export default function PrivacyPage() {
  return (
    <article className="w-full pt-1 pb-6 sm:max-w-3xl sm:px-6 sm:pt-2 sm:pb-10">
      <header className="border-b border-border/70 pb-6">
        <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Legal</p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">개인정보처리방침</h1>
        <p className="mt-2 text-sm text-muted-foreground">시행일: {EFFECTIVE_DATE}</p>
      </header>

      <div className="mt-8 space-y-8 text-sm leading-7 text-foreground/90">
        <section className="space-y-2.5">
          <h2 className="text-base font-semibold tracking-tight text-foreground">1. 총칙</h2>
          <p>
            <strong>devlog</strong>(이하 &ldquo;서비스&rdquo;)는 개발자를 위한 기술 블로그 및 기록 공간으로, 이용자의
            개인정보를 중요하게 보호하며 관련 법령 및 Google API Services User Data Policy를 준수합니다. 본
            개인정보처리방침은 서비스가 어떤 정보를 수집하고, 어떻게 이용·보관·파기하는지 안내합니다.
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="text-base font-semibold tracking-tight text-foreground">
            2. 수집하는 개인정보 및 Google 사용자 데이터 항목
          </h2>
          <p>서비스는 소셜 로그인 및 기본 기능 제공을 위해 최소한의 정보만 수집합니다.</p>
          <ul className="list-disc space-y-1.5 pl-5 text-foreground/85">
            <li>
              <strong>Google OAuth 로그인 시 수집 항목</strong> (기본 비민감 스코프:{' '}
              <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">openid</code>,{' '}
              <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">email</code>,{' '}
              <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">profile</code>): 이름, 이메일 주소,
              프로필 이미지 URL, 계정 식별자
            </li>
            <li>
              <strong>GitHub OAuth 로그인 시 수집 항목</strong>: 이름, 이메일 주소, 프로필 이미지 URL, 계정 식별자
            </li>
            <li>
              <strong>서비스 이용 중 이용자가 직접 생성·입력하는 정보</strong>: 공개 프로필 아이디(@username), 게시글,
              댓글, 좋아요 및 북마크 기록
            </li>
            <li>
              <strong>인증 및 서비스 운영 정보</strong>: 로그인 세션 유지를 위한 보안 쿠키, 비식별 접속 통계(Vercel
              Analytics)
            </li>
          </ul>
        </section>

        <section className="space-y-2.5">
          <h2 className="text-base font-semibold tracking-tight text-foreground">3. 개인정보의 이용 목적</h2>
          <p>수집한 개인정보 및 Google 사용자 데이터는 다음 목적에 한하여 이용합니다.</p>
          <ul className="list-disc space-y-1.5 pl-5 text-foreground/85">
            <li>회원 식별, 로그인 인증 및 세션 유지</li>
            <li>이용자 프로필 페이지 및 게시글·댓글 작성자 정보 표시</li>
            <li>좋아요·북마크·댓글 등 커뮤니티 기능 제공</li>
            <li>서비스 안정성 확보, 오류 대응 및 부정 이용 방지</li>
          </ul>
        </section>

        <section className="space-y-2.5">
          <h2 className="text-base font-semibold tracking-tight text-foreground">
            4. 개인정보의 제3자 제공 및 보관 인프라
          </h2>
          <p>
            서비스는 이용자의 개인정보 및 Google 사용자 데이터를 제3자에게 판매하거나 광고·마케팅 목적으로 공유하지
            않습니다. 다만 서비스 운영을 위해 아래 인프라 제공자에 데이터가 안전하게 저장·처리될 수 있습니다.
          </p>
          <ul className="list-disc space-y-1.5 pl-5 text-foreground/85">
            <li>
              <strong>Vercel</strong>: 웹 애플리케이션 호스팅 및 서버 실행 환경
            </li>
            <li>
              <strong>Neon (PostgreSQL)</strong>: 회원 계정, 게시글, 댓글 등 서비스 데이터베이스 저장
            </li>
          </ul>
        </section>

        <section className="space-y-2.5">
          <h2 className="text-base font-semibold tracking-tight text-foreground">
            5. Google API 사용자 데이터 정책 준수 (Limited Use)
          </h2>
          <p>
            서비스가 Google API로부터 전달받은 정보의 이용 및 전송은 제한적 사용(Limited Use) 요구사항을 포함한{' '}
            <a
              href="https://developers.google.com/terms/api-services-user-data-policy"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-foreground underline underline-offset-4 hover:text-foreground/75"
            >
              Google API Services User Data Policy
            </a>
            를 준수합니다.
          </p>
          <p className="rounded-xl border border-border/60 bg-muted/40 px-4 py-3 text-xs leading-relaxed text-muted-foreground">
            devlog&apos;s use and transfer of information received from Google APIs to any other app will adhere to the{' '}
            <a
              href="https://developers.google.com/terms/api-services-user-data-policy"
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-4 hover:text-foreground"
            >
              Google API Services User Data Policy
            </a>
            , including the Limited Use requirements.
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="text-base font-semibold tracking-tight text-foreground">
            6. 보관 기간, 파기 및 이용자 권리 (데이터 삭제 요청)
          </h2>
          <p>
            이용자의 개인정보는 서비스 이용 기간 동안 보관되며, 이용자가 계정 탈퇴 또는 개인정보 삭제를 요청하는 경우
            지체 없이 계정 정보와 관련 데이터를 파기합니다.
          </p>
          <p>
            이용자는 언제든지 본인 개인정보의 열람·정정·삭제 또는 Google 계정 연동 해제를 요청할 수 있으며, 아래 문의
            이메일로 연락하시면 확인 후 신속히 처리해드립니다.
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="text-base font-semibold tracking-tight text-foreground">7. 개인정보 보호 문의처</h2>
          <p>
            개인정보 처리 및 데이터 삭제와 관련된 문의는 아래 이메일로 연락해 주세요.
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

        <section className="space-y-2.5">
          <h2 className="text-base font-semibold tracking-tight text-foreground">8. 개인정보처리방침의 변경</h2>
          <p>
            본 개인정보처리방침이 변경되는 경우 시행일과 함께 본 페이지를 통해 공지합니다.
          </p>
        </section>
      </div>

      <nav
        aria-label="약관 이동"
        className="mt-10 flex items-center gap-4 border-t border-border/70 pt-6 text-xs text-muted-foreground"
      >
        <Link href="/terms" className="hover:text-foreground hover:underline underline-offset-4">
          서비스 이용약관 보기
        </Link>
        <span aria-hidden="true">·</span>
        <Link href="/" className="hover:text-foreground hover:underline underline-offset-4">
          홈으로 돌아가기
        </Link>
      </nav>
    </article>
  );
}
