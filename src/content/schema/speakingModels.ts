import type { SpeakingPartId } from "./speaking";

export type SpeakingModel = {
  /** The example task the model answers. */
  task: string;
  /** How the answer is built, step by step. */
  outline: string[];
  /** A C1-level answer, written as it would be spoken. */
  answer: string;
};

/** One worked example per part, at C1 level, to show the shape of a strong answer. */
export const SPEAKING_MODELS: Record<SpeakingPartId, SpeakingModel> = {
  warmup: {
    task: "What do you enjoy most about the place where you live?",
    outline: ["Answer the question directly in the first sentence.", "Add one reason or detail.", "Finish with a short example or a personal touch, then stop."],
    answer:
      "What I enjoy most is probably how close everything is. I live in a fairly small city, so I can walk almost everywhere, which means I hardly ever use the car. On a sunny evening I'll often just wander down to the river after work, and that's my favourite part of the day.",
  },
  presentation: {
    task: "Talk about a skill you would like to learn. Say what the skill is, why you would like to learn it, and how you would go about learning it.",
    outline: [
      "Opening line: name the skill straight away.",
      "Point 1 (what): describe it briefly with one detail.",
      "Point 2 (why): one or two reasons with an example.",
      "Point 3 (how): a concrete plan.",
      "Closing line: a short conclusion that links back to the start.",
    ],
    answer:
      "I'd like to talk about a skill I've wanted to learn for years, which is playing the guitar. I don't mean becoming a professional, just being able to play a few songs well enough to enjoy it with friends. The main reason is that I spend most of my day in front of a screen, and I'd love to have a hobby that's completely different, something creative and hands-on. Music also has a way of bringing people together; whenever someone picks up a guitar at a party, everyone gathers round. As for how I'd go about it, I think I'd start with a few lessons with a teacher, because it's easy to pick up bad habits on your own. After that I'd practise for about twenty minutes a day, which is realistic with my timetable. So, all in all, it's something I'm determined to do this year.",
  },
  summary: {
    task: "Summarise a meeting about a trial of flexible working hours: staff can start any time between 7 and 10 a.m.; everyone must be available from 10 to 3; the trial will last three months; managers will check whether productivity changes.",
    outline: [
      "Set the scene in one sentence (what the meeting was about).",
      "Cover all four points in your own words, linked with connectors.",
      "Keep it to about 40 seconds: no opinions in the summary.",
      "In the follow-up questions: opinion, reason, example.",
    ],
    answer:
      "So, you missed the meeting this morning, so here's a quick summary. It was about the new flexible hours trial. Basically, from next month we'll be able to choose when we start, anywhere between seven and ten in the morning. The one condition is that everyone has to be around for the core hours, from ten until three, so that meetings can still happen. It's only a trial at this stage: it'll run for three months. And during that time, the managers are going to keep an eye on productivity to see whether it goes up or down before they decide whether to keep it.",
  },
  recommendation: {
    task: "A friend wants to get fit but has little free time and a limited budget. Options: a gym near their office (€40 a month, open 6 a.m.–11 p.m.); a running club (free, meets twice a week at 7 p.m.); an online fitness app (€8 a month, workouts from 10 minutes).",
    outline: [
      "Say which option you recommend in the first sentence.",
      "Give two reasons linked to what the person needs.",
      "Mention briefly why the other options are less suitable.",
      "End with a practical tip or a final recommendation.",
    ],
    answer:
      "Having looked at the three options, I'd definitely go for the fitness app. The main thing you said was that you hardly have any free time, and with the app you can do a workout in as little as ten minutes, whenever it suits you, even at home before work. It's also very cheap at eight euros a month, which fits your budget much better than the gym. The gym does have long opening hours and it's close to your office, but forty euros a month is a lot if you can only go once or twice a week. The running club is free, which is great, but it only meets at fixed times, and if you miss a session you're on your own. So my advice would be to start with the app, and if you find you enjoy exercising, you could always join the running club later.",
  },
  argument: {
    task: "Some people say that university education should be free for everyone. What are the arguments for and against? What is your opinion?",
    outline: [
      "Introduce the topic and say it divides opinion.",
      "Arguments for, with one example.",
      "Arguments against, with one example.",
      "Your conclusion with a clear reason.",
    ],
    answer:
      "This is a question that really divides opinion. On the one hand, there's a strong argument that free university gives everyone the same opportunities. If you come from a low-income family, the cost of tuition can put you off applying, however talented you are, and society loses out as a result. On the other hand, someone has to pay, and if it isn't students, it's taxpayers, including people who never went to university themselves. Some would also argue that when something is free, people value it less, so more students might drop out. Personally, I think the fairest solution is somewhere in between: free tuition for students from families who couldn't otherwise afford it, and a loan system for everyone else, so that money is never the reason someone doesn't study.",
  },
};
