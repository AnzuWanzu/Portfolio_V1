import { render, screen } from "@testing-library/react";
import { beforeAll, expect, test } from "vitest";
import App from "./App";

beforeAll(() => {
  window.matchMedia ??= ((query: string) => ({ matches: false, media: query, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
});

test("renders the portfolio with the Dec 2026 résumé", () => {
  render(<App />);
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/Mary Angeline Samson/);
  expect(screen.getByRole("link", { name: /^résumé/i })).toHaveAttribute("href", "/Samson_Dec2026.pdf");
  expect(screen.getByText("Full-stack Software Engineer", { selector: "h3" })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: /Shortly/ })).toHaveAttribute("href", "https://github.com/AnzuWanzu/Shortly");
  expect(screen.getByRole("button", { name: /switch to/i })).toBeInTheDocument();
});
