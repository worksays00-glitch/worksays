export type Profile = {
  id: string;
  display_name: string;
  headline: string;
  city: string;
  about: string;
  skills: string[];
  account_type: "worker" | "employer" | "customer";
  available: boolean;
  daily_rate: number;
  experience_years?: number | null;
  rate_amount?: number | null;
  rate_unit?: "day" | "job";
  avatar_path?: string;
  language?: string;
};
export type Post = {
  trade_tag?: string | null;
  media_path?: string | null;
  media_type?: string | null;
  id: string;
  author_id: string;
  body: string;
  visibility: string;
  created_at: string;
};
export type Job = {
  id: string;
  employer_id: string;
  title: string;
  company_name: string;
  city: string;
  description: string;
  salary_min: number;
  salary_max: number;
  job_type: string;
  status: string;
};
export type Connection = {
  id: string;
  requester: string;
  recipient: string;
  status: string;
};
export type Message = {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  created_at: string;
};
export type Notice = {
  id: string;
  user_id: string;
  title: string;
  body: string;
  href: string;
  read_at: string | null;
  created_at: string;
};
export type Service = {
  id: string;
  worker_id: string;
  title: string;
  description: string;
  city: string;
  price: number;
};
export type Booking = {
  id: string;
  service_id: string;
  customer_id: string;
  worker_id: string;
  description: string;
  scheduled_date: string;
  status: string;
};
export type Application = {
  id: string;
  job_id: string;
  applicant_id: string;
  status: string;
  cover_note: string;
};
export type Comment = {
  id: string;
  post_id: string;
  author_id: string;
  body: string;
  created_at: string;
};
export type Verification = {
  id: string;
  user_id: string;
  document_path: string;
  kind: string;
  status: string;
  review_note: string;
};
export type Report = {
  id: string;
  reporter_id: string;
  target_type: string;
  target_id: string;
  reason: string;
  status: string;
};
export type Portfolio = {
  id: string;
  user_id: string;
  title: string;
  description: string;
  image_path: string | null;
};
export type Data = {
  profiles: Profile[];
  posts: Post[];
  jobs: Job[];
  connections: Connection[];
  messages: Message[];
  notifications: Notice[];
  services: Service[];
  bookings: Booking[];
  applications: Application[];
  comments: Comment[];
  reactions: { post_id: string; user_id: string }[];
  saved_posts: { post_id: string; user_id: string }[];
  saved_jobs: { job_id: string; user_id: string }[];
  conversations: { id: string }[];
  conversation_members: { conversation_id: string; user_id: string }[];
  verification_requests: Verification[];
  reports: Report[];
  portfolios: Portfolio[];
};
export const emptyData: Data = {
  profiles: [],
  posts: [],
  jobs: [],
  connections: [],
  messages: [],
  notifications: [],
  services: [],
  bookings: [],
  applications: [],
  comments: [],
  reactions: [],
  saved_posts: [],
  saved_jobs: [],
  conversations: [],
  conversation_members: [],
  verification_requests: [],
  reports: [],
  portfolios: [],
};
export const demoId = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const names = [
  "Rajesh Kumar",
  "Amit Sharma",
  "Priya Nair",
  "Vikram Singh",
  "Sunita Patel",
  "Ananya Desai",
  "Manoj Patel",
  "Kavita Rao",
  "Imran Khan",
  "Meera Joshi",
];
const skills = [
  "Electrical",
  "Plumbing",
  "Carpentry",
  "Welding",
  "HVAC",
  "Painting",
  "Solar installation",
  "Tiling",
  "Appliance repair",
  "Landscaping",
];
export function makeDemo(): Data {
  const profiles: Profile[] = Array.from({ length: 40 }, (_, i) => ({
    id: demoId(i + 1),
    display_name:
      i < 10
        ? names[i]
        : i < 30
          ? `${names[i % 10]} ${Math.floor(i / 10) + 1}`
          : `${["Apex Builders", "CoolAir Systems", "SunGrid Energy", "CraftWorks", "Metro Services", "Green Homes", "Urban Repairs", "BrightSpark", "City Workshop", "TradeConnect"][i - 30]}`,
    headline:
      i < 30
        ? `${skills[i % 10]} specialist · ${5 + (i % 12)} years of experience`
        : "Employer · Building opportunities for skilled professionals",
    city: ["Mumbai", "Pune", "Bengaluru", "Delhi", "Hyderabad"][i % 5],
    about:
      "Proud of doing careful work, solving practical problems, and leaving every site better than I found it. This is a fictional demonstration profile.",
    skills: [skills[i % 10], "Site safety", "Teamwork"],
    account_type: i < 30 ? "worker" : "employer",
    available: i % 4 !== 3,
    daily_rate: 800 + (i % 8) * 200,
  }));
  const jobs: Job[] = Array.from({ length: 30 }, (_, i) => ({
    id: demoId(100 + i),
    employer_id: demoId(31 + (i % 10)),
    title: `${["Commercial Solar Technician", "Senior Plumber", "Industrial Electrician", "Furniture Carpenter", "HVAC Service Technician", "Site Welder"][i % 6]}${i > 5 ? " — " + ["Residential", "Commercial", "Maintenance", "Projects"][i % 4] : ""}`,
    company_name: profiles[30 + (i % 10)].display_name,
    city: ["Mumbai", "Pune", "Bengaluru", "Delhi", "Hyderabad"][i % 5],
    description:
      "Join an experienced team on local installation and maintenance projects. Bring practical trade experience, a focus on safety, and pride in quality work. Tools and site induction are provided. This is a fictional demo opportunity.",
    salary_min: 25000 + (i % 5) * 3000,
    salary_max: 40000 + (i % 5) * 3000,
    job_type: ["Full-time", "Contract", "Daily wage"][i % 3],
    status: "open",
  }));
  const posts: Post[] = Array.from({ length: 20 }, (_, i) => ({
    id: demoId(200 + i),
    author_id: demoId(2 + (i % 28)),
    body:
      i === 0
        ? "Completed a bathroom piping installation in South Mumbai today. Clean lines, careful routing, and a pressure test before the handover. Proud of the finish!\n\n#Plumbing #Mumbai #WorkThatSpeaks"
        : i === 1
          ? "We’re looking for skilled AC technicians for a new commercial project. If you know your craft and care about safe work, explore the opportunities in our jobs portal."
          : `A good day on site. Sharing what we learned about ${skills[i % 10].toLowerCase()} and working together. What is one practical tip you would give someone starting in this trade?\n\n#SkilledWork #Community`,
    visibility: "public",
    created_at: new Date(Date.UTC(2026, 10, 30, 8 - i)).toISOString(),
  }));
  return {
    ...structuredClone(emptyData),
    profiles,
    posts,
    jobs,
    services: skills.map((skill, i) => ({
      id: demoId(300 + i),
      worker_id: demoId(i + 1),
      title: `${skill} services`,
      description: `Professional ${skill.toLowerCase()} for homes and workplaces. Share your requirements to request a booking. Fictional demo service.`,
      city: profiles[i].city,
      price: profiles[i].daily_rate,
    })),
    notifications: [
      {
        id: demoId(400),
        user_id: demoId(1),
        title: "Welcome to the WorkSays demo",
        body: "Explore fictional profiles, trade opportunities and conversations. Demo changes stay in this tab.",
        href: "/profile",
        read_at: null,
        created_at: new Date(Date.UTC(2026, 10, 30)).toISOString(),
      },
    ],
    conversations: [{ id: demoId(500) }],
    conversation_members: [
      { conversation_id: demoId(500), user_id: demoId(1) },
      { conversation_id: demoId(500), user_id: demoId(4) },
    ],
    messages: [
      {
        id: demoId(501),
        conversation_id: demoId(500),
        sender_id: demoId(4),
        body: "Hi Rajesh! Great to connect. What projects are you working on this week?",
        created_at: new Date(Date.UTC(2026, 10, 30)).toISOString(),
      },
    ],
    connections: [
      {
        id: demoId(600),
        requester: demoId(3),
        recipient: demoId(1),
        status: "pending",
      },
    ],
    portfolios: Array.from({ length: 15 }, (_, i) => ({
      id: demoId(700 + i),
      user_id: demoId(1 + (i % 5)),
      title: [
        "Industrial control panel rewiring",
        "Rooftop solar installation",
        "Workshop renovation",
      ][i % 3],
      description:
        "Fictional demonstration of a completed project, including planning, safe installation, and handover.",
      image_path: null,
    })),
  };
}

