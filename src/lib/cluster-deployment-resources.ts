import type {
  DatabaseDeploymentSizeProfile,
  DatabaseEngineId,
} from "@/types/database-deployment";

export type ClusterResourceProfile = {
  id: DatabaseDeploymentSizeProfile;
  label: string;
  helper: string;
  storageSize: string;
  cpuRequest: string;
  cpuLimit: string;
  memRequest: string;
  memLimit: string;
};

type ClusterResourceEngineId =
  | "postgresql"
  | "mongodb"
  | "mysql"
  | "redis"
  | "cassandra";

const clusterResourceProfiles: Record<
  ClusterResourceEngineId,
  Record<DatabaseDeploymentSizeProfile, ClusterResourceProfile>
> = {
  postgresql: {
    small: {
      id: "small",
      label: "Small PostgreSQL cluster",
      helper: "Starter HA workload sized to fit tighter shared clusters.",
      storageSize: "4Gi",
      cpuRequest: "200m",
      cpuLimit: "500m",
      memRequest: "512Mi",
      memLimit: "1Gi",
    },
    medium: {
      id: "medium",
      label: "Medium PostgreSQL cluster",
      helper: "Balanced profile for regular app traffic without oversizing nodes.",
      storageSize: "8Gi",
      cpuRequest: "350m",
      cpuLimit: "1000m",
      memRequest: "1Gi",
      memLimit: "2Gi",
    },
    large: {
      id: "large",
      label: "Large PostgreSQL cluster",
      helper: "Higher throughput profile that still fits a modest 3-node cluster.",
      storageSize: "16Gi",
      cpuRequest: "500m",
      cpuLimit: "1500m",
      memRequest: "2Gi",
      memLimit: "4Gi",
    },
  },
  mongodb: {
    small: {
      id: "small",
      label: "Small MongoDB replica set",
      helper: "Good for lightweight document workloads.",
      storageSize: "4Gi",
      cpuRequest: "200m",
      cpuLimit: "600m",
      memRequest: "768Mi",
      memLimit: "1536Mi",
    },
    medium: {
      id: "medium",
      label: "Medium MongoDB replica set",
      helper: "Balanced memory and disk for active collections on shared workers.",
      storageSize: "8Gi",
      cpuRequest: "350m",
      cpuLimit: "1000m",
      memRequest: "1Gi",
      memLimit: "2Gi",
    },
    large: {
      id: "large",
      label: "Large MongoDB replica set",
      helper: "More cache and disk for larger document datasets without huge CPU asks.",
      storageSize: "16Gi",
      cpuRequest: "500m",
      cpuLimit: "1500m",
      memRequest: "2Gi",
      memLimit: "4Gi",
    },
  },
  mysql: {
    small: {
      id: "small",
      label: "Small MySQL PXC cluster",
      helper: "Starter PXC workload with HAProxy fan-in.",
      storageSize: "4Gi",
      cpuRequest: "250m",
      cpuLimit: "600m",
      memRequest: "768Mi",
      memLimit: "1536Mi",
    },
    medium: {
      id: "medium",
      label: "Medium MySQL PXC cluster",
      helper: "Balanced profile for transactional workloads on a shared HA cluster.",
      storageSize: "8Gi",
      cpuRequest: "400m",
      cpuLimit: "1200m",
      memRequest: "1Gi",
      memLimit: "2Gi",
    },
    large: {
      id: "large",
      label: "Large MySQL PXC cluster",
      helper: "More CPU and memory for heavier write traffic without exhausting nodes.",
      storageSize: "16Gi",
      cpuRequest: "600m",
      cpuLimit: "1500m",
      memRequest: "2Gi",
      memLimit: "4Gi",
    },
  },
  redis: {
    small: {
      id: "small",
      label: "Small Redis cluster",
      helper: "Light cache or queue workloads.",
      storageSize: "3Gi",
      cpuRequest: "75m",
      cpuLimit: "200m",
      memRequest: "128Mi",
      memLimit: "512Mi",
    },
    medium: {
      id: "medium",
      label: "Medium Redis cluster",
      helper: "Balanced memory for active cache usage.",
      storageSize: "5Gi",
      cpuRequest: "150m",
      cpuLimit: "350m",
      memRequest: "256Mi",
      memLimit: "768Mi",
    },
    large: {
      id: "large",
      label: "Large Redis cluster",
      helper: "Larger memory profile for hotter cache datasets with moderate CPU.",
      storageSize: "10Gi",
      cpuRequest: "250m",
      cpuLimit: "500m",
      memRequest: "512Mi",
      memLimit: "1Gi",
    },
  },
  cassandra: {
    small: {
      id: "small",
      label: "Small Cassandra datacenter",
      helper: "Minimum safer footprint for Cassandra startup on smaller workers.",
      storageSize: "4Gi",
      cpuRequest: "300m",
      cpuLimit: "1000m",
      memRequest: "1536Mi",
      memLimit: "3Gi",
    },
    medium: {
      id: "medium",
      label: "Medium Cassandra datacenter",
      helper: "Better heap and CPU for steady distributed writes.",
      storageSize: "8Gi",
      cpuRequest: "500m",
      cpuLimit: "1500m",
      memRequest: "2Gi",
      memLimit: "4Gi",
    },
    large: {
      id: "large",
      label: "Large Cassandra datacenter",
      helper: "Higher capacity profile for heavier wide-column data on the same cluster class.",
      storageSize: "16Gi",
      cpuRequest: "750m",
      cpuLimit: "2000m",
      memRequest: "3Gi",
      memLimit: "6Gi",
    },
  },
};

export function normalizeClusterResourceSizeProfile(
  value: string | null | undefined,
): DatabaseDeploymentSizeProfile {
  switch ((value || "").trim().toLowerCase()) {
    case "medium":
      return "medium";
    case "large":
      return "large";
    case "small":
    default:
      return "small";
  }
}

function normalizeClusterResourceEngine(
  engine: DatabaseEngineId | string,
): ClusterResourceEngineId {
  switch ((engine || "").trim().toLowerCase()) {
    case "mongodb":
    case "mongo":
      return "mongodb";
    case "mysql":
      return "mysql";
    case "redis":
      return "redis";
    case "cassandra":
      return "cassandra";
    case "postgres":
    case "postgresql":
    default:
      return "postgresql";
  }
}

export function getClusterResourceProfile(
  engine: DatabaseEngineId | string,
  sizeProfile: DatabaseDeploymentSizeProfile | string,
) {
  const normalizedEngine = normalizeClusterResourceEngine(engine);
  const normalizedSize = normalizeClusterResourceSizeProfile(sizeProfile);
  return clusterResourceProfiles[normalizedEngine][normalizedSize];
}

export function getClusterResourceProfiles(engine: DatabaseEngineId | string) {
  const normalizedEngine = normalizeClusterResourceEngine(engine);
  return [
    clusterResourceProfiles[normalizedEngine].small,
    clusterResourceProfiles[normalizedEngine].medium,
    clusterResourceProfiles[normalizedEngine].large,
  ];
}

export function getClusterResourceProfileSummary(
  engine: DatabaseEngineId | string,
  sizeProfile: DatabaseDeploymentSizeProfile | string,
) {
  const profile = getClusterResourceProfile(engine, sizeProfile);
  return `${profile.storageSize}/node, ${profile.cpuRequest}-${profile.cpuLimit} CPU, ${profile.memRequest}-${profile.memLimit} RAM`;
}
