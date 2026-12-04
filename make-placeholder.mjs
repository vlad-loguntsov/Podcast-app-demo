// Writes the app's neutral placeholders from this demo content: same ids and
// structure, no demo text or pictures. Run from the app folder after changing
// the structure of content.json:  node demo/make-placeholder.mjs
import { execSync } from "node:child_process";
import fs from "node:fs";

const content = JSON.parse(
  fs.readFileSync(new URL("./content.json", import.meta.url)),
);
const pic = (name) => `/placeholder/${name}.svg`;
const body =
  "Text of the article, one paragraph at a time. It comes from the backend.";
const swap = (record, values) =>
  Object.fromEntries(
    Object.entries(record).map(([key, value]) => [
      key,
      key in values ? values[key] : value,
    ]),
  );
const list = (records, make) =>
  records.map((record, i) => swap(record, make(i + 1, record)));
const teamNo = new Map(content.teams.map((team, i) => [team.id, i + 1]));

const placeholder = {
  profile: {
    name: "User Name",
    initials: "UN",
    email: "user@example.com",
    avatar: pic("person"),
  },
  leagues: list(content.leagues, (n) => ({
    name: `League name ${n}`,
    shortName: `League ${n}`,
    logo: pic("logo"),
    badge: "Badge",
    context: "Context line",
  })),
  cities: list(content.cities, (n) => ({
    name: `City ${n}`,
    image: pic("cover"),
    badge: "Badge",
    context: "Context line",
  })),
  categories: list(content.categories, (n) => ({
    name: `Topic ${n}`,
    badge: "Badge",
    context: "Context line",
  })),
  teams: list(content.teams, (n, team) => ({
    name: `Team name ${n}`,
    shortName: `Team ${n}`,
    monogram: "T",
    logo: pic("logo"),
    card: pic("cover"),
    background: pic("cover"),
    backgroundVideo: "/placeholder/video.mp4",
    backgroundPoster: pic("video"),
    about: "Founded 2000. A short text about the team.",
    achievements: team.achievements.map((_, i) =>
      i ? `Achievement ${i + 1}` : "1 league title",
    ),
  })),
  hosts: list(content.hosts, (n) => ({
    name: `Host ${n}`,
    role: "Host, show title",
    photo: pic("person"),
    bio: "A short text about the host.",
  })),
  shows: list(content.shows, (n) => ({
    title: `Show title ${n}`,
    cover: pic("cover"),
    description: "A short description of the show.",
    descriptionMore: "The rest of the description, shown after More.",
  })),
  episodes: list(content.episodes, (n, episode) => ({
    title: `Episode title ${n}, up to two lines long`,
    description: "A short description of the episode.",
    notes: episode.notes?.map(
      () => "Show notes of the episode, one paragraph at a time.",
    ),
    audio: "/placeholder/audio.wav",
    video: "/placeholder/video.mp4",
    poster: pic("cover"),
  })),
  news: list(content.news, (n, item) => ({
    headline: `News headline ${n}, up to three lines long`,
    image: pic("cover"),
    body: item.body.map(() => body),
  })),
  shorts: list(content.shorts, (n) => ({
    title: `Short title ${n}`,
    video: "/placeholder/video.mp4",
    poster: pic("video"),
  })),
  browse: {
    featured: {
      title: "Featured title",
      subtitle: "Featured subtitle",
      badge: "Badge",
      image: pic("cover"),
    },
    showReasons: content.browse.showReasons.map(({ id }) => ({
      id,
      reason: "Why this show is suggested",
    })),
    teamReasons: content.browse.teamReasons.map(({ id }) => ({
      id,
      reason: "Why this team is suggested",
    })),
  },
  search: {
    examples: { name: "team", city: "city", abbreviation: "TN1" },
    recent: content.search.recent.map((item, i) => ({
      ...item,
      ...{
        team: {
          query: "Team name 1",
          label: "Team · League name 1",
          monogram: "T",
        },
        show: { query: "Show title 2", label: "Show · Team 1", monogram: "S" },
        host: { query: "Host 1", label: "Host · Show title 1", monogram: "H" },
      }[item.kind],
      id: `recent-${i + 1}`,
      image:
        item.image &&
        pic(
          item.kind === "host"
            ? "person"
            : item.kind === "team"
              ? "logo"
              : "cover",
        ),
    })),
  },
  playoff: {
    title: "Team 1 vs Team 2",
    badge: "Game label",
    series: "Series score",
  },
  onboarding: {
    leagues: content.onboarding.leagues.map((league, i) => ({
      ...league,
      name: `League name ${i + 1}`,
    })),
    clubs: content.onboarding.clubs.map((club, i) => ({
      id: `club-${i + 1}`,
      name: `Team name ${teamNo.size + i + 1}`,
      shortName: `Team ${teamNo.size + i + 1}`,
      leagueId: club.leagueId,
      logo: pic("logo"),
    })),
    covers: Object.fromEntries(
      Object.keys(content.onboarding.covers).map((id) => [id, [pic("cover")]]),
    ),
  },
  admin: {
    account: { name: "Admin Name", initials: "AN", email: "admin@example.com" },
    users: content.admin.users.map((user, i) => ({
      ...user,
      id: `user-${i + 1}`,
      name: `User Name ${i + 1}`,
      email: `user${i + 1}@example.com`,
      ...(user.avatar && { avatar: pic("person") }),
      ...(user.blocked && {
        blocked: { ...user.blocked, by: "Admin Name", reason: "Reason text." },
      }),
      ...(user.violations && {
        violations: user.violations.map((violation) => ({
          ...violation,
          title: "Violation",
          detail: "What happened",
          ...(violation.picture && { picture: pic("person") }),
        })),
      }),
      activity: user.activity.map((group) => ({
        ...group,
        events: group.events.map((event) => ({
          ...event,
          action: "Action",
          ...(event.picture && { picture: pic("person") }),
          ...(event.target && { target: "Object of the action" }),
        })),
      })),
    })),
  },
};
fs.writeFileSync(
  "src/flows/_mocks/placeholder.json",
  JSON.stringify(placeholder, null, 2) + "\n",
);
execSync("npx prettier --write src/flows/_mocks/placeholder.json");
console.log("placeholder.json written");
