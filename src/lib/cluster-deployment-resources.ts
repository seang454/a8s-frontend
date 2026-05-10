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
      helper: "Starter HA workload with modest app traffic.",
      storageSize: "4Gi",
      cpuRequest: "250m",
      cpuLimit: "750m",
      memRequest: "768Mi",
      memLimit: "2Gi",
    },
    medium: {
      id: "medium",
      label: "Medium PostgreSQL cluster",
      helper: "Balanced production profile for regular app traffic.",
      storageSize: "10Gi",
      cpuRequest: "500m",
      cpuLimit: "1500m",
      memRequest: "2Gi",
      memLimit: "4Gi",
    },
    large: {
      id: "large",
      label: "Large PostgreSQL cluster",
      helper: "Higher throughput profile for heavier SQL workloads.",
      storageSize: "20Gi",
      cpuRequest: "1000m",
      cpuLimit: "3000m",
      memRequest: "4Gi",
      memLimit: "8Gi",
    },
  },
  mongodb: {
    small: {
      id: "small",
      label: "Small MongoDB replica set",
      helper: "Good for lightweight document workloads.",
      storageSize: "4Gi",
      cpuRequest: "300m",
      cpuLimit: "800m",
      memRequest: "768Mi",
      memLimit: "2Gi",
    },
    medium: {
      id: "medium",
      label: "Medium MongoDB replica set",
      helper: "Balanced memory and disk for active collections.",
      storageSize: "10Gi",
      cpuRequest: "750m",
      cpuLimit: "2000m",
      memRequest: "2Gi",
      memLimit: "4Gi",
    },
    large: {
      id: "large",
      label: "Large MongoDB replica set",
      helper: "More cache and disk for larger document datasets.",
      storageSize: "25Gi",
      cpuRequest: "1500m",
      cpuLimit: "4000m",
      memRequest: "4Gi",
      memLimit: "8Gi",
    },
  },
  mysql: {
    small: {
      id: "small",
      label: "Small MySQL PXC cluster",
      helper: "Starter PXC workload with HAProxy fan-in.",
      storageSize: "4Gi",
      cpuRequest: "300m",
      cpuLimit: "800m",
      memRequest: "1Gi",
      memLimit: "2Gi",
    },
    medium: {
      id: "medium",
      label: "Medium MySQL PXC cluster",
      helper: "Balanced profile for transactional workloads.",
      storageSize: "10Gi",
      cpuRequest: "750m",
      cpuLimit: "2000m",
      memRequest: "2Gi",
      memLimit: "4Gi",
    },
    large: {
      id: "large",
      label: "Large MySQL PXC cluster",
      helper: "More CPU and memory for heavier write traffic.",
      storageSize: "25Gi",
      cpuRequest: "1500m",
      cpuLimit: "4000m",
      memRequest: "4Gi",
      memLimit: "8Gi",
    },
  },
  redis: {
    small: {
      id: "small",
      label: "Small Redis cluster",
      helper: "Light cache or queue workloads.",
      storageSize: "5Gi",
      cpuRequest: "100m",
      cpuLimit: "300m",
      memRequest: "256Mi",
      memLimit: "768Mi",
    },
    medium: {
      id: "medium",
      label: "Medium Redis cluster",
      helper: "Balanced memory for active cache usage.",
      storageSize: "10Gi",
      cpuRequest: "250m",
      cpuLimit: "500m",
      memRequest: "512Mi",
      memLimit: "1Gi",
    },
    large: {
      id: "large",
      label: "Large Redis cluster",
      helper: "Larger memory profile for hotter cache datasets.",
      storageSize: "20Gi",
      cpuRequest: "500m",
      cpuLimit: "1000m",
      memRequest: "1Gi",
      memLimit: "2Gi",
    },
  },
  cassandra: {
    small: {
      id: "small",
      label: "Small Cassandra datacenter",
      helper: "Minimum safer footprint for Cassandra startup.",
      storageSize: "4Gi",
      cpuRequest: "500m",
      cpuLimit: "1500m",
      memRequest: "2Gi",
      memLimit: "4Gi",
    },
    medium: {
      id: "medium",
      label: "Medium Cassandra datacenter",
      helper: "Better heap and CPU for steady distributed writes.",
      storageSize: "10Gi",
      cpuRequest: "1000m",
      cpuLimit: "2500m",
      memRequest: "4Gi",
      memLimit: "8Gi",
    },
    large: {
      id: "large",
      label: "Large Cassandra datacenter",
      helper: "Higher capacity profile for heavier wide-column data.",
      storageSize: "25Gi",
      cpuRequest: "2000m",
      cpuLimit: "4000m",
      memRequest: "8Gi",
      memLimit: "16Gi",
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
