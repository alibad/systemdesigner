/**
 * Step-by-step feature guides for /admin/walkthroughs. The pictures and clips are
 * recorded by `scripts/capture-feature-guides.mjs`, which walks these same steps
 * in the running app. Run it again after a visual change, and keep the order here
 * and there the same: a step's place in the list names its picture.
 *
 * They show only pages anyone can open while signed out, so they are ordinary
 * public files. Films with narration stay in the private store (see store.ts).
 */

export type Surface = 'desktop' | 'mobile';

export interface GuideStep {
  title: string;
  action: string;
  description: string;
  alt: string;
}

export interface Guide {
  id: string;
  name: string;
  /** The page the guide starts on. */
  path: string;
  headline: string;
  steps: GuideStep[];
}

/** When the pictures and clips were last recorded. */
export const GUIDES_RECORDED = '2026-12-25';

const FOLDER = '/walkthroughs/guides';

export const stepImage = (guide: Guide, surface: Surface, index: number) =>
  `${FOLDER}/${guide.id}/${surface}-${index + 1}.webp`;

export const guideClip = (guide: Guide) => `${FOLDER}/${guide.id}/clip.mp4`;

export const GUIDES: Guide[] = [
  {
    id: 'daily-learning-path',
    name: 'Daily learning path',
    path: '/learn',
    headline: 'A concept becomes a working request path',
    steps: [
      {
        title: 'A clear place to start',
        action: 'Open the Daily Learning Path.',
        description:
          'The learner sees one chapter, a clear first lesson, and a link to find their starting point if they have experience.',
        alt: 'The daily learning path with the first lesson ready to start',
      },
      {
        title: 'The lesson opens as a system',
        action: 'Open “How a web request works”.',
        description:
          'A three-minute lesson shows the request as an interactive path from browser to service to database.',
        alt: 'The interactive lesson How a web request works',
      },
      {
        title: 'The request moves to its next hop',
        action: 'Select “Send a request”.',
        description:
          'The diagram moves to the second of five moments, and the main button changes to “Next hop”.',
        alt: 'The lesson after sending a request, at the second of five moments',
      },
    ],
  },
  {
    id: 'capacity-planning-lab',
    name: 'Capacity planning lab',
    path: '/tools/capacity-planning',
    headline: 'Break a capacity plan before production does',
    steps: [
      {
        title: 'The baseline has numbers',
        action: 'Open the control room and go to the operational scenarios.',
        description:
          'One model covers users, stored data, traffic, surviving instances, headroom and monthly cost.',
        alt: 'The capacity planning baseline and its scenario buttons',
      },
      {
        title: 'A launch more than doubles demand',
        action: 'Select “Launch spike”.',
        description:
          'The same fleet now faces 2.2 times the planned demand, and the serving numbers show whether it copes.',
        alt: 'The capacity plan under the launch spike scenario',
      },
      {
        title: 'One zone goes down',
        action: 'Select “Zone loss”.',
        description:
          'A third of the fleet disappears while peak traffic stays, and the serving numbers show what is left.',
        alt: 'The capacity plan after losing one availability zone',
      },
    ],
  },
  {
    id: 'interview-gym',
    name: 'Interview gym',
    path: '/gym',
    headline: 'From six prompts to one timed design session',
    steps: [
      {
        title: 'Six prompts to choose from',
        action: 'Open the Interview Gym.',
        description:
          'Each prompt shows its difficulty and length, and filters narrow the list by category or difficulty.',
        alt: 'The Interview Gym with its practice prompts',
      },
      {
        title: 'The brief sets expectations',
        action: 'Open the URL Shortener Service prompt.',
        description:
          'The brief gives the problem, what is expected, components to consider and tips before the timer starts.',
        alt: 'The URL shortener interview brief',
      },
      {
        title: 'The session is running',
        action: 'Select “Start 45-Minute Session”.',
        description: 'The timer starts, with the problem and the notes area still in reach.',
        alt: 'The URL shortener session after its timer starts',
      },
    ],
  },
  {
    id: 'knowledge-quizzes',
    name: 'Knowledge quizzes',
    path: '/quiz',
    headline: 'Find a topic, answer it and see the result',
    steps: [
      {
        title: 'Every quiz in one place',
        action: 'Open the Knowledge Assessment Hub.',
        description: 'Search and category filters cover the whole curriculum.',
        alt: 'The knowledge assessment hub',
      },
      {
        title: 'Narrowed to the fundamentals',
        action: 'Select the “Fundamentals” category.',
        description: 'The list now holds only the quizzes on system design foundations.',
        alt: 'The quiz hub filtered to fundamentals',
      },
      {
        title: 'One question, four choices',
        action: 'Start the “What is System Design?” quiz.',
        description: 'The first question shows four plausible answers, with progress and score.',
        alt: 'The first question of the What is System Design quiz',
      },
      {
        title: 'The answer is checked at once',
        action: 'Choose “To design scalable, reliable, and maintainable systems”.',
        description: 'The correct answer turns green and the progress count moves on.',
        alt: 'The first answer marked correct',
      },
    ],
  },
  {
    id: 'lesson-reading',
    name: 'Reading a lesson',
    path: '/fundamentals/what-is-system-design',
    headline: 'A full lesson with AI help beside it',
    steps: [
      {
        title: 'The lesson opens with a definition',
        action: 'Open “What is System Design?”.',
        description: 'The page starts with the idea itself, before any detail.',
        alt: 'The opening of the What is System Design lesson',
      },
      {
        title: 'The architecture as a request',
        action: 'Scroll to “A simple read path with deliberate boundaries”.',
        description:
          'The lesson follows one read from the client to a stateless service, then to a cache or record store, with analytics off to the side.',
        alt: 'The simple read path diagram in the lesson',
      },
      {
        title: 'AI help is one click away',
        action: 'Select “Ask AI”.',
        description: 'A panel opens for questions about the lesson. This guide does not send one.',
        alt: 'The AI help panel open on the lesson',
      },
    ],
  },
];
