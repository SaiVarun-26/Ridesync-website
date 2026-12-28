/**
 * Copy for the two public guides: what the app does, and how to plan a group
 * ride. Same document layout as the FAQ and legal pages. Every feature named
 * here ships in the current release, and every riding tip links to its source.
 */
import type { Doc } from "./legal";
import groupRide from "../../screenshots/group_ride.webp";
import guidedOrFree from "../../screenshots/guided_or_free_roam.webp";
import rideStats from "../../screenshots/history_card_2.webp";
import homeScreen from "../../screenshots/home.webp";
import groupRideSmall from "@/assets/features/group_ride-480.webp";
import guidedOrFreeSmall from "@/assets/features/guided_or_free_roam-480.webp";
import rideStatsSmall from "@/assets/features/history_card_2-480.webp";
import homeScreenSmall from "@/assets/features/home-480.webp";

const RIDER = "https://ridermagazine.com/2019/10/31/group-riding-best-practices/";
const ONTARIO =
  "https://www.ontario.ca/document/official-ministry-transportation-mto-motorcycle-handbook/driving-group";
const MSF =
  "https://www.goodfellow.af.mil/Newsroom/Article-Display/Article/373448/group-riding-lane-positions-single-file-or-stagger/";
const HARLEY =
  "https://www.harley-davidson.com/us/en/content/expert-advice/motorcycle-group-riding-tips.html";

export const features: Doc = {
  eyebrow: "Product",
  title: "Motorcycle Group Ride Features",
  navLabel: "Features",
  subtitle: "Free and open source, for Android",
  metaTitle: "Motorcycle Group Ride App Features | RideSync",
  description:
    "Live rider tracking, group navigation, fuel stations, ride replay and offline saving. See what RideSync does before, during and after a group ride.",
  path: "/features",
  updated: "2026-12-28",
  intro: [
    "RideSync is a free Android app that keeps a motorcycle group on one live map. This is what it does before, during and after a ride.",
  ],
  sections: [
    {
      heading: "Join with a ride code",
      figure: {
        src: groupRide,
        small: groupRideSmall,
        alt: "RideSync group ride lobby with a six-character ride code, a Share Ride button and rider colors",
      },
      blocks: [
        {
          kind: "text",
          body: "One rider hosts and gets a six-character code. Friends enter it, pick a color and wait in the lobby until everyone is ready.",
        },
        {
          kind: "list",
          items: [
            "Up to 16 riders can start together, each with their own color.",
            "Late friends can join after the ride has started.",
            "Each rider ends their own ride, so nobody is cut off when one person stops.",
          ],
        },
      ],
    },
    {
      heading: "Live rider tracking",
      blocks: [
        {
          kind: "text",
          body: "Every rider appears on the same map with their position, direction and speed. A live leaderboard shows the gaps between riders, so you can tell when the group is stretching out.",
        },
        {
          kind: "list",
          items: [
            "Colored trails show the road each rider took.",
            "Notices tell the group when someone pauses, changes route, rejoins or finishes.",
            "Riders can send the group a quick signal: I need attention, let's regroup, follow me or I'm OK.",
          ],
        },
      ],
    },
    {
      heading: "Group navigation",
      figure: {
        src: guidedOrFree,
        small: guidedOrFreeSmall,
        alt: "RideSync screen to choose a Guided Ride with turn-by-turn directions or Free Roam without a destination",
      },
      blocks: [
        {
          kind: "text",
          body: "Search for a destination or drop a pin, and the whole group follows one shared route. Each rider sees the next turn, the distance left and the arrival time.",
        },
        {
          kind: "text",
          body: "No destination in mind? Choose Free Roam and ride. Everyone still shares the map.",
        },
      ],
    },
    {
      heading: "Fuel stops and breaks",
      blocks: [
        {
          kind: "text",
          body: "Fuel stations show on the map with brand markers. Tap Pause for a break and Resume when you set off.",
        },
        {
          kind: "text",
          body: "If you forget to end a ride, RideSync asks after five minutes without moving. With no answer in 15 seconds, it ends and saves the ride for you.",
        },
      ],
    },
    {
      heading: "Ride history and replay",
      figure: {
        src: rideStats,
        small: rideStatsSmall,
        alt: "RideSync ride statistics with top speed, average speed, moving time, idle time and a speed graph",
      },
      blocks: [
        {
          kind: "text",
          body: "Every finished ride is saved to your account with its route, distance, time and speeds.",
        },
        {
          kind: "list",
          items: [
            "Replay the ride along its real route, alone or with the whole group.",
            "See your ride score, speed graph, and moving and idle time.",
            "Share a card with the map and the numbers.",
          ],
        },
      ],
    },
    {
      heading: "Solo rides",
      figure: {
        src: homeScreen,
        small: homeScreenSmall,
        alt: "RideSync home screen with Start Solo Ride, Host Ride, Join Ride and a list of previous rides",
      },
      blocks: [
        {
          kind: "text",
          body: "Riding alone works the same way, without a code. You get navigation, fuel stations, pause, history, replay and share cards.",
        },
      ],
    },
    {
      heading: "Screen off, signal lost",
      blocks: [
        {
          kind: "text",
          body: "RideSync keeps recording with the screen off. If you finish without a connection, the ride is saved on your phone and uploads when you are back online. Maps, search, routes and group tracking do need a connection.",
        },
      ],
    },
    {
      heading: "Private and open",
      blocks: [
        {
          kind: "text",
          body: [
            { t: "Only the riders in your group see your live position, and only during the ride. There are no ads and no analytics in the app. The code is public under the MIT License, and the " },
            { t: "Privacy Policy", href: "/privacy" },
            { t: " lists what is stored." },
          ],
        },
      ],
    },
    {
      heading: "Get RideSync",
      blocks: [
        {
          kind: "text",
          body: [
            { t: "Download the latest APK", href: "/download" },
            { t: " for Android. The " },
            { t: "FAQ", href: "/faq" },
            { t: " covers installing and updating. Planning a first group ride? Start with the " },
            { t: "group riding guide", href: "/group-riding-guide" },
            { t: "." },
          ],
        },
      ],
    },
  ],
};

export const guide: Doc = {
  eyebrow: "Guide",
  title: "How to Plan a Motorcycle Group Ride",
  navLabel: "Group Riding Guide",
  subtitle: "Last Updated: December 2026",
  metaTitle: "How to Plan a Motorcycle Group Ride | RideSync",
  description:
    "Plan a motorcycle group ride: group size, lead and sweep riders, staggered formation, following distance, passing, fuel stops and getting separated.",
  path: "/group-riding-guide",
  updated: "2026-12-28",
  article: true,
  intro: [
    "A good group ride is mostly planned before anyone starts an engine. This guide covers the group, the formation and the stops.",
    "The riding advice comes from the sources linked below. It adds to rider training and does not replace it. Local law and road conditions always come first.",
  ],
  sections: [
    {
      heading: "Keep the group small",
      blocks: [
        {
          kind: "text",
          body: [
            { t: "Five to seven riders is a manageable size, according to " },
            { t: "Rider Magazine", href: RIDER },
            { t: ". With more people, split into smaller groups that each have their own lead and sweep." },
          ],
        },
      ],
    },
    {
      heading: "Choose a lead and a sweep",
      blocks: [
        {
          kind: "list",
          items: [
            "The lead is experienced, knows the route and sets a pace everyone can hold.",
            "The newest rider goes directly behind the lead.",
            "The sweep is another experienced rider who stays last, stops with anyone in trouble, and carries tools and a first aid kit.",
          ],
        },
      ],
    },
    {
      heading: "Meet before you leave",
      blocks: [
        {
          kind: "list",
          intro: "Five minutes together saves a lot of confusion later. Agree on:",
          items: [
            "The route and where it ends.",
            "Stops for fuel, food and rest. Plan them around the bike with the smallest tank.",
            "Hand signals, and who makes them.",
            "What to do if someone gets separated.",
            "The lead's phone number, saved by every rider.",
          ],
        },
      ],
    },
    {
      heading: "Ride in a staggered formation",
      blocks: [
        {
          kind: "text",
          body: [
            { t: "On an open road, the lead rides on one side of the lane, the second rider on the other side, and so on down the group. Stay at least two seconds behind the bike directly ahead of you, and at least one second behind the rider on the other side of the lane. The " },
            { t: "Ontario motorcycle handbook", href: ONTARIO },
            { t: " and " },
            { t: "Harley-Davidson", href: HARLEY },
            { t: " give the same spacing." },
          ],
        },
        {
          kind: "text",
          body: "Never ride side by side. It leaves no room to avoid a hazard. Both sources are written for traffic that keeps right, so if you ride on the left, check your local advice for lane positions.",
        },
      ],
    },
    {
      heading: "Know when to go single file",
      blocks: [
        {
          kind: "list",
          intro: [
            { t: "The Motorcycle Safety Foundation " },
            { t: "recommends a single line", href: MSF },
            { t: " when riders need more room:" },
          ],
          items: [
            "On curves and twisty roads.",
            "When joining or leaving a highway.",
            "On rough road surfaces.",
            "When you cannot see far ahead.",
          ],
        },
        {
          kind: "text",
          body: "Turn one behind the other too, and leave a longer gap in the rain.",
        },
      ],
    },
    {
      heading: "Pass one at a time",
      blocks: [
        {
          kind: "text",
          body: "On a two-lane road, each rider passes alone, and only where it is legal and the way is clear. Do not follow the bike ahead just because it went. Once past, the first rider keeps moving to leave space for the next.",
        },
      ],
    },
    {
      heading: "Plan for getting separated",
      blocks: [
        {
          kind: "text",
          body: "Traffic lights split groups all the time. Check your mirrors at every turn. If the rider behind you is missing, pull over somewhere safe and wait. Nobody should speed or run a light to catch up.",
        },
      ],
    },
    {
      heading: "Where RideSync helps",
      blocks: [
        {
          kind: "text",
          body: [
            { t: "RideSync", href: "/features" },
            { t: " puts the whole group on one live map with a shared route, so you can see who has fallen behind and by how much. Fuel stations show on the same map." },
          ],
        },
        {
          kind: "text",
          body: [
            { t: "Set the ride up before you move, and stop before you use your phone. RideSync is free for Android: " },
            { t: "download the latest APK", href: "/download" },
            { t: "." },
          ],
        },
      ],
    },
  ],
};
