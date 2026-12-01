import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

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

  it("opens, validates, submits, and closes the project form", async () => {
    vi.spyOn(global, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ data: { id: "project-1", name: "Demo Project", description: "" } }), { status: 201 })
    );

    render(<WorkspacePage kind="projects" />);
    fireEvent.click(screen.getByRole("button", { name: "Create Project" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("dialog").querySelector('button[type="submit"]')!);
    expect(await screen.findByText(/at least 3 characters/i)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/project name/i), { target: { value: "Demo Project" } });
    fireEvent.click(screen.getByRole("dialog").querySelector('button[type="submit"]')!);
    expect(await screen.findByRole("status")).toHaveTextContent("Project saved successfully!");
    expect(screen.getByText("Demo Project")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /close create project dialog/i }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("confirms deletion, preserves on cancel, and shows the empty state", async () => {
    vi.spyOn(global, "fetch").mockImplementation(async (input, init) => {
      if (init?.method === "DELETE") return new Response(null, { status: 204 });
      return new Response(JSON.stringify({ data: [
        { id: "p1", name: "Website Redesign", description: "Product & Design" },
        { id: "p2", name: "Mobile Application", description: "Engineering" },
        { id: "p3", name: "CRM Integration", description: "Operations" },
      ] }), { status: 200 });
    });

    render(<WorkspacePage kind="projects" />);
    expect(await screen.findByRole("button", { name: "Delete Website Redesign" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Delete Website Redesign" }));
    expect(screen.getByRole("alertdialog")).toHaveTextContent("Website Redesign");
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.getByText("Website Redesign")).toBeInTheDocument();

    for (const projectName of ["Website Redesign", "Mobile Application", "CRM Integration"]) {
      fireEvent.click(screen.getByRole("button", { name: `Delete ${projectName}` }));
      fireEvent.click(screen.getByRole("alertdialog").querySelector('button:last-child')!);
    }

    expect(await screen.findByRole("status")).toHaveTextContent("CRM Integration was deleted");
    expect(screen.getByText("No projects have been created yet.")).toBeInTheDocument();
  });
});
