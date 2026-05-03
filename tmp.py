import re

with open("src/components/projects/LiveProjectDetailPageContent.tsx", "r") as f:
    content = f.read()

# 1. Add imports
import_insert = """import {
  selectClusterDeployments,
  selectClusterDeploymentsError,
  selectClusterDeploymentsLoading,
} from "@/store/selectors/cluster-deployments-selectors";
import { loadClusterDeployments } from "@/store/slices/cluster-deployments-slice";"""
content = re.sub(
    r"import \{.*?selectDatabaseDeployments,.*?from \"@/store/selectors/database-deployments-selectors\";",
    lambda m: m.group(0) + "\n" + import_insert,
    content,
    flags=re.DOTALL
)

# 2. Add Selectors
selectors_insert = """
  const clusterDeployments = useAppSelector(selectClusterDeployments);
  const clusterListLoading = useAppSelector(selectClusterDeploymentsLoading);
  const clusterListError = useAppSelector(selectClusterDeploymentsError);"""
content = re.sub(
    r"const databaseListError = useAppSelector\(selectDatabaseDeploymentsError\);",
    lambda m: m.group(0) + selectors_insert,
    content
)

# 3. Add load dispatch
dispatch_insert = """
    void dispatch(loadClusterDeployments(false));"""
content = re.sub(
    r"void dispatch\(loadDatabaseDeployments\(\)\);",
    lambda m: m.group(0) + dispatch_insert,
    content
)

# 4. Modify databaseProject definition
project_replace = """  const databaseProject = useMemo(
    () =>
      deployments.find(
        (dep) => toProjectSlug(dep.projectName) === projectId,
      ),
    [deployments, projectId],
  );

  const clusterProject = useMemo(
    () =>
      clusterDeployments.find(
        (dep) => toProjectSlug(dep.name) === projectId,
      ),
    [clusterDeployments, projectId],
  );

  const effectiveDatabaseProject: any = databaseProject || clusterProject;
  const isCluster = !!clusterProject;"""

content = re.sub(
    r"const databaseProject = useMemo\([^)]*\)\s*=>\s*deployments\.find\([\s\S]*?\[deployments, projectId\],\n  \);",
    project_replace,
    content,
    flags=re.DOTALL
)

# Replace all databaseProject with effectiveDatabaseProject where applicable, except inside the useMemo above

content = content.replace(
    "!databaseProject &&\n      !activeMonolithDetail &&",
    "!effectiveDatabaseProject &&\n      !activeMonolithDetail &&"
)

content = content.replace(
    "databaseProject?.projectName ||",
    "effectiveDatabaseProject?.projectName || effectiveDatabaseProject?.name ||"
)

content = content.replace(
    "{!isLoadingProject && !activeError && databaseProject ? (",
    "{!isLoadingProject && !activeError && effectiveDatabaseProject ? ("
)

content = content.replace(
    "databaseProject.projectName",
    "(effectiveDatabaseProject.projectName || effectiveDatabaseProject.name)"
)

content = content.replace(
    "databaseProject.databaseName",
    "(isCluster ? 'defaultdb' : effectiveDatabaseProject.databaseName)"
)

content = content.replace(
    "databaseProject.engine",
    "effectiveDatabaseProject.engine"
)

content = content.replace(
    "databaseProject.environment",
    "effectiveDatabaseProject.environment"
)

content = content.replace(
    "databaseProject.latestDeployment?.status",
    "(isCluster ? 'success' : effectiveDatabaseProject.latestDeployment?.status)"
)

content = content.replace(
    "databaseProject.id",
    "(effectiveDatabaseProject.id || effectiveDatabaseProject.clusterId)"
)

content = content.replace(
    "databaseProject.version",
    "(isCluster ? 'Latest' : effectiveDatabaseProject.version)"
)

content = content.replace(
    "databaseProject.sizeProfile",
    "(isCluster ? 'Cluster Managed' : effectiveDatabaseProject.sizeProfile)"
)

content = content.replace(
    "databaseProject.serviceHost",
    "(isCluster ? effectiveDatabaseProject.targetClusterName : effectiveDatabaseProject.serviceHost)"
)

content = content.replace(
    "databaseProject.servicePort",
    "(isCluster ? 'Pending' : effectiveDatabaseProject.servicePort)"
)

content = content.replace(
    "databaseProject.username",
    "(isCluster ? 'admin' : effectiveDatabaseProject.username)"
)

with open("src/components/projects/LiveProjectDetailPageContent.tsx", "w") as f:
    f.write(content)
