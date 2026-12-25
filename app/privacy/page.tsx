import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: 'Privacy',
  description: 'What System Designer collects, why, where it is stored, and how to have it deleted.',
  alternates: { canonical: '/privacy' },
};

const UPDATED = 'December 25, 2026';
const REPOSITORY = 'https://github.com/alibad/systemdesigner';

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-xl font-semibold text-neutral-900 dark:text-neutral-100">{title}</h2>
      {children}
    </section>
  );
}

const list = 'list-disc space-y-2 pl-5';
const link = 'underline underline-offset-4 hover:text-emerald-700 dark:hover:text-emerald-300';

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-8 px-4 py-8 leading-7 text-neutral-700 dark:text-neutral-300">
      <header className="space-y-3">
        <h1 className="text-3xl font-bold text-neutral-900 dark:text-neutral-100">Privacy</h1>
        <p>
          You can learn here without an account. This page says what the site collects, why, and how to have it
          deleted. Last updated {UPDATED}.
        </p>
      </header>

      <Section title="With or without an account">
        <ul className={list}>
          <li>Until you sign in, your guided path progress and code drafts are kept in your own browser.</li>
          <li>
            Some features, such as library progress, quizzes and feedback uploads, create an anonymous ID and may
            store that activity with Google Firebase. The ID holds no name or email.
          </li>
          <li>
            Google Analytics records visits and learning activity, such as pages opened, lessons started or
            finished and whether a lesson helped. It uses cookies and gives us an approximate location
            and device type.
          </li>
          <li>
            Once you click, type or scroll, we also keep a usage record of our own under a random ID saved in your
            browser: when you first came, the days you visited, the kind of site that sent you, which features you
            used, and whether you later signed up. It holds no name, email, IP address, location or answers.
          </li>
        </ul>
      </Section>

      <Section title="If you create an account">
        <ul className={list}>
          <li>Your email, name and profile picture, from Google or from what you type when you sign up.</li>
          <li>Your progress, quiz results, notes, highlights, learning plans, projects and whiteboards.</li>
          <li>
            When you sign in, your IP address, browser, device type and approximate location. The location is looked
            up from your IP address by ipapi.co.
          </li>
          <li>The date you were last active.</li>
        </ul>
      </Section>

      <Section title="When you use AI features or send feedback">
        <ul className={list}>
          <li>
            Text you submit to the AI chat, explanations, generated plans or AI grading is sent to OpenAI to
            produce the answer. Please leave out anything confidential.
          </li>
          <li>
            Feedback becomes a public GitHub issue, including the page address and browser details. Your email
            address stays out of the issue, and screenshots, recordings and attached files can be opened only by the
            maintainer.
          </li>
          <li>A whiteboard you choose to share can be opened by others.</li>
        </ul>
      </Section>

      <Section title="How it is used and stored">
        <p>
          We use this information to run the site, save your work, fix problems and improve the lessons. It is not
          sold, and the site shows no ads. The site runs on Vercel, and accounts and saved work are stored with
          Google Firebase.
        </p>
      </Section>

      <Section title="Your choices">
        <ul className={list}>
          <li>Clear this site&apos;s data in your browser to remove progress saved there.</li>
          <li>Block cookies, or use a browser that blocks Google Analytics. The lessons still work.</li>
          <li>
            To get a copy of your account data or have it deleted, email the maintainer at the address in the{' '}
            <a className={link} href={`${REPOSITORY}#readme`}>project README</a>. Please don&apos;t post personal
            details in a public issue.
          </li>
        </ul>
      </Section>
    </div>
  );
}
