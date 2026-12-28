import {
  projectSetupReducer as reducer,
  setProjectSetupProjectName,
  setProjectSetupRepository,
  suggestProjectSetupProjectName,
  updateProjectSetupMonolithDeployment,
} from "@/store/slices/project-setup-slice";

type State = ReturnType<typeof reducer>;
type Action = Parameters<typeof reducer>[1];

const run = (...actions: Action[]) =>
  actions.reduce<State | undefined>(reducer, undefined) as State;
const choose = (name: string) => [
  setProjectSetupRepository(`https://github.com/x/${name}`),
  suggestProjectSetupProjectName(name),
];
const deployed = updateProjectSetupMonolithDeployment({
  response: { projectId: "p", name: "n", status: "RUNNING" } as never,
});

it("names the project after the repository that is chosen last", () => {
  expect(run(...choose("first"), ...choose("second")).projectName).toBe("second");
});

it("keeps a name the user typed", () => {
  expect(
    run(...choose("first"), setProjectSetupProjectName("mine"), ...choose("second")).projectName,
  ).toBe("mine");
});

it("suggests a name again when the user clears it", () => {
  expect(
    run(...choose("first"), setProjectSetupProjectName(""), ...choose("first")).projectName,
  ).toBe("first");
});

it("does not give the name of a deployed project to another repository", () => {
  const afterDeploy = [...choose("first"), setProjectSetupProjectName("mine"), deployed];
  expect(run(...afterDeploy, ...choose("second")).projectName).toBe("second");
  // Trying the same repository again is the same project.
  expect(run(...afterDeploy, ...choose("first")).projectName).toBe("mine");
});
