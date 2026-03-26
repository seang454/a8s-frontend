import type { LucideIcon, LucideProps } from "lucide-react";
import {
  BarChart2,
  Bell,
  BookOpen,
  CheckCircle2,
  Database,
  Eye,
  FolderKanban,
  GitBranch,
  Globe,
  Lock,
  RefreshCw,
  Rocket,
  ScrollText,
  Settings2,
  Terminal,
  UserCircle,
  Zap,
} from "lucide-react";
import type { HomeIconKey } from "@/types/homeData";

const homeIconMap = {
  "folder-kanban": FolderKanban,
  "git-branch": GitBranch,
  "check-circle": CheckCircle2,
  refresh: RefreshCw,
  globe: Globe,
  terminal: Terminal,
  zap: Zap,
  lock: Lock,
  "bar-chart": BarChart2,
  eye: Eye,
  bell: Bell,
  database: Database,
  rocket: Rocket,
  "scroll-text": ScrollText,
  "book-open": BookOpen,
  "user-circle": UserCircle,
  settings: Settings2,
} as const satisfies Record<HomeIconKey, LucideIcon>;

export function renderHomeIcon(iconKey: HomeIconKey, props: LucideProps) {
  const Icon = homeIconMap[iconKey];

  return <Icon {...props} />;
}
