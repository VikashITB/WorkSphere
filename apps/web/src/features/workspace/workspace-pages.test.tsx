import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { WorkspacePage } from "./workspace-pages";

describe("protected workspace pages", () => {
  it.each([
    ["projects", "Projects"],
    ["teams", "Teams"],
    ["members", "Members"],
    ["tasks", "Tasks"],
    ["milestones", "Milestones"],
    ["team", "Team"],
    ["notifications", "Notifications"],
    ["settings", "Settings"],
  ] as const)("renders the %s page", (kind, heading) => {
    render(<WorkspacePage kind={kind} />);
    expect(screen.getByRole("heading", { name: heading })).toBeInTheDocument();
  });

  it("filters workspace records and reports empty results", () => {
    render(<WorkspacePage kind="members" />);
    expect(screen.getByText("Sarah Johnson")).toBeInTheDocument();
    fireEvent.change(screen.getByPlaceholderText("Search members"), { target: { value: "missing" } });
    expect(screen.getByText("No members match your search.")).toBeInTheDocument();
  });
});
