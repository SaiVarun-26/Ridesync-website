/** All copy lives here. Keep it short: the phone tells the story. */

export const hero = {
  titleTop: "Ride Together.",
  titleBottom: "Stay Connected.",
  body: "Free, open-source Android app for motorcycle group rides: live rider tracking, shared routes and ride summaries.",
};

export interface Chapter {
  /** Phone screens (indices into SCREENS) this chapter steps through, in order. */
  screens: number[];
  /** One short caption per screen, shown under the line. Optional. */
  captions?: string[];
  /** Slow upward drift of the screen content while this chapter plays (0..0.08). */
  drift?: number;
  eyebrow: string;
  title: string;
  line: string;
}

/**
 * The story, in the order a group ride happens. Screen indices follow SCREENS in
 * lib/phone/screens.ts:
 * 0 sign in, 1 home, 2 lobby, 3 join, 4 guided or free, 5 getting ready, 6 live ride,
 * 7 fuel and pause, 8 complete, 9 history, 10 share card.
 * The hero shows screen 0.
 */
export const chapters = {
  host: {
    screens: [1, 2],
    captions: ["Tap Host Ride.", "Your lobby is open."],
    eyebrow: "Host",
    title: "Host a ride.",
    line: "Open a room and get a six-character code.",
  },
  invite: {
    screens: [3],
    eyebrow: "Invite",
    title: "Invite your friends.",
    line: "They enter the code, pick a color and they're in.",
  },
  route: {
    screens: [4],
    eyebrow: "Route",
    title: "Guided or free roam.",
    line: "Share one turn-by-turn route, or ride with no destination.",
  },
  ride: {
    screens: [5, 6],
    captions: ["Everyone's ready.", "The next turn, always in view."],
    eyebrow: "Ride together",
    title: "Everyone on one map.",
    line: "Live positions and the gaps between riders.",
  },
  finish: {
    screens: [7, 8],
    captions: ["Fuel and Pause, one tap.", "Saved automatically."],
    eyebrow: "On the road",
    title: "Refuel. Pause. Finish.",
    line: "See fuel on the map. Park up and RideSync offers to finish.",
  },
  summary: {
    screens: [9, 10],
    captions: ["Open any ride.", "Share the card."],
    drift: 0.05,
    eyebrow: "Ride summary",
    title: "Every ride, kept.",
    line: "Route, top speed and ride score, saved to your account.",
  },
} satisfies Record<string, Chapter>;
export const cta = {
  title: "Ready for your next ride?",
};
