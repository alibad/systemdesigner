import { notFound, redirect } from 'next/navigation';

export default function WalkthroughBookmark() {
  if (process.env.NODE_ENV !== 'development') notFound();
  redirect('/learn?walkthrough=system');
}
