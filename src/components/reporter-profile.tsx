import { SafeImage } from "@/components/safe-image";

type KnownReporter = {
  name: "Asif Khan" | "Wasi Siddiqui";
  image: string;
  description: string;
};

const REPORTER_PROFILES: Record<string, KnownReporter> = {
  "asif khan": {
    name: "Asif Khan",
    image: "/images/asif-khan.webp",
    description: "शाह टाइम्स के वरिष्ठ संवाददाता। स्थानीय, राजनीतिक, अपराध, शिक्षा एवं सामाजिक विषयों पर नियमित रिपोर्टिंग।",
  },
  "wasi siddiqui": {
    name: "Wasi Siddiqui",
    image: "/images/wasi-siddiqui.webp",
    description: "शाह टाइम्स के वरिष्ठ संवाददाता। स्थानीय, राजनीतिक, अपराध, शिक्षा एवं सामाजिक विषयों पर नियमित रिपोर्टिंग।",
  },
};

function getKnownReporter(name: string): KnownReporter | null {
  const key = name.normalize("NFKC").trim().replace(/\s+/g, " ").toLocaleLowerCase("en");
  return REPORTER_PROFILES[key] ?? null;
}

export function ReporterIdentity({ name }: { name: string }) {
  const reporter = getKnownReporter(name);
  if (!reporter) return <span>रिपोर्ट: <b>{name || "शाह टाइम्स रिपोर्टर"}</b></span>;

  return (
    <span className="reporter-top-identity">
      <SafeImage src={reporter.image} alt={reporter.name} />
      <span>रिपोर्ट: <b>{reporter.name}</b></span>
    </span>
  );
}

export function ReporterProfileCard({ name }: { name: string }) {
  const reporter = getKnownReporter(name);
  if (!reporter) return null;

  return (
    <aside className="reporter-profile-card" aria-label={`रिपोर्टर ${reporter.name}`}>
      <div className="reporter-profile-photo">
        <SafeImage src={reporter.image} alt={reporter.name} />
      </div>
      <div className="reporter-profile-copy">
        <small>इस खबर के संवाददाता</small>
        <strong>{reporter.name}</strong>
        <p>{reporter.description}</p>
      </div>
    </aside>
  );
}
