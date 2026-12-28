import { act, render } from "@testing-library/react";
import { useState } from "react";
import { MicroserviceJenkinsStatusBridge } from "@/components/projects/MicroserviceJenkinsStatusBridge";

const opened: { listeners: Record<string, (event: { data: string }) => void> }[] = [];

class FakeEventSource {
  listeners: Record<string, (event: { data: string }) => void> = {};
  constructor() {
    opened.push(this);
  }
  addEventListener(name: string, listener: (event: { data: string }) => void) {
    this.listeners[name] = listener;
  }
  close() {}
}

it("reports the end of a build once, also on a page that draws itself again", () => {
  (global as unknown as { EventSource: unknown }).EventSource = FakeEventSource;
  const refreshed = jest.fn();

  // Like the projects list: a new function each time, and the refresh draws the page again.
  function Page() {
    const [, setCount] = useState(0);
    return (
      <MicroserviceJenkinsStatusBridge
        projectId="p1"
        status="DEPLOYING"
        queueItemId="38"
        jenkinsJobName="deploy-microservices"
        onTerminalState={() => {
          refreshed();
          setCount((count) => count + 1);
        }}
      />
    );
  }

  render(<Page />);
  act(() => opened[0].listeners.complete({ data: JSON.stringify({ buildNumber: 19, result: "SUCCESS" }) }));

  expect(refreshed).toHaveBeenCalledTimes(1);
  expect(opened).toHaveLength(1);
});
