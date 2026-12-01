import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ProjectForm } from "./project-form";

describe("ProjectForm", () => {
  it("renders all required form fields", () => {
    render(<ProjectForm />);

    expect(screen.getByLabelText(/project name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/description/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/project priority/i)).toBeInTheDocument();
  });

  it("rejects an empty project name", async () => {
    render(<ProjectForm />);

    fireEvent.click(
      screen.getByRole("button", { name: /create project/i })
    );

    expect(
      await screen.findByText(
        "Project name must contain at least 3 characters."
      )
    ).toBeInTheDocument();
  });

  it("rejects a project name shorter than 3 characters", async () => {
    render(<ProjectForm />);

    fireEvent.change(screen.getByLabelText(/project name/i), {
      target: { value: "AB" },
    });

    fireEvent.click(
      screen.getByRole("button", { name: /create project/i })
    );

    expect(
      await screen.findByText(
        "Project name must contain at least 3 characters."
      )
    ).toBeInTheDocument();
  });

  it("rejects descriptions longer than 300 characters", async () => {
    render(<ProjectForm />);

    fireEvent.change(screen.getByLabelText(/project name/i), {
      target: { value: "WorkSphere Project" },
    });

    fireEvent.change(screen.getByLabelText(/description/i), {
      target: { value: "A".repeat(301) },
    });

    fireEvent.click(
      screen.getByRole("button", { name: /create project/i })
    );

    expect(
      await screen.findByText(
        "Description cannot exceed 300 characters."
      )
    ).toBeInTheDocument();
  });

  it("accepts valid project details", async () => {
    const fetchMock = vi.spyOn(global, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ data: { id: "project-1", name: "WorkSphere Project", description: "Project management platform." } }), { status: 201 }),
    );

    render(<ProjectForm />);
    fireEvent.change(screen.getByLabelText(/project name/i), { target: { value: "WorkSphere Project" } });
    fireEvent.change(screen.getByLabelText(/description/i), { target: { value: "Project management platform." } });
    fireEvent.click(screen.getByRole("button", { name: /create project/i }));

    expect(await screen.findByRole("status")).toHaveTextContent("Project saved successfully!");
    expect(fetchMock).toHaveBeenCalledWith("/api/projects", expect.objectContaining({ method: "POST" }));
  });

  it("resets the form fields", () => {
    render(<ProjectForm />);

    const nameInput = screen.getByLabelText(/project name/i);

    fireEvent.change(nameInput, {
      target: { value: "WorkSphere Project" },
    });

    fireEvent.click(screen.getByRole("button", { name: /reset form/i }));

    expect(nameInput).toHaveValue("");
  });
});
