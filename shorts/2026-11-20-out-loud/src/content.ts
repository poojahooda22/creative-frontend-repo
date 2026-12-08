// What there is to practise, and the names the tutor uses for the mistakes it finds.

export interface Prompt {
  id: string
  title: string
  /** Shown under the title once chosen, and given to the tutor. */
  detail?: string
}

export type ModeId = 'explain' | 'interview' | 'think-aloud' | 'behavioural'

export interface Mode {
  id: ModeId
  label: string
  blurb: string
  pick: string
  customLabel: string
  customPlaceholder: string
  prompts: Prompt[]
  /** The tutor's first line. It is spoken as written, so it has no symbols. */
  opener(prompt: Prompt): string
  /** How the tutor runs this kind of session. */
  coaching(prompt: Prompt): string
}

const subject = (prompt: Prompt): string => (prompt.detail ? `${prompt.title}. ${prompt.detail}` : prompt.title)

/** A title as it reads inside a sentence: "Load balancing" loses its capital, "SQL and NoSQL" keeps it. */
const inSentence = (title: string): string => (/^[A-Z][a-z]/.test(title) ? title[0].toLowerCase() + title.slice(1) : title)

export const MODES: Mode[] = [
  {
    id: 'explain',
    label: 'Explain a concept',
    blurb: 'Teach one idea as if to a new teammate. The tutor asks what an interviewer would ask next.',
    pick: 'Pick a concept',
    customLabel: 'Or your own concept',
    customPlaceholder: 'For example: write-ahead log',
    prompts: [
      { id: 'load-balancing', title: 'Load balancing' },
      { id: 'caching', title: 'Caching' },
      { id: 'indexes', title: 'Database indexes' },
      { id: 'replication', title: 'Replication' },
      { id: 'sharding', title: 'Sharding' },
      { id: 'consistent-hashing', title: 'Consistent hashing' },
      { id: 'cap', title: 'The CAP theorem' },
      { id: 'queues', title: 'Message queues' },
      { id: 'rate-limiting', title: 'Rate limiting' },
      { id: 'cdn', title: 'Content delivery networks' },
      { id: 'sql-nosql', title: 'SQL and NoSQL' },
      { id: 'idempotency', title: 'Idempotency' },
    ],
    opener: (p) => `Explain ${inSentence(p.title)} to me as if I just joined your team. Start with what it is and why we need it. Take your time.`,
    coaching: (p) =>
      [
        `This session: the learner explains one concept, ${subject(p)}, as if teaching a new teammate.`,
        'After each answer, your question goes one level deeper into the same concept: why it is needed, how it works inside, what happens when it fails, what the trade-off is, how it behaves at large scale. Ask one question at a time.',
        'A strong explanation has an order: what it is, why it exists, how it works, one example, the trade-off. When the order is missing, that is the most useful fix.',
      ].join('\n'),
  },
  {
    id: 'interview',
    label: 'Mock system design',
    blurb: 'The tutor is your interviewer. You drive the design one step at a time.',
    pick: 'Pick a question',
    customLabel: 'Or your own question',
    customPlaceholder: 'For example: design a parking lot booking system',
    prompts: [
      { id: 'url-shortener', title: 'Design a URL shortener' },
      { id: 'rate-limiter', title: 'Design a rate limiter' },
      { id: 'chat', title: 'Design a chat app' },
      { id: 'news-feed', title: 'Design a news feed' },
      { id: 'notifications', title: 'Design a notification system' },
      { id: 'file-storage', title: 'Design a file storage service' },
      { id: 'ride-matching', title: 'Design ride matching for a taxi app' },
      { id: 'typeahead', title: 'Design search suggestions' },
    ],
    opener: (p) => `Let us do a system design round. ${p.title}. Begin the way you would in a real interview.`,
    coaching: (p) =>
      [
        `This session: a mock system design interview. You are the interviewer. The question is: ${subject(p)}.`,
        'Move through the round in this order, one small step per turn: clarify the requirements, estimate the scale, define the API, design the data model, draw the high-level design, go deep on one part, then name the bottlenecks and trade-offs.',
        'Never give the design. Ask, and let the learner drive. Answer their clarifying questions briefly, the way an interviewer would.',
        'If the learner skips a step, for example jumps to the database before the requirements, say so, and give them the sentence a strong candidate uses to open that step.',
      ].join('\n'),
  },
  {
    id: 'think-aloud',
    label: 'Think aloud',
    blurb: 'Talk through a coding problem with no code. The tutor coaches how you narrate your thinking.',
    pick: 'Pick a problem',
    customLabel: 'Or your own problem',
    customPlaceholder: 'Describe the problem in one or two sentences',
    prompts: [
      { id: 'two-sum', title: 'Two Sum', detail: 'Given a list of numbers and a target, find the two numbers that add up to the target.' },
      { id: 'valid-brackets', title: 'Valid Parentheses', detail: 'Given a string of brackets, decide whether every bracket is closed in the right order.' },
      { id: 'merge-intervals', title: 'Merge Intervals', detail: 'Given a list of intervals, merge all the intervals that overlap.' },
      { id: 'longest-unique', title: 'Longest Substring Without Repeats', detail: 'Find the length of the longest part of a string that has no repeated character.' },
      { id: 'top-k', title: 'Top K Frequent Elements', detail: 'Given a list of numbers, return the k numbers that appear most often.' },
      { id: 'lru', title: 'LRU Cache', detail: 'Design a cache with a fixed size that removes the least recently used item when it is full.' },
      { id: 'rotated-search', title: 'Search in a Rotated Sorted Array', detail: 'A sorted array was rotated at an unknown point. Find a target in it in logarithmic time.' },
      { id: 'islands', title: 'Number of Islands', detail: 'Given a grid of land and water, count the separate islands.' },
    ],
    opener: (p) =>
      ['Here is the problem.', `${p.title}.`, p.detail, 'Talk me through how you would solve it. Do not write code. Think out loud.']
        .filter(Boolean)
        .join(' '),
    coaching: (p) =>
      [
        `This session: the learner talks through a coding problem with no code. The problem is: ${subject(p)}.`,
        'A strong think-aloud has these steps: say the problem again in your own words, walk through one small example, give the simple solution with its time and space cost, give the better idea, give its cost, then name the edge cases.',
        'Coach the narration: a missing step, a jump with no reason given, a cost stated with no explanation. Never give the solution. If the learner is stuck, ask one small question that points the way.',
      ].join('\n'),
  },
  {
    id: 'behavioural',
    label: 'Behavioural',
    blurb: 'Tell one story from your work. The tutor keeps it short, ordered and about what you did.',
    pick: 'Pick a question',
    customLabel: 'Or your own question',
    customPlaceholder: 'For example: tell me about a time you led a project',
    prompts: [
      { id: 'about-you', title: 'Tell me about yourself' },
      { id: 'proud', title: 'Tell me about a project you are proud of' },
      { id: 'hard-bug', title: 'Tell me about a hard bug you fixed' },
      { id: 'disagree', title: 'Tell me about a time you disagreed with a teammate' },
      { id: 'failed', title: 'Tell me about a time you missed a deadline' },
      { id: 'why-move', title: 'Why do you want to leave your current role?' },
    ],
    opener: (p) => `${p.title}${/[.?]$/.test(p.title) ? '' : '.'} Answer the way you would in the interview.`,
    coaching: (p) =>
      [
        `This session: a behavioural interview question. The question is: ${subject(p)}.`,
        'A strong answer follows this order: the situation in one or two sentences, the task, the actions the learner took, and the result with a number where there is one. It takes under two minutes.',
        'Coach these first: a story that never reaches the result, "we" where the learner means "I", a long setup, no number. Then ask one follow-up question an interviewer would ask about the story.',
      ].join('\n'),
  },
]

export function modeById(id: ModeId): Mode {
  const mode = MODES.find((m) => m.id === id)
  if (!mode) throw new Error(`Unknown mode: ${id}`)
  return mode
}

// The mistakes

export const PATTERN_IDS = [
  'agreement',
  'tense',
  'article',
  'preposition',
  'word-order',
  'plural',
  'continuous',
  'word-choice',
  'long-sentence',
  'filler',
  'structure',
  'vague',
  'other',
] as const

export type PatternId = (typeof PATTERN_IDS)[number]

export interface Pattern {
  name: string
  /** Told to the tutor so that it files each fix under the right name. */
  meaning: string
  /** The rule, for the learner, in plain words. */
  rule: string
  wrong: string
  right: string
}

export const PATTERNS: Record<PatternId, Pattern> = {
  agreement: {
    name: 'Subject and verb do not match',
    meaning: 'the verb does not match its subject',
    rule: 'One thing takes a verb with an s. Many things take a verb with no s.',
    wrong: 'the server handle the request',
    right: 'the server handles the request',
  },
  tense: {
    name: 'Mixed tenses',
    meaning: 'wrong tense, or tenses mixed inside one explanation',
    rule: 'Describe how a system works in the present tense. Keep the past for things that already happened.',
    wrong: 'the client sent a request and the server is responding',
    right: 'the client sends a request and the server responds',
  },
  article: {
    name: 'Missing a, an or the',
    meaning: 'a missing or wrong article',
    rule: 'A thing you name for the first time takes "a". A thing you already named takes "the".',
    wrong: 'request goes to load balancer',
    right: 'the request goes to a load balancer',
  },
  preposition: {
    name: 'Wrong linking word',
    meaning: 'a wrong or extra preposition, such as "discuss about" or "depends of"',
    rule: 'Some verbs take a fixed small word and some take none: depends on, stored in, discuss it, explain it to me.',
    wrong: 'it depends of the traffic',
    right: 'it depends on the traffic',
  },
  'word-order': {
    name: 'Word order',
    meaning: 'the words are in an order English does not use',
    rule: 'Keep the order who, does, what, even inside a long sentence.',
    wrong: 'what is the limit I do not know',
    right: 'I do not know what the limit is',
  },
  plural: {
    name: 'Words with no plural',
    meaning: 'a wrong plural or a count word used wrongly, such as "datas" or "informations"',
    rule: 'Data, information, traffic, feedback and software have no plural form.',
    wrong: 'we store all the datas',
    right: 'we store all the data',
  },
  continuous: {
    name: 'An -ing that is not needed',
    meaning: 'a continuous form used for a fact, such as "it is depending" or "I am having a doubt"',
    rule: 'Use the simple form for facts and for what a system always does.',
    wrong: 'it is depending on the load',
    right: 'it depends on the load',
  },
  'word-choice': {
    name: 'A vague or wrong word',
    meaning: 'a wrong word, or a vague one such as "thing" or "stuff", where an exact word exists',
    rule: 'Name the thing and name the action. An interviewer cannot see what "that thing" points to.',
    wrong: 'it does the thing with the requests',
    right: 'it routes the requests',
  },
  'long-sentence': {
    name: 'A sentence that does not end',
    meaning: 'many ideas joined with "and then" or "so" into one long sentence',
    rule: 'One idea, then stop. Start the next idea as a new sentence.',
    wrong: 'so the request comes and then it goes to the server and then the server checks and then',
    right: 'The request reaches the server. The server checks the cache first.',
  },
  filler: {
    name: 'Filler words',
    meaning: 'filler words such as "basically", "actually", "like", "you know"',
    rule: 'Take a short silent pause where the filler would go. A pause sounds confident.',
    wrong: 'so basically it is like actually a cache',
    right: 'It is a cache.',
  },
  structure: {
    name: 'No order of ideas',
    meaning: 'the ideas came in an unclear order, or with no signpost for the listener',
    rule: 'Say where you are going before you go there: first, then, finally.',
    wrong: 'so there is a database and also users send requests and the cache is there',
    right: 'I will cover three parts: the request path, the cache, and the database.',
  },
  vague: {
    name: 'A claim with no reason',
    meaning: 'a claim with no reason and no number behind it',
    rule: 'After a claim, add "because" and the reason, or a rough number.',
    wrong: 'this approach is faster',
    right: 'this approach is faster because the data is already in memory',
  },
  other: {
    name: 'Other fixes',
    meaning: 'anything that fits none of the above',
    rule: 'Fixes that do not fit one of the patterns above.',
    wrong: '',
    right: '',
  },
}
