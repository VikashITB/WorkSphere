import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { OrganizationsPage, UserDirectoryPage } from "./admin-pages";

describe("admin directory pages", () => {
  it("renders organizations and filters them", () => {
    render(<OrganizationsPage />);
    expect(screen.getByRole("heading", { name: "Organizations" })).toBeInTheDocument();
    expect(screen.getByText("Acme Corporation")).toBeInTheDocument();
    fireEvent.change(screen.getByPlaceholderText("Search organizations"), { target: { value: "Bright" } });
    expect(screen.getByText("Bright Labs")).toBeInTheDocument();
    expect(screen.queryByText("Acme Corporation")).not.toBeInTheDocument();
  });

  it("renders user directory and shows an empty state", () => {
    render(<UserDirectoryPage />);
    expect(screen.getByRole("heading", { name: "User Directory" })).toBeInTheDocument();
    expect(screen.getByText("sarah@acme.demo")).toBeInTheDocument();
    fireEvent.change(screen.getByPlaceholderText("Search users"), { target: { value: "not-a-user" } });
    expect(screen.getByText("No users match your search.")).toBeInTheDocument();
  });
});
