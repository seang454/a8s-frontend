export type DomainEndpointRecord = {
  id: string;
  host: string;
  target: string;
  primary: boolean;
  source: "database" | "monolith" | "microservice" | "custom";
};
