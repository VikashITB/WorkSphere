import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { DashboardOverview } from "./dashboard-overview";

describe("Role-specific dashboard rendering", () => {
  it.each([
    ["platform_admin", "Platform overview"],
    ["organization_owner", "Organization overview"],
    ["project_manager", "Project management"],
    ["team_member", "My workspace"],
  ] as const)(
    "renders the correct dashboard for %s",
    (role, expectedHeading) => {
      render(<DashboardOverview role={role} />);

      expect(
        screen.getByRole("heading", {
          name: expectedHeading,
        })
      ).toBeInTheDocument();
    }
  );

  it("clearly identifies demonstration data", () => {
    render(<DashboardOverview role="platform_admin" />);

    expect(
      screen.getByText("Sample demonstration data")
    ).toBeInTheDocument();
  });

  it("renders the workspace statistics section", () => {
    render(<DashboardOverview role="team_member" />);

    expect(
      screen.getByRole("region", {
        name: "Workspace statistics",
      })
    ).toBeInTheDocument();
  });
});
